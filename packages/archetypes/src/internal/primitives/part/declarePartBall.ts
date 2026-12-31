import type { IAutoMoviePartBall, IAutoMoviePartRef } from "@automovie/interface";

/** Join two ports by a three-freedom swing-and-twist ball joint. */
export function declarePartBall(
  from: IAutoMoviePartRef,
  to: IAutoMoviePartRef,
  input: Omit<IAutoMoviePartBall, "type" | "from" | "to">,
): IAutoMoviePartBall {
  return { ...input, type: "ball", from, to };
}
