import type {
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanF1NativeLawPrepare } from "./humanF1NativeLawPrepare";

/**
 * Generate all active native sources and coupled root controls from one resolved anatomy invocation.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Directional tissue ratios generate complete native controls; independent skin datums determine proximal paths while bone-placed definitions own distal paths. Normalized F1 parent-chart footprints, source rails and root calipers share these fields.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One invocation resolves wall/limb profiles, material addresses, original native factories, roots and dependent points; constructionFrom subsequently consumes it unchanged.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No child loft or mesh generates a parent footprint, no source map is replaced after construction, and bands/margins/nets are not tuned. Given calipers drive the wall; girths remain measured checks.
 * @evidence contracts/development/common.md#meaningful-documentation IFields declares qualifications, independent skeleton/tissue inputs, fixed bilateral frame and fixed accepted lengths/rotations.
 * @evidence contracts/development/implementation.md#efficient-algorithms Bounded site/profile construction precedes one native-family pass; the caller supplies one original control bank shared by all generated sources.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work One calibration, original bank and skin-root definition serve all sources, reflection, ports, caps, features and downstream consumer calls.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returned families/readers borrow bounded original controls and call-owned maps for assembly lifetime; no module cache or process is created.
 */
export function humanF1NativeLawApply(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
  original: IAutoMovieHumanF1.IAssembly,
  bone: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
): IAutoMovieHumanF1.IAssembly {
  return humanF1NativeLawPrepare(original, originals).apply(fields, bone);
}
