import type { AutoMovieVector3Tuple } from "@automovie/interface";
import type { AutoMovieHumanFeatureTemplate } from "./AutoMovieHumanFeatureTemplate";
import { HUMAN_FEATURE_LAWS_ABSENT } from "../internal/body-surface/feature-laws/HUMAN_FEATURE_LAWS_ABSENT";
import { HUMAN_FEATURE_LAWS_LAWS } from "../internal/body-surface/feature-laws/HUMAN_FEATURE_LAWS_LAWS";
import { HUMAN_FEATURE_LAWS_WALL } from "../internal/body-surface/feature-laws/HUMAN_FEATURE_LAWS_WALL";
import { humanFeatureLawsTemplate } from "../internal/body-surface/feature-laws/humanFeatureLawsTemplate";


/**
 * The body's surface features below the head as laws: which landmarks place each, what length sizes it, and its sizes as shares of that
 * length, so one constructor makes every feature's template for any person.
 *
 * Every feature of the catalogue stands in exactly one of three lists:
 *
 * - `LAWS`: a template. Its landmarks give its place (a centre, or the two ends it runs between), a named length of the person gives
 *   its size, and three shares of that length give its half extents and its height.
 * - `WALL`: a form the wall itself carries (a furrow, a corner, a section's extreme, a mound wider than any rim), so no template.
 * - `ABSENT`: a feature the prior's person does not show and no published size states a height for; it has no template until a source
 *   or a person's reading gives one.
 *
 * Basis of the shares. Published sizes for these features are bone and tendon dimensions (a patella's width, a clavicle's length, a
 * tendon's thickness); how far a feature stands out of the skin round it was found published for none of them. So every share here is
 * a prior read on one person, f1, by `test/src/reference-conics/FamilyConicBodyFeatures.ts` (reading `features-2`): the feature's
 * height is its residual over the surrounding skin continued across its window, its half extent is its half width at half height over
 * 0.4542 (the radius at which the template's bump is at half height), each divided by the length named in `scale` on f1 and rounded
 * to two figures. A line's height is its greatest station's. They are shares so that no law holds f1's millimetres; each is replaced
 * when a source states the size it stands for.
 *
 * The three lengths: `stature`; `knee`, the skin breadth over the femoral epicondyles; `ankle`, the skin breadth through the ankle's
 * centre along the knee's flexion axis.
 */
export namespace AutoMovieHumanFeatureLaws {
  /** The length a law's shares are of. */
  export type Scale = "stature" | "knee" | "ankle";

  /** One feature's law. */
  export interface ILaw {
    /** The feature's name. */
    name: string;

    /** What makes it, which decides what moves its height (`AutoMovieHumanFeatureTemplate.Class`). */
    class: AutoMovieHumanFeatureTemplate.Class;

    /** The segment whose frame it is placed in. */
    segment: string;

    /** The landmarks that place it: one, its centre, or two, the ends it runs between. */
    landmarks: readonly [string] | readonly [string, string];

    /** The length its shares are of. */
    scale: Scale;

    /** Its half extent along its long direction as a share of the scale; absent for a feature between two landmarks, whose length is theirs. */
    along?: number;

    /** Its half extent across as a share of the scale. */
    across: number;

    /** Its height at the centre as a share of the scale: positive a mound, negative a hollow. */
    height: number;
  }

  /** A catalogue feature that has no template, and why. */
  export interface INone {
    /** The feature's name. */
    name: string;

    /** Why it has none. */
    why: string;
  }

  /** What a law is given to make its template: points and directions in its segment's frame. */
  export interface IDatums {
    /** Its centre's landmark, or the landmark it starts at, mm. */
    from: AutoMovieVector3Tuple;

    /** The landmark it ends at, for a law of two landmarks. */
    to?: AutoMovieVector3Tuple;

    /** The direction out of the skin there; it need not be unit. */
    outward: AutoMovieVector3Tuple;

    /** The segment's long direction, for a law of one landmark; it need not be unit nor square to `outward`. */
    along?: AutoMovieVector3Tuple;
  }

  /** The features that are templates. Every share is f1's reading as the namespace states; the comment gives the millimetres it was read at. */
  export const LAWS = HUMAN_FEATURE_LAWS_LAWS;

  /** The catalogue's forms the wall carries. */
  export const WALL = HUMAN_FEATURE_LAWS_WALL;

  /** The catalogue's features f1 does not show over its reading's floor and no opened source states a height for. */
  export const ABSENT = HUMAN_FEATURE_LAWS_ABSENT;

  /**
   * A law's template for a person.
   *
   * @param law The feature's law.
   * @param datums Its landmarks and directions in its segment's frame.
   * @param scale The person's length the law names, mm.
   *
   * @evidence contracts/development/implementation.md#principled-implementation A feature of one landmark is centred on it, long along the segment's direction made square to the outward direction and short along `outward x along`, so its height stands along the outward direction; a feature of two landmarks is `AutoMovieHumanFeatureTemplate.between` of them. Every size is the law's share times the person's length. Premise: `outward` is not along the long direction.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One branch on the number of landmarks.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No feature is named in the constructor; a nonpositive length, a missing end, a missing long direction and a missing share are refused.
   * @evidence contracts/development/common.md#meaningful-documentation States the frame, the units and where each number of the result comes from.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The span's construction is the template record's own `between`.
   * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
   */
  export function template(law: ILaw, datums: IDatums, scale: number): AutoMovieHumanFeatureTemplate.ITemplate {
    return humanFeatureLawsTemplate(law, datums, scale);
  }
}
