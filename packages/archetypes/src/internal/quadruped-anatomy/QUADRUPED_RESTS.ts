import type {
  IAutoMovieModelRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * Where a four-legged animal rests its weight when it lies or kneels, each a point
 * with `+Y` out of the body:
 *
 * - `sternum`: under the front of the trunk, between the shoulders.
 * - `leftFlank`, `rightFlank`: the side of the trunk half way along it.
 * - `leftCarpus`, `rightCarpus`: the front of the fore limb's knee.
 * - `leftStifle`, `rightStifle`: the front of the hind limb's knee.
 * - `leftHock`, `rightHock`: the back of the hock.
 */
export const QUADRUPED_RESTS: readonly IAutoMovieModelRig.ISite[] = [
  rest("sternum", "trunk", "max", { x: 0, y: -1, z: 0 }),
  ...(
    [
      ["left", 1],
      ["right", -1],
    ] as const
  ).flatMap(([side, x]) => [
    rest(`${side}Flank`, "trunk", "center", { x, y: 0, z: 0 }),
    rest(`${side}Carpus`, `${side}ForeCannon`, "min", { x: 0, y: 0, z: 1 }),
    rest(`${side}Stifle`, `${side}HindTibia`, "min", { x: 0, y: 0, z: 1 }),
    rest(`${side}Hock`, `${side}HindCannon`, "min", { x: 0, y: 0, z: -1 }),
  ]),
];

/** The point of a bone's surface that lies this way from a place on its axis. */
function rest(
  id: string,
  part: AutoMovieArchetypeQuadrupedBody.Bone,
  along: "min" | "center" | "max",
  toward: IAutoMovieVector3,
): IAutoMovieModelRig.ISite {
  return {
    id,
    at: {
      part,
      cast: { from: { part, align: { y: along } }, toward, stop: "exit" },
    },
    surface: { type: "point" },
  };
}
