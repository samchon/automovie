import type {
  IAutoMovieGarmentSection,
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMoviePhysicalProfile,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { garmentProfileWearer } from "../../../internal/garment-wearer/garmentProfileWearer";
import { garmentWearer } from "../../../internal/garment-wearer/garmentWearer";
import { garmentWearerSection } from "../../../internal/garment-wearer/garmentWearerSection";

/** Bind a cut to a prepared individual without changing appearance. */
export namespace AutoMovieHumanGarmentWearer {
  export type Result<T> = IAutoMovieResult<T, IAutoMovieGeometryError, null>;

  /** Use closed collider shells for a body with a physical profile. */
  export function profile(
    profile: IAutoMoviePhysicalProfile,
  ): Result<IAutoMovieGarmentWearer> {
    return garmentProfileWearer(profile);
  }

  /** A person's own measures and the place they hang from. */
  export interface IMeasurement {
    /** Centre of the waist in the frame of the skin, metres. */
    readonly waist: IAutoMovieVector3;
    readonly measures: IMeasures;
  }

  /**
   * Measures of the finished skin in metres, named and taken as FreeSewing
   * explains: https://freesewing.eu/docs/measurements. Girths are taut
   * horizontal tapes and a distance from one level to another is vertical.
   */
  export interface IMeasures {
    /** Girth at the narrowest level between the seat and the armpits. */
    readonly waist: number;

    /** The part of `waist` across the back, from side to side. The sides lie on the upright plane through the waist's centre. */
    readonly waistBack: number;

    /** Top hip girth, midway between the waist and the seat (ISO 8559-1 5.3.12). */
    readonly hips: number;

    /** Girth where the buttocks stand out furthest. */
    readonly seat: number;

    /** The part of `seat` across the back, between the same sides. */
    readonly seatBack: number;

    /** Fullest girth of the thigh below the crotch, the mean of both legs. */
    readonly upperLeg: number;

    /** Girth where the chest stands out furthest. */
    readonly chest: number;

    /** Girth of the neck across its own axis, at its middle. */
    readonly neck: number;

    /** Over the back from one shoulder tip to the other. */
    readonly shoulderToShoulder: number;

    /** Degrees a shoulder falls from the neck, the mean of both sides. */
    readonly shoulderSlope: number;

    /** High point of the shoulder down to the chest. */
    readonly hpsToBust: number;

    /** High point of the shoulder down to the waist. */
    readonly hpsToWaistBack: number;

    /** Waist up to the armpit. */
    readonly waistToArmpit: number;

    /** Waist down to the hips. */
    readonly waistToHips: number;

    /** Waist down to the seat. */
    readonly waistToSeat: number;

    /** Outline of the side from the waist to the seat seen from the front, the mean of both sides. */
    readonly waistToSeatSide: number;

    /** Waist down to the level of the thigh girth. */
    readonly waistToUpperLeg: number;

    /** Along the skin from the front waist between the legs to the back one. */
    readonly crossSeam: number;

    /** The front part of `crossSeam`, down to the middle between the legs. */
    readonly crossSeamFront: number;
  }

  export interface IBinding {
    readonly neutral: IAutoMovieGarmentWearer;
    /** Query neutral sizing without instantiating a pose or fitting a garment. */
    readonly section: (
      center: IAutoMovieVector3,
    ) => Result<IAutoMovieGarmentSection>;
    /**
     * Take the measures a cut needs from the whole neutral skin. The arms must
     * hang clear of the trunk and the legs stand apart.
     */
    readonly measure: () => Result<IMeasurement>;
    /** Snapshot a matching posed surface. Prior snapshots survive instance edits. */
    readonly pose: (
      instance: IAutoMovieHumanSkinInstance,
      revision: number,
    ) => Result<IAutoMovieGarmentWearer>;
  }

  /** Retains this immutable generation. Pose revisions are local to each instance. */
  export function prepare(skin: IAutoMovieHumanPreparedSkin): Result<IBinding> {
    return garmentWearer(skin);
  }

  /** Cut one selected, closed torso loop transverse to the given segment. */
  export function section(
    wearer: IAutoMovieGarmentWearer,
    center: IAutoMovieVector3,
    segment: "pelvis" | "thorax" = "pelvis",
  ): Result<IAutoMovieGarmentSection> {
    return garmentWearerSection(wearer, segment)(center);
  }
}
