import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieModelProducts,
} from "@automovie/interface";

/**
 * Name a registered skin by its inputs, with the digest that the header of its archive
 * spells. The store that keeps the archive adds the program that prepared it.
 */
export function humanSkinIdentity(
  context: Pick<IAutoMovieCompilerQueryContext, "digest">,
  input: Omit<IAutoMovieModelProducts.ISkinPreparation, "identity">,
): string {
  const { branches, parameters, skeleton, bind, construction } = input;
  return context.digest({
    producer: "human.registeredSkin",
    ...(branches?.length && { branches }),
    parameters,
    skeleton,
    ...(bind ? { bind } : {}),
    construction,
  });
}
