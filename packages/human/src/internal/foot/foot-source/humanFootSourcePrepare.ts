import { AutoMovieEngineLoftViewSource } from "@automovie/engine";
import type {
  IAutoMovieHumanFootSource,
  IAutoMovieLoftViewSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

/**
 * Prepare the actual direct source once; generic girth and failed sources
 * remain failures.
 *
 * @evidence contracts/common.md#principled-implementation Admits the identical production part through ViewSource.create and retains its explicit failure.
 * @evidence contracts/common.md#clear-and-simple-design One owner record pairs the original part and native preparation.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not reconstruct a shape from four supports or a mesh.
 * @evidence contracts/common.md#meaningful-documentation Documents unsupported fullness and failed admission as construction errors.
 * @evidence contracts/performance.md#efficient-algorithms Delegates O(n) scalar preparation once without realizing a loft.
 * @evidence contracts/performance.md#reuse-equivalent-work Returns the preparation for all contacts in this definition.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The calling definition owns the finite result and releases it with that definition.
 */
export function humanFootSourcePrepare(
  part: IAutoMovieViewPart,
): IAutoMovieHumanFootSource.IComplete {
  const prepared: IAutoMovieLoftViewSource.IResult | null =
    AutoMovieEngineLoftViewSource.create(part);
  if (prepared === null)
    throw new Error(`${part.name}: direct original fullness is unavailable`);
  if (prepared.source === null)
    throw new Error(`${part.name}: ${JSON.stringify(prepared.diagnostics)}`);
  return { part, field: prepared.source };
}
