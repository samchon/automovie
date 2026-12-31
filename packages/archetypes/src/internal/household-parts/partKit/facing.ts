import type { IAutoMovieModelDeclaration, IAutoMoviePartDeclaredFrame } from "@automovie/interface";

import type { Xyz } from "./Xyz";

/** A frame facing one way and, where stated, along one axis. */
export function facing(
  xyz: Xyz,
  out: Xyz,
  along?: Xyz,
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string> {
  return { type: "facing", xyz, out, ...(along === undefined ? {} : { along }) };
}
