import type {
  IAutoMovieHumanHeadLayout,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadEyePartsOf } from "../internal/head/head-eye-parts/humanHeadEyePartsOf";

/**
 * Original globe and fissure views for the eye module's curve inspection. These
 * are independent parts, not an addition of volume to the head's skin tree.
 *
 * The outer sclera's lateral/vertical diameters and the emmetropic
 * cornea-to-sclera AP length are Bekerman 2014 Table 1. An ellipsoid through
 * those three diameters is a modelling approximation; a separate corneal cap
 * must not add its depth to the already cornea-inclusive AP length. AP
 * placement still uses the retained margin-seat convention, whose 13.5 mm
 * nasion recess and 6.26 mm forward offset are not established by that diameter
 * study. Vertical/lateral placement uses the same own-side pupil datum as the
 * fissure, rather than adding a separate globe rise.
 *
 * @evidence contracts/common.md#principled-implementation Uses three external globe dimensions and the published upper-lid cubic, with independent public canthus/separation constraints. The same affine map places the photographic pupil; ellipsoid, lower-margin and AP-placement conventions remain explicit.
 * @evidence contracts/common.md#clear-and-simple-design Publishes four independent view parts for source-curve inspection; it neither constructs lids nor joins globes into skin.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Uses no f1 fit, retina/keratometric substitution, fabricated lid thickness or realized-opening claim; emmetropia and lower/MRD transfer are declared conventions.
 * @evidence contracts/common.md#meaningful-documentation Gives external measurement sites, cornea-inclusive AP, exact cubic parameter/jet meaning, template pupil and the independent-study boundary.
 * @evidence contracts/performance.md#efficient-algorithms One bounded pupil inversion, two thirteen-site globes and two bounded fissure-site lists supply original views; the engine owns interpolation and lofting.
 * @evidence contracts/performance.md#reuse-equivalent-work Both margins and their source axis use linear combinations of the identical primary controls; the own-side pupil also places its globe.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns call-owned source records and retains fixed immutable diameter data, without a global person, source image or prepared callback.
 */
export namespace AutoMovieHumanHeadEyeParts {
  /**
   * Draw both external globes and fissures in their shared pupil frames,
   * calibration mm.
   *
   * @evidence contracts/common.md#principled-implementation Fixes en-ex as a 3D chord and en-en between shared-height nasal endpoints, maps the source photo's pupil by the same affine function as the upper cubic, and closes supplied pupil-aligned margin separation with the stated MRD split. Each outside globe uses its three external dimensions in that own-side pupil frame.
   * @evidence contracts/common.md#clear-and-simple-design Publishes two globe and two fissure views only. Common cubic controls define each fissure's parallel origin and signed guides; realization and lid/tree connection remain separate.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Imports published controls directly; there is no private FISSURE completion, reference fit, fake lid thickness or substitution of globe diameters for supplied fissure dimensions.
   * @evidence contracts/common.md#meaningful-documentation States endpoint mapping, exact normalized cubic jets, template pupil, lower-curve convention, outside diameters, AP allowance and unconnected-study scope.
   * @evidence contracts/performance.md#efficient-algorithms One bounded sixty-step source-pupil inversion and two thirteen-site globes precede at most thirty-four fissure evaluation sites per side. Three value/first/second-jet knots declare each cubic without a sampled refit.
   * @evidence contracts/performance.md#reuse-equivalent-work Linear combinations of the same four controls supply upper/lower guides and origin; the resulting own-side pupil places its globe. No cross-input cache changes identity or invalidation.
   * @evidence contracts/performance.md#bound-retention-and-release-resources All source arrays and frame functions belong to the returned four parts; no person, source image or asynchronous handle is retained globally.
   */
  export function of(plan: IAutoMovieHumanHeadLayout): IAutoMovieViewPart[] {
    return humanHeadEyePartsOf(plan);
  }
}
