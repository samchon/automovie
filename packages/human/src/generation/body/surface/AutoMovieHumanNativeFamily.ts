import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftRelief,
  IAutoMovieViewAxis,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanNativeFamilyCreate } from "../../../internal/conic/native-family/humanNativeFamilyCreate";
import type { IHumanNativeSourceSpec } from "../../../internal/conic/native-source-authority/IHumanNativeSourceSpec";
import type { AutoMovieHumanNativeControlLaw } from "./AutoMovieHumanNativeControlLaw";
import type { AutoMovieHumanNativeScaleProfile } from "./AutoMovieHumanNativeScaleProfile";

/** A full native source generated from qualified F1 controls, independently of any loft. */
export namespace AutoMovieHumanNativeFamily {
  /**
   * One invocation's original controls, axis, material addresses and directional tissue law.
   */
  export interface ISpec {
    /** Accepted normalized family controls, before the new skeleton placement. */
    original: IAutoMovieHumanConicLoft.IFamily;
    /** The same family's skeleton-placed local inputs, before native skin-root generation. */
    bone: IAutoMovieHumanConicLoft.IFamily;
    /** Actual original native controls for this invocation, with both reflected clocks. */
    originals: ReadonlyMap<string, IAutoMovieViewPart>;
    /** Explicit complete source/cap binding; absence retains the existing family producer. */
    authority?: IHumanNativeSourceSpec;
    /** New original path and complete section planes. */
    axis: IAutoMovieViewAxis.IAxis;
    /**
     * Positive directional chart scales in original material station, +u/-u and +v/-v. A scale from AutoMovieHumanNativeScaleProfile
     * carries its station 2-jet and is applied to the source function, a(s)·f(s); a plain function scales the family's knot controls only.
     */
    scale: (station: number) => AutoMovieVector2Tuple;
    /** Digit stations in mm and directional ratios to retain after the web is fitted. */
    digitSections?: readonly (readonly [number, AutoMovieVector2Tuple])[];
    /**
     * The line the scale holds still, in each section's chart: every coordinate becomes c(s) + a(s)·(f(s) - c(s)). Absent, the scale
     * acts about the path point. The consumer chooses the line; it needs a jet-carrying scale and stands on the path at a closing
     * pole whose ratio is not 1.
     */
    centre?: AutoMovieHumanNativeScaleProfile.ICentre;
    /** Address/knot map in physical mm, not asserted a C2 surface pullback. */
    station: (station: number) => number;
    /** Once-resolved complete native feature definitions, shared with the root target. */
    features: IAutoMovieLoftRelief[];
    /** Complete native root/head targets under their distinct exact source contracts; null declares none. */
    protection: readonly ISpecProtectionItem[];
  }

  /**
   * Generate complete planar controls, independent fixed-direction features and native source functions together.
   */
  export function create(spec: ISpec): IAutoMovieHumanConicLoft.IFamily {
    return humanNativeFamilyCreate(spec);
  }

  /** One element of `protection` of `ISpec`. */
  export interface ISpecProtectionItem {
    /** The native target parts, by name. */
    sources: ReadonlyMap<string, IAutoMovieViewPart>;

    /** The interval or junction the family must reproduce exactly. */
    requirement: AutoMovieHumanNativeControlLaw.IProtection;
  }
}
