import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieDressing,
} from "@automovie/interface";

/**
 * Read the declaration and its shared fields once within one product request.
 * A missing field is a dependency too. Leave unrequested fields untouched.
 *
 * @param findDressing Lookup in the current request's scope.
 * @returns Readers valid only for this request.
 */
export function prepareDressingFields(
  findDressing: () => Dressing | undefined,
) {
  let declaration: Dressing | null | undefined;
  let targetWearer: Declared["wearer"] | null | undefined;
  let garments: Declared["layers"] | null | undefined;
  let stanceOfWearer: Declared["stance"] | null | undefined;
  function dressing(): Dressing | undefined {
    if (declaration === undefined) declaration = findDressing() ?? null;
    return declaration ?? undefined;
  }
  function wearerOfDressing(): Declared["wearer"] | undefined {
    if (targetWearer === undefined)
      targetWearer = dressing()?.field("wearer")?.value ?? null;
    return targetWearer ?? undefined;
  }
  function layersOfDressing(): Declared["layers"] | undefined {
    if (garments === undefined)
      garments = dressing()?.field("layers")?.value ?? null;
    return garments ?? undefined;
  }
  function stanceOfDressing(): Declared["stance"] {
    if (stanceOfWearer === undefined)
      stanceOfWearer = dressing()?.field("stance")?.value ?? null;
    return stanceOfWearer ?? undefined;
  }
  return { dressing, wearerOfDressing, layersOfDressing, stanceOfDressing };
}
type Dressing = IAutoMovieCompilerQueryContext.IMember<IAutoMovieDressing>;

type Declared = IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing>;
