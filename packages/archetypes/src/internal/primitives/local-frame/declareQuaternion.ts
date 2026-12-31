import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartFrame,
} from "@automovie/interface";

import type { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";

/** State a translated frame with an explicit unit quaternion orientation. */
export function declareQuaternion(
  xyz: AutoMovieArchetypeLocalFrame.Point,
  xyzw: readonly [number, number, number, number],
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartFrame, string> {
  return { xyz, xyzw };
}
