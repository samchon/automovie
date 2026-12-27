import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieRoutePlan,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { collisionIndex } from "../environment-runtime/collisionIndex";
import type { ISeparation } from "../shape-separation/ISeparation";
import type { ISeparationWorkspace } from "../shape-separation/ISeparationWorkspace";
import { createSeparation } from "../shape-separation/createSeparation";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import { placeSeparationPart } from "../shape-separation/placeSeparationPart";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import { separateCores } from "../shape-separation/separateCores";
import type { IRouteBody } from "./IRouteBody";
import type { IRouteRoom } from "./IRouteRoom";
import type { IRouteStand } from "./IRouteStand";

/** The place and the attitude of the world itself. */
const WORLD: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);

/** Prepare the solids of a scene for the distances of one body. */
export function prepareRouteRoom(
  scene: readonly IAutoMovieEnvironmentCollisionShape[], body: IRouteBody, { step, slope }: IAutoMovieRoutePlan.IBody,
): IRouteRoom {
  const solids = scene.flatMap(({ id, frame, bounds, geometry }) =>
    geometry.kind === "ground"
      ? []
      : [
          {
            id,
            bounds,
            core: prepareSeparationCore(
              geometry.kind === "hull"
                ? {
                    kind: "hull",
                    points: [...geometry.points],
                    id,
                    material: "",
                    transform: frame,
                  }
                : { ...geometry, id, material: "", transform: frame },
            ),
          },
        ],
  );
  const solidCount: number = solids.length;
  const flatSolids: boolean = solidCount <= FLAT_SOLID_LIMIT;
  const solidMinX: Float64Array = new Float64Array(solidCount);
  const solidMinY: Float64Array = new Float64Array(solidCount);
  const solidMinZ: Float64Array = new Float64Array(solidCount);
  const solidMaxX: Float64Array = new Float64Array(solidCount);
  const solidMaxY: Float64Array = new Float64Array(solidCount);
  const solidMaxZ: Float64Array = new Float64Array(solidCount);
  for (let i: number = 0; i < solidCount; ++i) {
    const b = solids[i]!.bounds;
    solidMinX[i] = b.min.x;
    solidMinY[i] = b.min.y;
    solidMinZ[i] = b.min.z;
    solidMaxX[i] = b.max.x;
    solidMaxY[i] = b.max.y;
    solidMaxZ[i] = b.max.z;
  }
  const within = flatSolids ? null : collisionIndex(solids);
  const work: ISeparationWorkspace = createSeparationWorkspace([
    ...body.cores,
    ...solids.map(({ core }) => core),
  ]);
  const centre: Float64Array = new Float64Array(3);
  const out: ISeparation = createSeparation();
  /** Least rise of the normal of a slope that the body can stand on. */
  const upright: number = 1 / hypotBinary64(1, slope);

  /**
   * Read every pair of the body and a solid in its way that is closer than a distance.
   *
   * @param under Hears of a slope that the body stands on.
   */
  function each(
    stand: IRouteStand,
    least: () => number,
    found: (solid: string) => void,
    under?: () => void,
  ): void {
    if (solidCount === 0) return;
    const { placed, up, pose, y } = stand;
    const level: boolean = up.y === 1;
    for (let c: number = 0; c < body.cores.length; ++c) {
      const core = body.cores[c]!;
      placeSeparationPart(placed, 0, core.centre, centre, 0);
      const x: number = centre[0]!, height: number = centre[1]!, z: number = centre[2]!;
      if (flatSolids) {
        for (let i: number = 0; i < solidCount; ++i) {
          if (level && solidMaxY[i]! - y <= step) continue;
          const limit: number = least();
          const around: number = core.reach + limit;
          if (
            solidMaxX[i]! < x - around ||
            solidMinX[i]! > x + around ||
            solidMaxY[i]! < height - around ||
            solidMinY[i]! > height + around ||
            solidMaxZ[i]! < z - around ||
            solidMinZ[i]! > z + around
          )
            continue;
          const entry = solids[i]!;
          if (
            !separateCores(core, placed, 0, entry.core, WORLD, 0, limit, work, out)
          )
            continue;
          const { pointB, normal } = out;
          // Heights of the point and of the solid's top over the plane of the contacts.
          const plane: number = level
            ? y
            : y - ((pointB.x - pose.x) * up.x + (pointB.z - pose.z) * up.z) / up.y;
          const down: number = -(normal.x * up.x +
            normal.y * up.y +
            normal.z * up.z);
          if (entry.bounds.max.y - plane <= step) {
            // Only on a level plane does it stay low.
            if (!level) under?.();
            continue;
          }
          if (down >= upright && pointB.y - plane <= step) {
            under?.();
            continue;
          }
          found(entry.id);
        }
        continue;
      }
      const initialAround: number = core.reach + least();
      for (const { id, bounds, core: solid } of within!({
        min: {
          x: x - initialAround,
          y: height - initialAround,
          z: z - initialAround,
        },
        max: {
          x: x + initialAround,
          y: height + initialAround,
          z: z + initialAround,
        },
      })) {
        if (level && bounds.max.y - y <= step) continue;
        const limit: number = least();
        const around: number = core.reach + limit;
        if (
          bounds.max.x < x - around ||
          bounds.min.x > x + around ||
          bounds.max.y < height - around ||
          bounds.min.y > height + around ||
          bounds.max.z < z - around ||
          bounds.min.z > z + around
        )
          continue;
        if (
          !separateCores(core, placed, 0, solid, WORLD, 0, limit, work, out)
        )
          continue;
        const { pointB, normal } = out;
        // Heights of the point and of the solid's top over the plane of the contacts.
        const plane: number = level
          ? y
          : y - ((pointB.x - pose.x) * up.x + (pointB.z - pose.z) * up.z) / up.y;
        const down: number = -(normal.x * up.x +
          normal.y * up.y +
          normal.z * up.z);
        if (bounds.max.y - plane <= step) {
          // Only on a level plane does it stay low.
          if (!level) under?.();
          continue;
        }
        if (down >= upright && pointB.y - plane <= step) {
          under?.();
          continue;
        }
        found(id);
      }
    }
  }

  return {
    read(stand, limit) {
      let room: number = limit, free: number = limit;
      each(stand, () => room, () => { room = out.distance; }, () => { free = Math.min(free, out.distance); });
      return { room, free: Math.min(free, room) };
    },
    miss(stand, clearance) {
      let nearestDistance: number = clearance;
      let nearestSolid: string | null = null;
      let sideX: number = 0, sideY: number = 0, sideZ: number = 0;
      each(stand, () => nearestDistance, (solid) => {
        nearestDistance = out.distance;
        nearestSolid = solid;
        sideX = out.normal.x;
        sideY = out.normal.y;
        sideZ = out.normal.z;
      });
      if (nearestSolid === null) return null;
      const side: IAutoMovieVector3 = { x: sideX, y: sideY, z: sideZ };
      const taken: number = extent(stand, side);
      let opposite: number = Infinity;
      each(stand, () => Math.min(opposite, taken), () => {
        const { normal } = out;
        if (normal.x * sideX + normal.y * sideY + normal.z * sideZ < 0)
          opposite = Math.min(opposite, out.distance);
      });
      return {
        limit: "room", excess: clearance - nearestDistance, solid: nearestSolid, pose: stand.pose,
        measured: taken + nearestDistance + (opposite === Infinity ? 0 : opposite),
        bound: taken + clearance * (opposite === Infinity ? 1 : 2),
      };
    },
  };

  /** Size of the placed body along a unit direction. */
  function extent({ placed }: IRouteStand, side: IAutoMovieVector3): number {
    let low: number = Infinity, high: number = -Infinity;
    for (const { vertices, radius } of body.cores)
      for (let o: number = 0; o < vertices.length; o += 3) {
        placeSeparationPart(placed, 0, vertices.subarray(o, o + 3), centre, 0);
        const along: number = centre[0]! * side.x +
          centre[1]! * side.y +
          centre[2]! * side.z;
        low = Math.min(low, along - radius);
        high = Math.max(high, along + radius);
      }
    return high - low;
  }
}

/** Solid count below which a flat typed AABB scan avoids index allocations. */
const FLAT_SOLID_LIMIT: number = 24;
