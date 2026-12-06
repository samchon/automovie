import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { invalidSemanticMask } from "./invalidSemanticMask";

/*
 * Compare one semantic record's complete key set without normalizing it.
 */
export function exactSemanticMaskKeys(
  value: object,
  expected: readonly string[],
  name: string,
): void {
  const actual: string[] = Object.keys(value).sort(
    AutoMovieEngineRenderTarget.compareAutoMovieRenderIds,
  );
  const canonical: string[] = [...expected].sort(
    AutoMovieEngineRenderTarget.compareAutoMovieRenderIds,
  );
  if (
    actual.length !== canonical.length ||
    actual.some(
      (key: string, index: number): boolean => key !== canonical[index],
    )
  )
    invalidSemanticMask(
      `semantic mask ${name} keys are invalid; expected ${canonical.join(", ")}`,
    );
}
