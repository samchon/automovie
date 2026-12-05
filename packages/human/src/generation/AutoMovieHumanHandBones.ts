import type {
  AutoMovieHumanSex,
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandBones,
  IAutoMovieHumanHandMeasures,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import { humanHandBonesCrease } from "../internal/hand/hand-bones/humanHandBonesCrease";
import { humanHandBonesOf } from "../internal/hand/hand-bones/humanHandBonesOf";
import { humanHandBonesSided } from "../internal/hand/hand-bones/humanHandBonesSided";

/**
 * Pure hand joint definitions, before skin: measured metacarpal and phalanx
 * ratios on the person's lengths, with a conventional packing of PIP breadth
 * proxies inside the hand breadth (`docs/anatomy/hand.md`, Finger widths and
 * webs). PIP breadth is not an observed MCP breadth. Metacarpal bases are
 * level. The thumb uses the retained thenar branch direction, transferred from
 * the form's nominal axial crease into this hand's material frame; its CMC is
 * that ray's intersection with the metacarpal-base plane. This is a placement
 * convention, not a measured CMC or an old skin solve. The common forearm WJC
 * keeps its retained 1.5 mm stylion offset; de Leva's hand-specific Table 2
 * offsets of 2.2/2.4 mm are different datums. Applying the hand ratios here is
 * an explicit transfer to that shared WJC, not a claim that the paper measured
 * this identical hand origin. MET3-to-MCP, interarticular-to-joint-centre and
 * thumb-crease-to-MCP transfers remain placement proxies. Public palm length
 * owns the proximal digit-III crease, independently of these joint and web
 * definitions.
 *
 * @evidence contracts/common.md#principled-implementation Combines the named published segment ratios with explicit WJC, joint-centre and breadth-packing transfers before any skin exists.
 * @evidence contracts/common.md#clear-and-simple-design One source record carries actual joints, the material frame, packing centre and independent crease to skeleton and view consumers.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts States each retained proxy and bind convention instead of fitting an individual source or reading constructed skin.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes stylion/WJC, MET3/MCP, interarticular/joint-centre, crease/web and PIP/MCP breadth definitions with calibration units.
 * @evidence contracts/performance.md#efficient-algorithms Places a fixed five-digit manifest with constant-size vector arithmetic.
 * @evidence contracts/performance.md#reuse-equivalent-work Each sided hand record supplies both bind joints and original digit/palm inputs.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Owns fixed module ratios and call-owned records without a person cache or source-skin reference.
 */
export namespace AutoMovieHumanHandBones {
  /**
   * Place a hand without constructing or measuring a palm, digit or mesh.
   * Public lengths are measured in the straightened measuring pose; shared bind
   * flexions turn the phalanges while keeping each segment's length.
   *
   * @evidence contracts/common.md#principled-implementation Uses Reddy's MC ratios, de Leva's third-MC reach, Buryanov's web/joint ratios and the existing shared bind posture; no generated skin is queried.
   * @evidence contracts/common.md#clear-and-simple-design Publishes four-centre digit records that both skeleton and body construction can consume.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Each hand reads its own public dimensions; PIP packing proxies and the unmeasured CMC convention are explicit, without person-specific corrections.
   * @evidence contracts/common.md#meaningful-documentation Separates web-to-tip, wrist-to-web, MC total length and breadth-proxy datums and states calibration units.
   * @evidence contracts/performance.md#efficient-algorithms Places five fixed-size joint records with linear vector arithmetic rather than running an old skin solver.
   * @evidence contracts/performance.md#reuse-equivalent-work A single hand frame and packing supplies all digits and the palm's distal centre.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returns owned tuples only and keeps no identity cache or calibration reference.
   */
  export function of(
    wrist: AutoMovieVector3Tuple,
    given: IAutoMovieHumanHandMeasures,
    sex: AutoMovieHumanSex,
    scale: number,
    diagnostics: IAutoMovieLoftContract.IDiagnostic[],
  ): IAutoMovieHumanHandBones.IOutput {
    return humanHandBonesOf(wrist, given, sex, scale, diagnostics);
  }

  /**
   * Reflect the generating points and directions together, retaining the
   * digit's material dorsal rather than reconstructing it from bent bones.
   *
   * @evidence contracts/common.md#principled-implementation Applies the body's declared bilateral reflection to every source point and material direction together.
   * @evidence contracts/common.md#clear-and-simple-design One sided record supplies both skeleton and original digit construction.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts No frame is re-estimated from bent joints and no new posture or person coefficient is introduced.
   * @evidence contracts/common.md#meaningful-documentation Distinguishes generating material directions from a reconstructed phalanx normal.
   * @evidence contracts/performance.md#efficient-algorithms Reflects five fixed-size digit records with constant-size vector arithmetic.
   * @evidence contracts/performance.md#reuse-equivalent-work The canonical side reuses its actual source; the reflected record is shared by bind and curve consumers.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returns source-owned records without a global cache or calibration reference.
   */
  export function sided(
    hand: IAutoMovieHumanHandBones.IOutput,
    sign: 1 | -1,
  ): IAutoMovieHumanHandBones.IOutput {
    return humanHandBonesSided(hand, sign);
  }

  /**
   * Public stylion-to-crease length on the straightened measuring path,
   * carried onto the proximal phalanx in the bind. The shared WJC offset and
   * MCP reach are removed once before that transport.
   *
   * @evidence contracts/common.md#principled-implementation Subtracts the shared stylion/WJC offset and actual wrist-to-MCP3 reach, then carries the remainder along the generated proximal direction.
   * @evidence contracts/common.md#clear-and-simple-design One point calculation keeps the independent public crease outside the bone/web ratio definitions.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Uses no skin path or flexed wrist-to-crease Euclidean distance as the straight measuring input.
   * @evidence contracts/common.md#meaningful-documentation States the measuring-to-bind transfer and the offset removed exactly once.
   * @evidence contracts/performance.md#efficient-algorithms Uses fixed-size vector differences, two norms and a scaled addition.
   * @evidenceExclude contracts/performance.md#reuse-equivalent-work One local point query coordinates no cross-request or effectful work.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returns a new tuple and retains no hand or skin reference.
   */
  export function crease(
    wrist: AutoMovieVector3Tuple,
    mcp: AutoMovieVector3Tuple,
    pip: AutoMovieVector3Tuple,
    palm: number,
    scale: number,
  ): AutoMovieVector3Tuple {
    return humanHandBonesCrease(wrist, mcp, pip, palm, scale);
  }
}
