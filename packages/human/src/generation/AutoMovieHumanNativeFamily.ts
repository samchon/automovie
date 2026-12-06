import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftRelief,
  IAutoMovieViewAxis,
  IAutoMovieViewPart,
} from "@automovie/interface";
import type { AutoMovieHumanNativeControlLaw } from "./AutoMovieHumanNativeControlLaw";
import type { AutoMovieHumanNativeScaleProfile } from "./AutoMovieHumanNativeScaleProfile";
import type { IHumanNativeSourceSpec } from "../internal/conic/native-source-authority/IHumanNativeSourceSpec";
import { humanNativeFamilyCreate } from "../internal/conic/native-family/humanNativeFamilyCreate";


/** A full native source generated from qualified F1 controls, independently of any loft. */
export namespace AutoMovieHumanNativeFamily {
  /**
   * One invocation's original controls, axis, material addresses and directional tissue law.
   *
   * @evidence contracts/development/design.md#principled-representation Original and bone-placed families are distinct; physical mm address maps, positive local scales and actual native source ownership are explicit.
   * @evidence contracts/development/design.md#minimal-and-owned-surface All members are consumed by family, source or reflected-source construction; no observations or optional future solver are stored.
   * @evidence contracts/development/design.md#prohibited-design-shortcuts Original source definitions are borrowed immutable; no mesh, recovered reference or fabricated differential enters generation.
   * @evidence contracts/development/common.md#meaningful-documentation Each member states its role and lifetime in the resolved invocation.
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
   *
   * @evidence contracts/development/implementation.md#principled-implementation Affine invariance carries all planar conic controls; unchanged shares/layout retain their role. Actual derived native outlines own the new interpolants, with original protected scalar2 reproduced by shared-jet quintics and native parameter conversion. A jet-carrying station-varying scale is applied to the source function by the product rule (NativeSourceLaw), so a site junction binds a value the source already holds: to the stored original when the request keeps the generated caps, and to the original controls under the requested caps when it changes them (production drops each limb's distal cap). A plain varying scale keeps the knot-sampled controls, and a junction it disagrees with is refused by the control law under the family's and outline's names.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One family owns its axis, source and reflection callbacks; every existing ConicLoft consumer reaches those same definitions before lofting.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Uses no completed child loft to generate a parent boundary and does not replace source leaves after construction. Feature amplitude/window is evaluated once at its site with a fixed invocation axis/turn; it is not ambient-field transport.
   * @evidence contracts/development/common.md#meaningful-documentation Names original/native ownership, material-map limits, fixed feature direction and protected actual scalar derivatives.
   * @evidence contracts/development/implementation.md#efficient-algorithms Linear control and net passes precede the existing part generation; each protected scalar needs its bounded union/native preparation. No whole skin is built.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Actual accepted source controls/clocks are shared by every native consumer in the invocation; identical directional controls keep their exact scalar owners.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The returned family retains one spec and its borrowed immutable original bank for reader lifetime, with no global cache or process.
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
