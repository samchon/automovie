import type {
  AutoMovieHumanSex,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

/**
 * The sex whose statistics a person's omitted measures follow: the person's,
 * else female.
 *
 * @param params Public input.
 */
export function humanBodyAnatomySexOf(
  params: IAutoMovieHumanParameters,
): AutoMovieHumanSex {
  return params.body.anatomy.sex ?? "female";
}
