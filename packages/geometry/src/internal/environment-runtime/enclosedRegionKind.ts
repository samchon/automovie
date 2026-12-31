import type {
  IAutoMovieEnvironmentEnclosed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { planarCentroid } from "../planar-area/planarCentroid";
import { prepareCompose, prepareLocalPoint } from "../rigid-transforms/rigidTransform";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { planeHeight } from "../surface-ground/planeHeight";
import { horizontalDistance } from "../vectors/vector3/horizontalDistance";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentKind } from "./IEnvironmentKind";
import type { IEnvironmentState } from "./IEnvironmentState";
import { buildEnclosedRegion } from "./buildEnclosedRegion";
import { environmentFrame } from "./environmentFrame";
import { environmentPatch } from "./environmentPatch";
import { openingSections } from "./openingSections";

/**
 * Environment content kind for standalone enclosed or partially open regions (#8812).
 *
 * Writes only existing layout products: anchors, spaces, walkable floor patches,
 * room faces (`state.rooms`), region records (`state.regions`) and host openings (#8828).
 */
export const enclosedRegionKind: IEnvironmentKind<IAutoMovieEnvironmentEnclosed> = {
  finishes: ({ extrude, sweep, sides = [], sites = [] }) => [
    ...(extrude?.floor ? [{ finish: extrude.floor, path: ["extrude", "floor"] }] : []),
    ...(extrude?.ceiling ? [{ finish: extrude.ceiling, path: ["extrude", "ceiling"] }] : []),
    ...(extrude?.wall ? [{ finish: extrude.wall, path: ["extrude", "wall"] }] : []),
    ...(sweep?.finish ? [{ finish: sweep.finish, path: ["sweep", "finish"] }] : []),
    ...sides.flatMap((side) =>
      side.finish ? [{ finish: side.finish, path: ["sides", side.id, "finish"] }] : [],
    ),
    ...sites.flatMap((site) =>
      site.finish ? [{ finish: site.finish, path: ["sites", site.id, "finish"] }] : [],
    ),
  ],
  models: ({ openings = [] }) =>
    openings.flatMap(({ id, fill }) =>
      fill.type === "model"
        ? [{
            model: fill.model,
            stands: {
              name: id,
              values: fill.values,
              open: fill.joints,
              path: ["openings", id, "fill"],
            },
          }]
        : [],
    ),
  lay: (builder, id, body, { frame }) => {
    const { state, qualify, space } = builder;
    const path = [id] as const;
    const spaceId: string = qualify(path);
    const owner: string = spaceId;

    const { record, faults, cutSweep } = buildEnclosedRegion({
      spaceId,
      path,
      declarationIndex: 0,
      frame: body.frame ?? frame,
      spec: body,
      resolvePart: (part) => {
        try {
          return builder.anchor(part);
        } catch (error) {
          if (error instanceof EnvironmentFault) return undefined;
          throw error;
        }
      },
    });
    for (const fault of faults) builder.report(fault);

    const patches: IEnvironmentState.IPatch[] = [];
    if (body.extrude && record.planOuter) {
      const baseY: number = body.extrude.base ?? 0;
      const polygon: IAutoMovieVector3[] = record.planOuter.map((p) => ({
        x: p.x,
        y: baseY,
        z: p.y,
      }));
      const holes: IAutoMovieVector3[][] = (record.planHoles ?? []).map((h) =>
        h.map((p) => ({ x: p.x, y: baseY, z: p.y })),
      );
      patches.push({
        ...environmentPatch(
          owner,
          spaceId,
          {
            id: "floor",
            kind: "floor",
            height: { kind: "constant", value: baseY },
            polygon,
            holes,
            material: body.extrude.floor?.material,
          },
          record.frame,
          true,
          false,
          undefined,
          builder.layerFrame,
        ),
        headroom: body.extrude.height,
      });
    }
    if (body.sweep) {
      const sweep = body.sweep;
      const floorFaces = record.faces.filter((face) => face.id.includes("/sweep/") &&
        face.normal.y > 0.5 && face.outline.length >= 3 &&
        !face.id.endsWith("/start") && !face.id.endsWith("/end"));
      const top = Math.max(...sweep.section.map((p) => p.y));
      const bottom = Math.min(...sweep.section.map((p) => p.y));
      for (const [i, face] of floorFaces.entries()) {
        const p = face.outline[0]!;
        const n = face.normal;
        const slopeX = -n.x / n.y;
        const slopeZ = -n.z / n.y;
        patches.push({
          ...environmentPatch(owner, spaceId, {
            id: "sweep-floor/" + i, kind: "floor",
            height: { kind: "plane", slopeX, slopeZ, originHeight: planeHeight(p.y, -slopeX, -slopeZ, p.x, p.z) },
            polygon: [...face.outline], holes: face.holes.map((ring) => [...ring]), material: sweep.finish?.material,
          }, environmentFrame(), true, false, undefined, builder.layerFrame),
          headroom: (top - bottom) / n.y,
        });
      }
    }

    const world = prepareCompose(record.frame);
    for (const site of body.sites ?? []) {
      const outline = site.outline;
      const [x, z] = outline.type === "rectangle"
        ? [outline.x + outline.width / 2, outline.z + outline.depth / 2] as const
        : planarCentroid(outline.vertices, "x", "z");
      const y = site.height ?? body.extrude?.base ?? 0;
      const key = [id, "sites", site.id] as const;
      builder.publish(key, world(environmentFrame({ x, y, z })));
      builder.landings.set(qualify(key), spaceId);
    }

    return () => {
      space(spaceId, path, patches);
      if (cutSweep) (builder.sweepCuts ??= new Map()).set(spaceId, cutSweep);
      state.rooms.push({ spaceId, faces: record.faces, openSides: record.openSides });
      const local = prepareLocalPoint(record.frame);
      for (const side of record.openSides) {
        if (!side.outline || !body.extrude ||
            !body.sides?.some((s) => side.id === s.id || side.id.startsWith(s.id + "/"))) continue;
        const ring = side.outline.map(local);
        const a = ring[0]!;
        const b = ring.find((p) => horizontalDistance(a, p) > weldDistance(side.width));
        if (!b) continue;
        const span = horizontalDistance(a, b);
        const ux = (b.x - a.x) / span, uz = (b.z - a.z) / span;
        const base = body.extrude.base ?? 0;
        const cut = ring.map((p) => ({
          x: (p.x - a.x) * ux + (p.z - a.z) * uz,
          y: Math.abs(p.y - base) <= weldDistance(body.extrude!.height) ? base : p.y,
        }));
        const top = Math.max(...cut.map((p) => p.y));
        if (top <= base) continue;
        const sections = openingSections(cut, Math.min(...cut.map((p) => p.x)),
          Math.max(...cut.map((p) => p.x)), base, top - base);
        for (const [i, size] of sections.entries()) {
          const threshold = environmentFrame({
            x: a.x + ux * size.z, y: base, z: a.z + uz * size.z,
          }, atan2Binary64(-uz, ux) * RAD2DEG);
          state.portals.push({
            id: qualify([id, "sides", side.id, ...(i ? [String(i)] : [])]), spaceId, kind: "opening",
            width: size.x, height: size.y, frame: world(threshold),
          });
        }
      }
      state.regions?.push({ ...record, declarationIndex: state.regions.length });
    };
  },
};
