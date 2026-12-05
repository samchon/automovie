import type { AutoMovieVector3Tuple, IAutoMovieHumanF1, IAutoMovieHumanF1NativeLaw, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { humanF1CentresLocal } from "../f1-centres/humanF1CentresLocal";
import { humanF1SegmentLengthsChain } from "../../calibration/f1-segment-lengths/humanF1SegmentLengthsChain";
import { humanF1Resolve } from "./humanF1Resolve";
import { placeHumanHipSupport } from "../../leg/placeHumanHipSupport";


/**
 * A person's complete native assembly from one prepared original bank: the
 * one owner that turns fields into a skeleton and then into sources. Every
 * native entry and every round tool goes through it, so no caller composes a
 * chain of its own and silently drops a field the owner reads (a tool that
 * placed only the hip support built every length case as f1).
 *
 * @evidence contracts/development/implementation.md#principled-implementation Skeleton first: segment lengths move the joint centres, the hip support sets the femur's half-span on that chain, every stored datum is read at the person, and the prepared native law generates the sources on those frames.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One chain composition, one frame resolution and one application of the prepared law.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No field is defaulted from f1: the fields are complete by type, and a trunk length or a breast projection the law cannot generate is refused by the builder.
 * @evidence contracts/development/implementation.md#efficient-algorithms One pass over the chain and one placement per family before the builder's own work.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The caller's prepared bank and calibration serve every person; f1's own lengths return the stored chain and its reference frames.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The returned assembly borrows the prepared bank for its readers' lifetime; nothing global is retained.
 * @evidence contracts/development/common.md#meaningful-documentation States the order of skeleton, datums and sources, and why callers must not compose their own chain.
 */
export function humanF1NativeFrom(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
  prepared: IAutoMovieHumanF1NativeLaw.IPrepared,
): IAutoMovieHumanF1.IAssembly {
  // The skeleton first: each segment length moves the joint centre at its far end (`AutoMovieHumanF1SegmentLengths.chain`), then the
  // hip support sets the femur's half-span on that chain. f1's own lengths return the stored chain itself.
  const chain: readonly IAutoMovieHumanSegmentJoint[] =
    placeHumanHipSupport(
      fields,
      humanF1SegmentLengthsChain(fields.lengths),
      "femur",
    );

  // Every stored datum at the person: spread with its hand or foot, scaled with its digit's last bone, moved with its anchoring joint.
  return prepared.apply(
    fields,
    humanF1Resolve(undefined, chain, false, (name: string): AutoMovieVector3Tuple =>
      humanF1CentresLocal(name, fields.lengths, chain),
    ),
  );
}
