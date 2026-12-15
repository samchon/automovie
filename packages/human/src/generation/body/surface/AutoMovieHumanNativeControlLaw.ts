import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicSection,
  IAutoMovieViewAxis,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanNativeControlLawOutline } from "../../../internal/calibration/native-control-law/humanNativeControlLawOutline";
import { humanNativeControlLawRoot } from "../../../internal/calibration/native-control-law/humanNativeControlLawRoot";
import { humanNativeControlLawSection } from "../../../internal/calibration/native-control-law/humanNativeControlLawSection";
import { humanNativeControlLawSkinPath } from "../../../internal/calibration/native-control-law/humanNativeControlLawSkinPath";

/** Native control operations in physical millimetres, before any loft. */
export namespace AutoMovieHumanNativeControlLaw {
  /**
   * Distinct exact contracts: one whole polynomial interval or one complete boundary jet.
   */
  export type IProtection = IIntervalProtection | IJunctionProtection;

  /** Preserve one whole polynomial interval. */
  export interface IIntervalProtection {
    /** Discriminates a whole interval. */
    type: "interval";

    /** The interval's first and last stations, mm. */
    domain: readonly [number, number];
  }

  /** Preserve one complete boundary jet. */
  export interface IJunctionProtection {
    /** Discriminates a junction. */
    type: "junction";

    /** The junction's station, mm. */
    station: number;
  }

  /**
   * Transform a complete planar original by positive directional scale and centre translation.
   */
  export function section(
    original: IAutoMovieHumanConicSection.IChain,
    centre: AutoMovieVector2Tuple,
    delta: AutoMovieVector2Tuple,
    scale: AutoMovieVector2Tuple,
  ): IAutoMovieHumanConicSection.IChain {
    return humanNativeControlLawSection(original, centre, delta, scale);
  }

  /**
   * Generate a skin-owned proximal path and its C2 handoff to the independent bone path.
   */
  export function root(
    skin: IAutoMovieViewAxis.IAxis,
    bone: IAutoMovieViewAxis.IAxis,
    rail: number,
    release: number,
  ): IAutoMovieViewAxis.IAxis {
    return humanNativeControlLawRoot(skin, bone, rail, release);
  }

  /**
   * A skin-owned attachment's entire path follows its resolved skin datum.
   */
  export function skinPath(
    skin: IAutoMovieViewAxis.IAxis,
  ): IAutoMovieViewAxis.IAxis {
    return humanNativeControlLawSkinPath(skin);
  }

  /**
   * Preserve an original scalar interval through native shared-jet quintic interpolation, or bind a junction.
   *
   * A junction is a binding, never an overwrite: the original's value and station 2-jet at its station must equal the changed source's
   * within {@link JUNCTION_AGREEMENT} of the outline's extent, or it is refused with both readings. An admitted junction then holds the
   * original's reading at its knot, which that tolerance keeps from bending the wall. A junction written over a disagreeing changed
   * source spans only the gap to the nearest changed knot, so a step of δ there makes a second derivative of about 5.8 δ / gap²:
   * 0.9 mm across f1's 1 mm source stations made a -3.5 /mm ridge at the bust site. An interval's two ends are not checked this way.
   */
  export function outline(
    original: IAutoMovieViewPart.IOutline,
    changed: IAutoMovieViewPart.IOutline,
    request: IProtection,
    originalEnds: IAutoMovieViewOutline.IEnds | undefined = undefined,
    changedEnds?: IAutoMovieViewOutline.IEnds,
  ): IAutoMovieViewPart.IOutline {
    return humanNativeControlLawOutline(
      original,
      changed,
      request,
      originalEnds,
      changedEnds,
    );
  }
}
