import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanLegBones,
  IAutoMovieHumanLegProximal,
  IAutoMovieHumanLegWalk,
  IAutoMovieHumanSourceRealization,
  IAutoMovieHumanWalkPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_LEG_WALK_ORDER } from "../../internal/leg/leg-walk/HUMAN_LEG_WALK_ORDER";
import { HUMAN_LEG_WALK_SITES } from "../../internal/leg/leg-walk/HUMAN_LEG_WALK_SITES";
import { humanLegWalkCreate } from "../../internal/leg/leg-walk/humanLegWalkCreate";
import { humanLegWalkDefine } from "../../internal/leg/leg-walk/humanLegWalkDefine";
import { humanLegWalkReparent } from "../../internal/leg/leg-walk/humanLegWalkReparent";
import { humanLegWalkSource } from "../../internal/leg/leg-walk/humanLegWalkSource";

/**
 * One leg as one walk over the femur and the tibia (#3048): straight along each
 * bone's mechanical axis at the neutral pose, the knee a C2 turn over its own
 * depth. Declared extension domes close the base path above and below the
 * limb. A supplied actual hip parent constrains the unmeasured proximal outward
 * source; the foot reads the same actual ankle source. Final joining remains
 * the construction tree's separate responsibility.
 *
 * Ends. Above the hip centre the walk runs on along the femur's line by the
 * thigh site's largest edge; below the ankle centre it runs on along the
 * tibia's line by the ankle site's largest edge. These engineering reaches
 * place closing points, not a proof that every hidden phase is contained or
 * crosses its host once. The actual canonical hip field supplies the optional
 * proximal contact and physical jets; the named-thigh-and-later source is
 * retained. A local source transfer alone does not certify the complete contact
 * arc or final world C2.
 *
 * Sites. The five published tapes the anatomy carries at their sites (ISO
 * 8559-1 5.3.20 thigh below the gluteal fold, ANSUR II's lower thigh at the
 * suprapatella, 5.3.22 the knee at mid-patella, 5.3.24 the calf at its widest,
 * 5.3.26 the ankle at its least), each placed on its bone by its height and
 * owning the section's fullness there; each site's box (its anterior, lateral,
 * posterior and medial edges from the bone's axis) is the caller's law, its
 * named edge toward the median plane stopped there. Continuous source clearance
 * is checked separately. The knee's depth sets the knee's turn.
 */
export namespace AutoMovieHumanLegWalk {
  /** The sites, from the hip down. */
  export const SITES = HUMAN_LEG_WALK_SITES;

  /**
   * Control points and ring phases of every section: 256, over four times the
   * reference pack's about 57 spans per leg section (`generalization.md`, Leg),
   * a multiple of 4.
   */
  export const ORDER = HUMAN_LEG_WALK_ORDER;

  /**
   * Prepare the actual leg family once; its retained distal interval serves the
   * foot while the full proximal source is separately assembled.
   */
  export function define(
    name: string,
    bones: Pick<IAutoMovieHumanLegBones.IBones, "hip" | "knee" | "ankle">,
    law: IAutoMovieHumanLegWalk.ILaw,
    gap: number,
    parent?: IAutoMovieHumanLegProximal.IParent,
  ): IAutoMovieHumanLegWalk.IDefinition {
    return humanLegWalkDefine(name, bones, law, gap, parent);
  }

  /**
   * Author one actual trial from the immutable base preparation. Reusing that
   * base avoids solving the identical five tapes again for every parent trial.
   * A previous trial is not a new base and cannot accumulate shape changes.
   */
  export function reparent(
    base: IAutoMovieHumanLegWalk.IDefinition,
    parent: IAutoMovieHumanLegProximal.IParent,
  ): IAutoMovieHumanLegWalk.IDefinition {
    return humanLegWalkReparent(base, parent);
  }

  /**
   * Build and loft one leg.
   *
   * @param name The chain's name, `leg.left` or `leg.right`.
   * @param bones The side's hip, knee and ankle centres
   *   (`AutoMovieHumanLegBones.of`, reflected for the right).
   * @param law Each public site's law by SITES, with optional named
   *   intermediate rows of that same retained source profile.
   * @param gap Widest spacing between layers, mm.
   * @returns The part, its loft and the diagnostics.
   */
  export function create(
    name: string,
    bones: Pick<IAutoMovieHumanLegBones.IBones, "hip" | "knee" | "ankle">,
    law: IAutoMovieHumanLegWalk.ILaw,
    gap: number,
    parent?: IAutoMovieHumanLegProximal.IParent,
  ): IAutoMovieHumanSourceRealization {
    return humanLegWalkCreate(name, bones, law, gap, parent);
  }

  /**
   * Declare the base leg and its authoritative bone-to-station mapping. define
   * owns an optional actual-parent proximal replacement. The foot borrows the
   * unchanged distal authority shared with that final definition;
   * complete-parent and production-loft requests still require the actual
   * parent. All coordinates and station lengths use calibration millimetres.
   */
  export function source(
    name: string,
    bones: Pick<IAutoMovieHumanLegBones.IBones, "hip" | "knee" | "ankle">,
    law: IAutoMovieHumanLegWalk.ILaw,
    gap: number,
  ): IAutoMovieResult<IAutoMovieHumanWalkPart.ISource, IAutoMovieGeometryError, null> {
    return humanLegWalkSource(name, bones, law, gap);
  }
}
