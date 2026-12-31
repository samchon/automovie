import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypePull } from "../../../primitives/media/AutoMovieArchetypePull";
import { declarePullPart } from "./declarePullPart";
import { declareWallPullPart } from "./declareWallPullPart";

/** Dispatch flat-face or wall-terminated pull declarations to their matching helper. */
export function declareAnyPullPart(
  input: AutoMovieArchetypePull.IFlatInput,
): IAutoMoviePartAssembly;
export function declareAnyPullPart(
  input: AutoMovieArchetypePull.IWallInput,
): IAutoMoviePartLeaf;
export function declareAnyPullPart(
  input: AutoMovieArchetypePull.IInput,
): IAutoMoviePartAssembly | IAutoMoviePartLeaf;
export function declareAnyPullPart(
  input: AutoMovieArchetypePull.IInput,
): IAutoMoviePartAssembly | IAutoMoviePartLeaf {
  return input.kind === "wall"
    ? declareWallPullPart(input)
    : declarePullPart(input);
}
