import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { AutoMovieHumanBodyAnatomy } from "../../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import { humanCanonicalBindOf } from "./humanCanonicalBindOf";

/**
 * Joints of a person in the bind posture, where a skin is drawn round them.
 *
 * @returns Each joint by its name, in millimetres left, up and forward.
 */
export function humanCanonicalJointsOf(
  parameters: IAutoMovieHumanParameters,
): Readonly<Record<string, AutoMovieVector3Tuple>> {
  const { bones } = humanCanonicalBindOf({
    ...parameters,
    body: {
      ...parameters.body,
      anatomy: AutoMovieHumanBodyAnatomy.resolve(parameters),
    },
  });
  return Object.fromEntries(
    bones.map(({ bone, position: [forward, up, left] }) => [
      bone,
      [left, up, forward],
    ]),
  );
}
