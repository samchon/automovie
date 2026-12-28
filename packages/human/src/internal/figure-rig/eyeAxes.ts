import type {
  IAutoMovieHumanEyeTurn,
  IAutoMovieRigAxis,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { HUMAN_EYE_LIMIT } from "../eye-rig/HUMAN_EYE_LIMIT";

/**
 * How an eye turns, degrees: `twist` toward the left of the person, then `flexion` down.
 *
 * An eye does not roll about its line of sight, the `+Z` of its link.
 *
 * @param turn How far the eyes of the person turn, where that is known.
 */
export function eyeAxes(
  eye: "leftEye" | "rightEye",
  turn: IAutoMovieHumanEyeTurn | undefined,
): readonly IAutoMovieRigAxis[] {
  const { down, up, outer, inner } = { ...HUMAN_EYE_LIMIT, ...turn };
  const aside: IAutoMovieRigRange = eye === "leftEye"
    ? { least: -inner, most: outer }
    : { least: -outer, most: inner };
  return [
    {
      id: "twist",
      motion: "turn",
      direction: { x: 0, y: 1, z: 0 },
      range: aside,
      rest: 0,
    },
    {
      id: "flexion",
      motion: "turn",
      direction: { x: 1, y: 0, z: 0 },
      range: { least: -up, most: down },
      rest: 0,
    },
  ];
}
