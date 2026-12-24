import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentOutline,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieRigidTransform,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { pathNode } from "../path-tree/pathNode";
import {
  prepareCompose,
  preparePoint,
} from "../rigid-transforms/rigidTransform";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { subtract } from "../vectors/vector3";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IRoomFace } from "./IRoomFace";
import { buildingRecord } from "./buildingRecord";
import { buildingRoofs } from "./buildingRoofs";
import { buildingStairs } from "./buildingStairs";
import { buildingWalls } from "./buildingWalls";
import { environmentFrame } from "./environmentFrame";
import { environmentMass } from "./environmentMass";
import { environmentPatch } from "./environmentPatch";
import { environmentSlab } from "./environmentSlab";
import { environmentSpan } from "./environmentSpan";
import { openingFill } from "./openingFill";
import { roomCells } from "./roomCells";
import { roomWallFaces } from "./roomWallFaces";
import { routeLink } from "./routeLink";
import { uprightFrame } from "./uprightFrame";

// Pascal Editor d1a23f1d packages/core/src/building/wall-openings.ts:413-459
// and wall-openings.test.ts:23-42. Measure each opening in its host plane.
// Storeys, rooms and openings that meet stand as declared, and an opening is cut to
// its wall. What has no size or no wall is left out by itself.
export function environmentBuilding(
  builder: IEnvironmentBuilder, id: string, declared: IAutoMovieEnvironmentBuilding, placed: IAutoMovieRigidTransform,
): () => void {
  type Path = IAutoMovieEnvironmentAnchor["path"];
  type V = IAutoMovieVector3;
  type Portal = IAutoMovieEnvironmentRouteGraph.IPortal;
  interface ICut {
    left: number;
    right: number;
    bottom: number;
    top: number;
    name: string;
    placement: string | null;
  }
  const { state, publish, qualify, report } = builder;
  const frame: IAutoMovieRigidTransform = uprightFrame(placed);
  // A wall or a slab without a thickness bounds its rooms and has no body.
  const body: IAutoMovieEnvironmentBuilding = {
    ...declared,
    wallThickness: Math.max(0, declared.wallThickness),
    slabThickness: Math.max(0, declared.slabThickness),
  };
  const owner: string = qualify([id]);
  const record: IAutoMovieBuiltEnvironment = buildingRecord(owner);
  const emit: (() => void)[] = [];
  const path = ["entries", id, "content"];
  const slab: number = body.slabThickness;
  if (placed.rotation.x || placed.rotation.z)
    report(new EnvironmentFault(path, "Keep the building upright"));
  if (!body.levels.length)
    report(new EnvironmentFault([...path, "levels"], "A building needs a storey"));
  for (const key of ["wallThickness", "slabThickness"] as const)
    if (declared[key] <= 0)
      report(new EnvironmentFault([...path, key], "Expected positive thickness"));
  const world = prepareCompose(frame);
  const point = preparePoint(frame);
  let top: number = 0;
  const levels: { level: IAutoMovieEnvironmentLevel; y: number; plan: ReturnType<typeof buildingWalls> }[] = [];
  for (const level of body.levels) {
    const field = [...path, "levels", level.id];
    if (!level.id || (level.id === "stairs" &&
      body.stairs?.length) || (level.id === "roofs" &&
      body.roofs?.length) ||
      levels.some((l) => l.level.id === level.id)) {
      report(new EnvironmentFault(field, "Invalid storey name"));
      continue;
    }
    if (level.height <= 0) {
      report(
        new EnvironmentFault(
          [...field, "height"],
          "Expected positive storey height",
        ),
      );
      continue;
    }
    const y: number = level.elevation ?? top;
    if (levels.length && y < top)
      report(new EnvironmentFault([...field, "elevation"], "Storeys overlap by " + (top - y) + " m"));
    top = y + level.height + 2 * slab;
    levels.push({ level, y, plan: buildingWalls(builder, id, body, level) });
  }
  const flights = buildingStairs(builder, id, body, frame, levels, record);
  const footprint: V[][] = [];
  for (const { level, y, plan } of levels) {
    const field = [...path, "levels", level.id];
    const patches: Map<string, IEnvironmentState.IPatch[]> = new Map();
    const cuts: Map<typeof plan.walls[number], ICut[]> = new Map();
    for (const [room, rings] of plan.rooms) builder.attempt([...field, "rooms", room], () => {
      const local: string = level.id + "/" + room;
      const key: Path = [id, level.id, room];
      const roomId: string = qualify(key);
      const xs: number[] = rings[0]!.map((p) => p.x);
      const zs: number[] = rings[0]!.map((p) => p.z);
      const center: V = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y, z: (Math.min(...zs) + Math.max(...zs)) / 2 };
      publish(key, world(environmentFrame(center)));
      const inside: V[][] = rings.map((ring) => plan.inset(room, ring).map((
        p,
      ) => ({ ...p, y })));
      // Architectural stations measure clearance from wall centrelines.
      // Walkable patches and furniture still use the inset floor.
      const cells = roomCells(local, rings.map((ring) => ring.map((p) => point({ ...p, y }))), level.height);
      record.spaces.push({ id: local, kind: "room", parent: owner, cells });
      const lower: V[][] = flights.filter((f) => f.to === local).map((f) => f.cut);
      const upper: V[][] = flights.filter((f) => f.from === local).map((f) => f.cut);
      const holes = [...inside.slice(1), ...flights.filter((f) => f.from === local || f.to === local).map((
        f,
      ) => f.full)];
      builder.rooms.set(roomId, [inside[0]!, ...holes].map((ring) => ring.map((
        p,
      ) =>
        ({ x: p.x - center.x, y: 0, z: p.z - center.z }))));
      builder.landings.set(roomId, roomId);
      const floor = body.floor ?? body.finish;
      const support = environmentPatch(owner, roomId, { id: local + "/floor", kind: "floor", height: { kind: "constant", value: center.y },
        polygon: inside[0]!, holes, material: floor.material }, frame, true);
      const rows: IEnvironmentState.IPatch[] = [{ ...support, headroom: level.height, depth: slab }];
      patches.set(room, rows);
      if (level === levels[0]!.level)
        footprint.push(plan.inset(room, rings[0]!, -1).map(point));
      emit.push(() => {
        builder.space(roomId, key, rows);
        for (const row of rows) {
          const s = row.support;
          const surface: IAutoMovieSurface = { id: s.surfaceId, kind: "floor", height: { kind: "constant", value: s.boundary[0]!.y },
            polygon: [...s.boundary], holes: s.holes.map((h) => [...h]), ...(s.material ? { material: s.material } : {}) };
          record.surfaces.push({ space: local, surface });
          if (row.walkable) record.walkable.push(surface.id);
        }
      });
      for (const side of ["floor", "ceiling"] as const) {
        const holes = [...rings.slice(1), ...(side === "floor" ? lower : upper)];
        solid([...key, side], side, local, world(environmentFrame({ x: 0, y: side === "floor" ? y - slab : y + level.height, z: 0 })),
          { type: "polygon", vertices: rings[0]!, holes }, slab, side === "floor" ? floor : body.finish);
      }
    });
    // The faces toward the room, whose outer rings run against the clock from above.
    function enclose(room: string, rings: V[][]): IRoomFace[] {
      const name: string = level.id + "/" + room;
      const space = (to: string | null): string | null => to === null
        ? null
        : qualify([id, level.id, to]);
      const inner: V[][] = rings.map((ring) =>
        plan.inset(room, ring).map((p) => ({ ...p, y })),
      );
      const slabFace = (kind: "floor" | "ceiling"): IRoomFace => {
        const up: boolean = kind === "floor";
        const laid = (ring: readonly V[], turned: boolean): V[] => {
          const row: V[] = ring.map((p) => ({
            x: p.x,
            y: up ? y : y + level.height,
            z: p.z,
          }));
          return turned ? row.reverse() : row;
        };
        return {
          id: name + "/" + kind, kind, normal: { x: 0, y: up ? 1 : -1, z: 0 }, behind: null,
          material: (up ? (body.floor ?? body.finish) : body.finish).material ?? null,
          outline: laid(inner[0]!, !up), holes: inner.slice(1).map((ring) => laid(ring, !up)),
          // A flight's own ring runs with the clock from above.
          openings: flights.filter((f) => (up ? f.to : f.from) === name).map((
            f,
          ) =>
            ({ id: f.id, outline: laid(f.cut, up), to: up ? f.spaces.from : f.spaces.to, placement: null })),
        };
      };
      const walls: IRoomFace[] = rings.flatMap((ring, k) =>
        ring.flatMap((p, i) => {
          const next: number = (i + 1) % ring.length;
          return roomWallFaces(
            [p, ring[next]!],
            [inner[k]![i]!, inner[k]![next]!],
            level.height,
            plan.along(room, p, ring[next]!).map((wall) => {
              const behind: string | null = space(
                wall.from === room ? wall.to : wall.from,
              );
              return {
                id: level.id + "/walls/" + plan.walls.indexOf(wall),
                a: wall.a,
                b: wall.b,
                behind,
                material: wall.finish.material ?? null,
                openings: cuts.get(wall)!.map(({ name: opening, ...cut }) => ({
                  ...cut,
                  id: opening,
                  to: behind,
                })),
              };
            }),
          );
        }),
      );
      return [slabFace("floor"), slabFace("ceiling"), ...walls].map((face) => ({
        ...face,
        normal: rotateVector(frame.rotation, face.normal),
        outline: face.outline.map(point),
        holes: face.holes.map((ring) => ring.map(point)),
        openings: face.openings.map((opening) => ({
          ...opening,
          outline: opening.outline.map(point),
        })),
      }));
    }
    for (const [index, wall] of plan.walls.entries()) {
      const name: string = level.id + "/walls/" + index;
      const heading: number = atan2Binary64(wall.a.z - wall.b.z, wall.b.x - wall.a.x) * 180 /
        Math.PI;
      const base = world(
        environmentFrame({ x: wall.a.x, y, z: wall.a.z }, heading),
      );
      const spaces: string[] = [level.id + "/" + wall.from];
      if (wall.to) spaces.push(level.id + "/" + wall.to);
      record.boundaries.push({
        id: name,
        kind: "wall",
        spaces,
        elements: [],
        face: {
          origin: base.position,
          rotation: base.rotation,
          thickness: wall.thickness,
          outline: rect(0, wall.length, 0, level.height),
        },
      });
      cuts.set(wall, []);
    }
    const names = new Set(plan.rooms.keys());
    for (const opening of level.openings ??
      []) builder.attempt([...field, "openings", opening.id], () => {
      const name: string = level.id + "/" + opening.id;
      const at = [...field, "openings", opening.id];
      if (names.has(opening.id))
        throw new EnvironmentFault(at, "Duplicate room or opening id");
      names.add(opening.id);
      for (const side of ["from", "to"] as const) {
        const room = opening.wall[side];
        if (room !== null && !plan.rooms.has(room))
          throw new EnvironmentFault([...at, "wall", side], "Unknown room " + room);
      }
      const walls = plan.find(opening.wall);
      const wall = walls[0];
      const ambiguous = new EnvironmentFault([...at, "wall"], "Name exactly one straight wall");
      if (!wall) throw ambiguous;
      if (walls.length > 1) report(ambiguous);
      const index: number = plan.walls.indexOf(wall);
      const boundary = record.boundaries.find((b) => b.id === level.id + "/walls/" + index)!;
      const face = boundary.face!;
      const fill = openingFill(builder, id, name, opening.fill, [...at, "fill"]);
      const { width, height, clear, model, operation } = fill;
      if (width <= 0 || height <= 0)
        throw new EnvironmentFault(at, `An opening of ${width} by ${height} m has no size`);
      const bottom: number = opening.sill ?? 0;
      const along: number = environmentSpan(wall.length, width, opening.along, (
        reason,
      ) =>
        report(new EnvironmentFault([...at, "along"], reason)));
      const reverse: boolean = opening.wall.from !== wall.from;
      const x: number = reverse ? wall.length - along : along;
      const excess: number = Math.max(width / 2 - x, x + width / 2 - wall.length, -bottom, bottom + height - level.height);
      if (excess > 0)
        report(new EnvironmentFault(at, "Opening exceeds wall by " + excess + " m"));
      const left: number = Math.max(0, x - width / 2);
      const right: number = Math.min(wall.length, x + width / 2);
      const low: number = Math.max(0, bottom);
      const top: number = Math.min(level.height, bottom + height);
      const cut: boolean = left < right && low < top;
      const group = cuts.get(wall)!;
      for (const other of group) {
        const depth = Math.min(right - other.left, other.right - left, top - other.bottom, other.top - low);
        if (depth > 0)
          report(new EnvironmentFault(at, "Overlap with " + other.name + " by " + depth + " m"));
      }
      const path: Path = [id, level.id, opening.id];
      const key = qualify(path);
      // Beside its wall it stands there and cuts nothing.
      if (cut)
        group.push({ left, right, bottom: low, top, name, placement: model ? key : null });
      const base = prepareCompose({ position: face.origin, rotation: face.rotation })(
        environmentFrame({ x, y: bottom, z: 0 }, reverse ? 180 : 0));
      const local = prepareCompose(base);
      const from = level.id + "/" + opening.wall.from;
      const spaceId = qualify([id, level.id, opening.wall.from]);
      publish(path, base);
      if (model) {
        const staged = model.poses?.get(name) ?? model;
        builder.sites(path, base, staged);
        emit.push(() => {
          builder.place(path, base, staged);
          for (const leaf of operation?.panels ?? []) state.sweeps.panels.push({ building: owner, opening: name, leaf,
            frame: local(environmentFrame(fill.origins.get(leaf.element)!)) });
        });
        const members = new Map<string, string>();
        for (const panel of operation?.panels ?? []) {
          const joint = model.joints.find((j) => j.id === panel.id)!;
          for (const part of joint.parts) members.set(part, panel.element);
        }
        const frameId = operation ? name + "/frame" : name;
        if (operation && operation.panels.length > 1)
          record.elements.push({ id: name, kind: opening.kind, parent: owner, space: from, model: null,
            transform: of(base.position, base.rotation) });
        for (const element of [frameId, ...fill.origins.keys()]) {
          const origin = fill.origins.get(element) ?? environmentFrame().position;
          const parts = model.scene.parts.filter((p) => (members.get(p.id) ?? frameId) === element).map((
            p,
          ) => {
            const transform = p.transform ?? identity();
            return { ...p, transform: { ...transform, translation: subtract(transform.translation, origin) } };
          });
          const modelId = owner + "/" + element;
          const nested = element !== frameId && element !== name;
          const pose = nested ? environmentFrame(origin) : local(environmentFrame(origin));
          record.models.push({ ...model.scene, id: modelId, parts });
          record.elements.push({ id: element, kind: element === frameId && operation ? "frame" : opening.kind,
            parent: nested ? name : owner, model: modelId, space: from, transform: of(pose.position, pose.rotation) });
        }
      }
      record.openings.push({ id: name, kind: opening.kind, boundary: boundary.id, fill: model ? name : null,
        profile: { outline: rect(left, right, low, top) }, ...(operation ? { operation } : {}) });
      pathNode(state.fixtures, path).value = { id: key, kind: "opening", entryId: key, frame: base,
        jointIds: operation?.panels.map((p) => p.id) ?? [], stops: [] };
      if (!clear) return;
      for (const side of ["left", "right", "head"] as const)
        publish([...path, "clear", side], local(environmentFrame({
          x: clear.z + (side === "head" ? 0 : side === "left" ? -clear.x / 2 : clear.x / 2),
          y: side === "head" ? clear.y : 0, z: 0,
        })));
      if (bottom || !cut) return;
      builder.landings.set(key, spaceId);
      const half: number = wall.thickness / 2;
      const portal = (side: "from" | "to", spaceId: string): Portal => ({ id: key + "/" + side, kind: "opening",
        spaceId, width: clear.x, height: clear.y,
        frame: local(environmentFrame({ x: clear.z, y: 0, z: side === "from" ? -half : half })) });
      const a = portal("from", spaceId);
      const passage = fill.passage;
      if (passage) {
        const floor = body.floor ?? body.finish;
        const ring = rect(passage.z - passage.x / 2, passage.z + passage.x / 2, -half, half)
          .map((p) => ({ x: p.x, y: 0, z: p.y }));
        patches.get(opening.wall.from)?.push({ ...environmentPatch(owner, spaceId, { id: name + "/threshold",
          kind: "floor", polygon: ring, height: { kind: "constant", value: 0 }, material: floor.material }, base, true), headroom: clear.y, depth: slab });
      }
      const other = opening.wall.to;
      if (!other) {
        emit.push(() => state.portals.push(a));
        return;
      }
      const b = portal("to", qualify([id, level.id, other]));
      const route = [a.frame.position, b.frame.position] as const;
      if (passage) record.connectors.push({ id: name, kind: "passage", from, to: level.id + "/" + other,
        width: passage.x, clearHeight: passage.y, bidirectional: true, elements: model ? [name] : [],
        route: passage === clear ? [...route] :
          [-half, half].map((z) => local(environmentFrame({ x: passage.z, y: 0, z })).position) });
      // The link runs through the middle of the whole opening, so a leaf beside it takes from both sides.
      const beside: number = passage ? passage.x - 2 * Math.abs(passage.z - clear.z) : 0;
      emit.push(() => routeLink(state, key, a, b, [{ kind: "level", points: route, width: beside > 0 ? beside : clear.x,
        height: clear.y, spaceId, surfaceId: beside > 0 ? key + "/threshold" : null, availableStart: null }],
        "both", operation ? key : null));
    });
    // A room that is left out above has its finding.
    for (const [room, rings] of plan.rooms) if (patches.has(room)) builder.attempt([...field, "rooms", room], () => {
      const faces: IRoomFace[] = enclose(room, rings);
      emit.push(() => state.rooms.push({ spaceId: qualify([id, level.id, room]), faces }));
    });
    for (const [index, wall] of plan.walls.entries()) {
      const boundary = record.boundaries.find(
        (b) => b.id === level.id + "/walls/" + index,
      )!;
      const face = boundary.face!;
      const group = cuts.get(wall)!;
      const ends: number[] = [...new Set([0, wall.length, ...group.flatMap((
        c,
      ) => [c.left, c.right])])].sort(
        (a, b) => a - b,
      );
      for (let i = 1; i < ends.length; ++i) {
        const a = ends[i - 1]!;
        const b = ends[i]!;
        let bottom: number = 0;
        for (
          const cut of
          group.filter((c) => c.left <= a && c.right >= b).sort(
            (c, d) => c.bottom - d.bottom,
          )
        ) {
          strip(bottom, cut.bottom);
          bottom = Math.max(bottom, cut.top);
        }
        strip(bottom, level.height);
        function strip(low: number, high: number): void {
          if (low >= high || !wall.thickness) return;
          const part: Path = [
            id,
            level.id,
            "walls",
            String(index),
            String(boundary.elements.length),
          ];
          boundary.elements.push(part.slice(1).join("/"));
          solid(
            part,
            "wall",
            null,
            {
              position: { ...face.origin, y: face.origin.y + low },
              rotation: face.rotation,
            },
            {
              type: "rectangle",
              x: a,
              z: -wall.thickness / 2,
              width: b - a,
              depth: wall.thickness,
            },
            high - low,
            wall.finish,
          );
        }
      }
    }
  }
  buildingRoofs(builder, id, body, levels, (path, kind, finish, corners) =>
    raise(path, kind, null, frame, finish, (key) =>
      environmentSlab(key, finish, corners),
    ),
  );
  builder.footprints.set(id, footprint);
  return () => {
    for (const build of [...emit, ...flights.map((flight) => flight.emit)])
      builder.attempt(path, build);
    state.buildings.push(record);
  };

  function solid(path: Path, kind: string, space: string | null, frame: IAutoMovieRigidTransform,
    outline: IAutoMovieEnvironmentOutline, height: number, finish: IAutoMovieEnvironmentFinish): void {
    if (height)
      raise(path, kind, space, frame, finish, (key) => environmentMass(key, { type: "mass", height, outline, finish }));
  }

  /** Build a solid and enter it in the record. */
  function raise(path: Path, kind: string, space: string | null, frame: IAutoMovieRigidTransform,
    finish: IAutoMovieEnvironmentFinish, make: (
      key: string,
    ) => ReturnType<typeof environmentMass>): void {
    emit.push(() => {
      const { scene, shapes } = make(qualify(path));
      builder.built(path, frame, scene, shapes, finish.material);
      record.models.push(scene);
      record.elements.push({
        id: path.slice(1).join("/"),
        kind,
        space,
        model: scene.id,
        parent: owner,
        transform: of(frame.position, frame.rotation),
      });
    });
  }

  function rect(left: number, right: number, low: number, high: number) {
    return [
      { x: left, y: low },
      { x: right, y: low },
      { x: right, y: high },
      { x: left, y: high },
    ];
  }
}
