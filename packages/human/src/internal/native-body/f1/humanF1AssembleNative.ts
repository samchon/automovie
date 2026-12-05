import type { IAutoMovieHumanF1, IAutoMovieHumanF1NativeLaw } from "@automovie/interface";
import { humanF1Assemble } from "./humanF1Assemble";
import { humanF1ConstructionFrom } from "./humanF1ConstructionFrom";
import { humanF1NativeFrom } from "./humanF1NativeFrom";
import { humanF1NativeLawPrepare } from "../f1-native-law/humanF1NativeLawPrepare";


/**
 * Resolve independent directional tissue fields and the supplied support
 * through the real native figure path. Fixed accepted lengths/rotations and
 * qualified material proxies retain their stated scope; this is not a
 * complete clinical identity inverse.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The existing support law and frame composer resolve the skeleton, while NativeLaw generates every source/control/root from those fields and one original-control bank before construction consumes it.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure A distinct supplied-field entry returns the same IAssembly consumed by constructionFrom; no ignored pose or late source replacement is accepted.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No missing observation or regression covariate is filled. The original bank is generated from authored F1 source controls, not a person's mesh or reference file.
 * @evidence contracts/development/common.md#meaningful-documentation Names input qualifications, independent tissue/support and the fixed-length provisional scope.
 * @evidence contracts/development/implementation.md#efficient-algorithms One baseline source-bank generation precedes field calibration; every native field invocation uses the same builder and reuses that bank.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The original calibration/control bank is shared by every affected family, reflected source and connection in this invocation.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The returned assembly owns its bounded source readers and borrows the original immutable controls for reader lifetime; no global source cache or process is introduced.
 */
export function humanF1AssembleNative(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
): IAutoMovieHumanF1.IAssembly {
  const original: IAutoMovieHumanF1.IAssembly = humanF1Assemble();
  return humanF1NativeFrom(
    fields,
    humanF1NativeLawPrepare(
      original,
      humanF1ConstructionFrom(original).sources,
    ),
  );
}
