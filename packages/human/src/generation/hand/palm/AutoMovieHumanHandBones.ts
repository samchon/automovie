import type {
  AutoMovieHumanSex,
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandBones,
  IAutoMovieHumanHandMeasures,
  IAutoMovieLoftContract,
} from "@automovie/interface";

import { humanHandBonesCrease } from "../../../internal/hand/hand-bones/humanHandBonesCrease";
import { humanHandBonesOf } from "../../../internal/hand/hand-bones/humanHandBonesOf";
import { humanHandBonesSided } from "../../../internal/hand/hand-bones/humanHandBonesSided";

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
 */
export namespace AutoMovieHumanHandBones {
  /**
   * Place a hand without constructing or measuring a palm, digit or mesh.
   * Public lengths are measured in the straightened measuring pose; shared bind
   * flexions turn the phalanges while keeping each segment's length.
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
