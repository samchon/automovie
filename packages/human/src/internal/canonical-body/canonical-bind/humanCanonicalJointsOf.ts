import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { AutoMovieHumanBodyAnatomy } from "../../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import { humanCanonicalBindOf } from "./humanCanonicalBindOf";

/**
 * Joints of a person in the bind posture, where a skin is drawn round them.
 *
 * @param anatomy The measurements resolved for this drawing, if already known.
 * @returns Each joint by its name, in millimetres left, up and forward.
 */
export function humanCanonicalJointsOf(
  parameters: IAutoMovieHumanParameters,
  anatomy: IAutoMovieHumanBodyMeasures = AutoMovieHumanBodyAnatomy.resolve(parameters),
): Readonly<Record<string, AutoMovieVector3Tuple>> {
  const { bones } = humanCanonicalBindOf({
    ...parameters,
    body: {
      ...parameters.body,
      anatomy,
    },
  });
  return Object.fromEntries(
    bones.map(({ bone, position: [forward, up, left] }) => [
      bone,
      [left, up, forward],
    ]),
  );
}
