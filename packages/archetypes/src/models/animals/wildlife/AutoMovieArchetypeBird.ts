import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { BIRD_BANDS } from "../../../internal/bird-geometry/BIRD_BANDS";
import { BIRD_UNITS } from "../../../internal/bird-geometry/BIRD_UNITS";
import { createBird } from "../../../internal/bird-geometry/createBird";

/** Constructs a pigeon for the bird flight and walk laws. */
export namespace AutoMovieArchetypeBird {
  /**
   * A rock pigeon (Columba livia) standing, wings spread level. The floor is
   * at `Y = 0` midway between the feet, the bill faces `+Z` and the wings
   * spread along `X`.
   *
   * The wings and the legs are articulated, so the bird is an entity as it
   * stands: `AutoMovieCoreEntity.fromModel(bird)` gives its joints and soles,
   * and `AutoMovieMotionBird.flight` binds
   * `wings.shoulders` to `leftShoulder` and `rightShoulder` and
   * `wings.folds` to `leftWrist` and `rightWrist`. The bones' lengths are
   * the mean adult male rock pigeon's of Johnston (1990, Wilson Bulletin
   * 102:213-225), scaled by the drawn length against the band's middle; the
   * wing's mean chord is the span over the pigeon's aspect ratio 6.5
   * (Pennycuick 1990, DOI 10.1242/jeb.150.1.171).
   *
   * @param params The model id and any fixed dimensions.
   * @param seed A number that draws the remaining dimensions. With no seed,
   *   dimensions take the middle of their bands.
   * @returns A standing, articulated pigeon or all invalid authored dimensions.
   */
  export function create(
    params: AutoMovieArchetypeBird.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeBird.Affordance,
    AutoMovieArchetypeBird.Dimension
  > {
    return createBird(params ?? {}, seed);
  }

  /**
   * The affordance ids, each an articulation whose parts it carries:
   *
   * - `leftShoulder`, `rightShoulder`: each wing's root on the trunk, a hinge
   *   about the body's long axis (`+Z` for the left, `-Z` for the right), so a
   *   positive travel raises that wing. It travels 90 degrees each way, the
   *   wing from straight down to straight up, the widest a drawn stroke
   *   reaches; it carries the arm wing.
   * - `leftWrist`, `rightWrist`: each wing's wrist, a hinge riding its
   *   shoulder about the wing's vertical (`+Y` for the left, `-Y` for the
   *   right), so a positive travel sweeps that hand back. It travels up to 90
   *   degrees, the hand laid back along the body, a bounding bird's tuck; it
   *   carries the hand wing, which lies one wing thickness under the arm wing,
   *   so a swept hand slides under the arm as primaries tuck beneath the
   *   secondaries.
   * - `leftKnee`, `rightKnee`, `leftHock`, `rightHock`, `leftFoot` and
   *   `rightFoot`: the legs' free ball joints. Each foot is also an effector of
   *   the bird's entity, with its sole on the floor, which
   *   `AutoMovieMotionBird.walk` places on a course.
   */
  export type Affordance =
    | "leftShoulder"
    | "rightShoulder"
    | "leftWrist"
    | "rightWrist"
    | Leg;

  /** The knee, hock and base of the toes of each leg. */
  export type Leg = `${"left" | "right"}${"Knee" | "Hock" | "Foot"}`;

  /**
   * Bill tip to tail tip (`length`) and wingtip to wingtip spread level
   * (`span`), metres, and `mass`, kilograms.
   */
  export type Dimension = "length" | "span" | "mass";

  /** The model id and any fixed dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The scene model id, which defaults to bird. */
    id?: string;
  }

  /** Units of the dimensions. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = BIRD_UNITS;

  /** The rock pigeon's bands, each with its source. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieModelBand>> =
    BIRD_BANDS;
}
