import type {
  IAutoMovieModelLine,
  IAutoMovieModelYieldCord,
} from "@automovie/interface";

/**
 * The limp cord of a part from its measured matter, or nothing for a rigid part.
 *
 * It asks for a simulation, so it is only for a picture that a joint, a table or the
 * curve of a line with a `length` cannot show. No matter is ever filled in.
 *
 * @param matter What the author measured of the cord; absent, the part is rigid.
 * @param held Ids of the sites where the cord is fast to the rigid rest; none for a
 *   cord that lies loose.
 * @param carries Ids of the parts that lie on the cord and go along with it.
 */
export function cordOf(
  matter: IAutoMovieModelLine.IMatter | undefined,
  held: readonly string[],
  carries: readonly string[] = [],
): { readonly yields?: IAutoMovieModelYieldCord } {
  if (matter === undefined) return {};
  return {
    yields: {
      type: "cord",
      matter,
      held,
      ...(carries.length > 0 ? { carries } : {}),
    },
  };
}
