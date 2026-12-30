import type {
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieEnvironmentWalkable,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { flatDoubledArea } from "../planar-area/flatDoubledArea";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { prepareClipConvexPlan } from "../primitive-meshing/prepareClipConvexPlan";
import { inverse, prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion";
import { add, scale } from "../vectors/vector3";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { collisionIndex } from "./collisionIndex";
import { environmentFaults } from "./environmentFaults";
import { erodePlan } from "./erodePlan";
import { isUprightFrame } from "./isUprightFrame";
import { planBounds } from "./planBounds";
import { planPieces } from "./planPieces";
import { walkableGroups } from "./walkableGroups";
import { walkableSection } from "./walkableSection";

// RecastFilter.cpp:176-201 removes inadequate headroom before erosion.
// Only the exposed perimeter is eroded. A neck too narrow for the agent parts a floor into regions.
// A floor on which the way of the agent cannot be found is told, and the others are given.
/**
 * @reference [Recast Navigation](https://github.com/recastnavigation/recastnavigation):
 * the floor without headroom left out
 */
export function walkableRegions(
  state: Pick<IEnvironmentState, "patches" | "portals">, spaceId: string,
  agent: IAutoMovieEnvironmentWalkable.IAgent,
  tell: (fault: EnvironmentFault) => void = (fault) => {
  throw fault;
},
  layerFrame?: IAutoMovieRigidTransform,
): IAutoMovieEnvironmentWalkable {
  if (layerFrame && !isUprightFrame(layerFrame)) {
    const invFrame: IAutoMovieRigidTransform = inverse(layerFrame);
    const toLocal = preparePoint(invFrame);
    const toLocalFrame = prepareCompose(invFrame);
    const toWorld = preparePoint(layerFrame);
    const localState: Pick<IEnvironmentState, "patches" | "portals"> = {
      patches: state.patches
        .filter((patch) => patch.support.spaceId === spaceId)
        .map((patch) => ({
          ...patch,
          support: {
            ...patch.support,
            boundary: patch.support.boundary.map(toLocal),
            holes: patch.support.holes.map((ring) => ring.map(toLocal)),
          },
        })),
      portals: state.portals
        .filter((portal) => portal.spaceId === spaceId)
        .map((portal) => ({
          ...portal,
          frame: toLocalFrame(portal.frame),
        })),
    };
    const localResult = walkableRegions(localState, spaceId, agent, tell);
    return {
      spaceId: localResult.spaceId,
      regions: localResult.regions.map((region) => ({
        id: region.id,
        boundary: region.boundary.map(toWorld),
        holes: region.holes.map((ring) => ring.map(toWorld)),
        openings: region.openings.map((opening) => ({
          portalId: opening.portalId,
          from: toWorld(opening.from),
          to: toWorld(opening.to),
        })),
        seams: region.seams.map((seam) => ({
          surfaces: seam.surfaces,
          points: seam.points.map(toWorld),
        })),
        patches: region.patches.map((patch) => ({
          surfaceId: patch.surfaceId,
          availableStart: patch.availableStart,
          boundary: patch.boundary.map(toWorld),
          holes: patch.holes.map((ring) => ring.map(toWorld)),
        })),
      })),
    };
  }
  for (const key of ["radius", "height"] as const) if (agent[key] < 0)
    tell(new EnvironmentFault(["agent", key], `An agent's ${key} below zero is taken as none`, undefined, undefined, agent[key]));
  const radius: number = Math.max(0, agent.radius);
  const height: number = Math.max(0, agent.height);
  const regions: IAutoMovieEnvironmentWalkable.IRegion[] = [];
  const eligible = state.patches.filter((patch) => patch.support.spaceId === spaceId &&
    patch.walkable && (patch.headroom ?? Infinity) >= height);
  const eligiblePortals = state.portals.filter((portal) =>
    portal.spaceId === spaceId &&
    portal.width >= 2 * radius &&
    (portal.height ?? Infinity) >= height,
  );
  const eps = placeWeldDistance(
    eligible.flatMap(({ support }) => support.boundary),
  );
  for (const group of walkableGroups(eligible, tell)) try {
    region(group);
  } catch (error) {
    const { surfaceId } = group.rows[0]!.support;
    for (const fault of environmentFaults(error, []))
      tell(new EnvironmentFault(fault.segments, `${fault.message} on ${surfaceId}, which is left out`));
  }
  return { spaceId, regions };

  function areaOf(ring: readonly IAutoMovieVector3[]): number {
    return ring.length < 3
      ? 0
      : measurePlanarArea(ring.map((p) => ({ x: p.x, y: p.z })));
  }

  function region(group: ReturnType<typeof walkableGroups>[number]): void {
    const lift = (
      ring: readonly IAutoMovieEnvironmentPlanPoint[],
    ): IAutoMovieVector3[] =>
      ring.map(({ x, z }) => ({ x, y: group.height(x, z), z }));
    // Precompute group-level portal containment and ring edge normals ONCE per group
    // instead of repeating them for every eroded sub-component and portal.
    const contains = prepareSurfaceContainsPoint(group.boundary);
    const voids = group.holes.map((h) => prepareSurfaceContainsPoint(h, false));
    interface IRingEdge {
      readonly ax: number;
      readonly az: number;
      readonly length: number;
      readonly nx: number;
      readonly nz: number;
      readonly winding: number;
    }
    const groupPortals: {
      readonly id: string;
      readonly from: IAutoMovieVector3;
      readonly to: IAutoMovieVector3;
    }[] = [];
    if (eligiblePortals.length > 0) {
      let ringEdges: IRingEdge[] | undefined;
      for (const portal of eligiblePortals) {
        const p = portal.frame.position;
        if (
          !contains(p) ||
          voids.some((test) => test(p)) ||
          Math.abs(group.height(p.x, p.z) - p.y) > eps
        )
          continue;
        if (!ringEdges) {
          ringEdges = [];
          for (const ring of [group.boundary, ...group.holes]) {
            const winding = Math.sign(areaOf(ring)) * (ring === group.boundary ? 1 : -1);
            for (let i: number = 0; i < ring.length; ++i) {
              const a = ring[i]!;
              const b = ring[(i + 1) % ring.length]!;
              const length = hypotBinary64(b.x - a.x, b.z - a.z);
              ringEdges.push({
                ax: a.x,
                az: a.z,
                length,
                nx: (a.z - b.z) / length,
                nz: (b.x - a.x) / length,
                winding,
              });
            }
          }
        }
        const shift = rotateVector(portal.frame.rotation, {
          x: portal.width / 2 - radius,
          y: 0,
          z: 0,
        });
        let center = p;
        for (const edge of ringEdges) {
          const along = (p.x - edge.ax) * edge.nz - (p.z - edge.az) * edge.nx;
          if (
            along < -eps || along > edge.length + eps ||
            Math.abs((p.x - edge.ax) * edge.nx + (p.z - edge.az) * edge.nz) > eps ||
            Math.abs(shift.x * edge.nx + shift.z * edge.nz) > eps
          ) continue;
          center = {
            x: p.x + edge.winding * radius * edge.nx,
            y: p.y,
            z: p.z + edge.winding * radius * edge.nz,
          };
        }
        groupPortals.push({
          id: portal.id,
          from: add(center, scale(shift, -1)),
          to: add(center, shift),
        });
      }
    }
    if (!radius) part(group, group.boundary, group.holes, 0, groupPortals);
    else for (
      const [i, { boundary, holes }] of
      erodePlan(group.boundary, group.holes, radius).entries()
    )
      part(group, lift(boundary), holes.map(lift), i, groupPortals);
  }

  /** One connected part of a floor. The second and every further one is counted in its id. */
  function part(
    group: ReturnType<typeof walkableGroups>[number],
    boundary: IAutoMovieVector3[],
    holes: IAutoMovieVector3[][],
    index: number,
    groupPortals: readonly { readonly id: string; readonly from: IAutoMovieVector3; readonly to: IAutoMovieVector3 }[],
  ): void {
    const id = group.rows[0]!.support.surfaceId;
    const pieces = planPieces(boundary, holes, id);
    const section = walkableSection(pieces, group.height);
    const openings: IAutoMovieEnvironmentWalkable.IOpening[] = [];
    for (const portal of groupPortals) {
      for (const [from, to] of section(portal.from, portal.to))
        openings.push({ portalId: portal.id, from, to });
    }
    const seams = group.seams.flatMap(({ surfaces, points }) =>
      points.slice(1).flatMap((p, i) =>
        section(points[i]!, p).map((points) => ({ surfaces, points })),
      ),
    );
    const patches: IAutoMovieEnvironmentWalkable.IPatch[] = [];
    const clips = pieces.map((piece) => ({
      clip: prepareClipConvexPlan(piece),
      bounds: planBounds(piece, 0),
    }));
    const clipIndex = clips.length > 4 ? collisionIndex(clips) : null;
    for (const { support } of group.rows) {
      const { surfaceId, availableStart } = support;
      if (!radius)
        patches.push({ surfaceId, availableStart, boundary: support.boundary, holes: support.holes });
      else if (
        group.rows.length === 1 ||
        group.rows[0]!.rule.kind === "graded" && surfaceId === id
      )
        patches.push({ surfaceId, availableStart, boundary, holes });
      else for (
        const ring of
        planPieces([...support.boundary], support.holes.map((
        h,
      ) => [...h]), surfaceId)
      ) {
        const ringBounds = planBounds(ring, 0);
        const candidates = clipIndex ? clipIndex(ringBounds) : clips;
        for (const entry of candidates) {
          if (
            !clipIndex && (
              entry.bounds.max.x < ringBounds.min.x || entry.bounds.min.x > ringBounds.max.x ||
              entry.bounds.max.z < ringBounds.min.z || entry.bounds.min.z > ringBounds.max.z
            )
          ) continue;
          const polygon = entry.clip(ring);
          if (2 * Math.abs(areaOf(polygon)) <= flatDoubledArea(polygon, "x", "z"))
            continue;
          patches.push({ surfaceId, availableStart, holes: [], boundary: polygon.map((
            { x, z },
          ) =>
            ({ x, y: group.height(x, z), z })) });
        }
      }
    }
    regions.push({
      id: index ? `${id}#${index + 1}` : id,
      boundary,
      holes,
      openings,
      seams,
      patches,
    });
  }
}
