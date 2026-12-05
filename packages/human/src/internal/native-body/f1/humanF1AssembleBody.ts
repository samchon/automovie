import type { IAutoMovieHumanBodyIdentity, IAutoMovieHumanF1, IAutoMovieViewPart } from "@automovie/interface";
import { humanF1Assemble } from "./humanF1Assemble";
import { humanF1ConstructionFrom } from "./humanF1ConstructionFrom";
import { humanF1NativeFrom } from "./humanF1NativeFrom";
import { humanF1NativeLawPrepare } from "../f1-native-law/humanF1NativeLawPrepare";


/**
 * Assemble the supplied body support field through its one source chain. The
 * only accepted body field is explicit hipJointCentreBreadth; no missing
 * clinical observation is filled from the accepted synthetic F1 calibration.
 * The supplied breadth sets only the stored femur's pelvis-local half-span;
 * AP/height, all reference rotations and other offsets stay independent.
 * Descendants follow that chain without a separate external ankle stance.
 * Central frames/datums and pose retain the fixed bilateral z=0 premise.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The support owner consumes the existing body field and changes its declared femur half-span, then the same assemble path places every family, datum and rail once from that complete chain.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure A narrow body-field entry delegates to the reusable support law and existing assembly; constructionFrom consumes the returned assembly without source replacement.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No unobserved clinical input is filled from F1's rig support calibration, no public body fields are silently consumed as a full identity, and no trunk/limb skin, margin, net or distal stance is compensated.
 * @evidence contracts/development/common.md#meaningful-documentation States the supplied-only field, synthetic F1 qualification, independent preserved inputs, descendant movement and fixed-frame premise.
 * @evidence contracts/development/implementation.md#efficient-algorithms One support-chain pass precedes the existing once-per-family assembly; unchanged F1 half-span reuses the stored chain and reference frames.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The entire returned assembly shares the same resolved chain, station maps and datum frames, including every root and descendant.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The assembly borrows its source records and one bounded chain/frame result for reader lifetime; no global cache or background work is created.
 */
export function humanF1AssembleBody(
  inputs: Required<
    Pick<IAutoMovieHumanBodyIdentity, "hipJointCentreBreadth">
  >,
): IAutoMovieHumanF1.IAssembly {
  const original: IAutoMovieHumanF1.IAssembly = humanF1Assemble();
  const originals: ReadonlyMap<string, IAutoMovieViewPart> =
    humanF1ConstructionFrom(original).sources;
  const prepared = humanF1NativeLawPrepare(original, originals);
  return humanF1NativeFrom(
    {
      ...prepared.fields,
      hipJointCentreBreadth: inputs.hipJointCentreBreadth,
    },
    prepared,
  );
}
