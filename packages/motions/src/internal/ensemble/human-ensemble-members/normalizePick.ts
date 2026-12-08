import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanEnsembleRolePick,
} from "@automovie/interface";

/** Expand a role pick shorthand to its tagged form. */
export function normalizePick(
  input: IAutoMovieMotionHumanEnsemble.RolePickInput | undefined,
): IAutoMovieMotionHumanEnsembleRolePick | undefined {
  if (input === undefined) return undefined;
  if (typeof input === "string") return { type: "rank", rank: input };
  // A bare index list is the indices shorthand; a list declares no tag.
  return "type" in input ? input : { type: "indices", indices: input };
}
