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
  const within = collisionIndex(solids);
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
    const { placed, up, pose, y } = stand;
    for (const core of body.cores) {
      placeSeparationPart(placed, 0, core.centre, centre, 0);
      const around: number = core.reach + least();
      const x: number = centre[0]!, height: number = centre[1]!, z: number = centre[2]!;
      for (const { id, bounds, core: solid } of within({
        min: { x: x - around, y: height - around, z: z - around },
        max: { x: x + around, y: height + around, z: z + around },
      })) {
        if (
          !separateCores(core, placed, 0, solid, WORLD, 0, least(), work, out)
        )
          continue;
        const { pointB, normal } = out;
        // Heights of the point and of the solid's top over the plane of the contacts.
        const plane: number = y -
          ((pointB.x -
          pose.x) * up.x +
          (pointB.z -
          pose.z) * up.z) / up.y;
        const down: number = -(normal.x * up.x +
          normal.y * up.y +
          normal.z * up.z);
        if (bounds.max.y - plane <= step) {
          // Only on a level plane does it stay low.
          if (up.y < 1) under?.();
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
      const nearest: { distance: number; solid: string | null } = { distance: clearance, solid: null };
      const side: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      each(stand, () => nearest.distance, (solid) => {
        Object.assign(nearest, { distance: out.distance, solid });
        Object.assign(side, out.normal);
      });
      const { distance, solid } = nearest;
      if (solid === null) return null;
      const taken: number = extent(stand, side);
      let opposite: number = Infinity;
      each(stand, () => Math.min(opposite, taken), () => {
        const { normal } = out;
        if (normal.x * side.x + normal.y * side.y + normal.z * side.z < 0)
          opposite = Math.min(opposite, out.distance);
      });
      return {
        limit: "room", excess: clearance - distance, solid, pose: stand.pose,
        measured: taken + distance + (opposite === Infinity ? 0 : opposite),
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
