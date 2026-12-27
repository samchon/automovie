import type { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type {
  IAutoMovieModel,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
  IAutoMovieSkinRig,
  IAutoMovieSkinTrack,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDrawnRig } from "../internal/skin-keys/IDrawnRig";
import { chooseSkinKeys } from "../internal/skin-keys/chooseSkinKeys";
import { cutSkinMotion } from "../internal/skin-keys/cutSkinMotion";
import { prepareDrawnRig } from "../internal/skin-keys/prepareDrawnRig";

/** Solve the skin of a moving body before it is drawn. */
export namespace AutoMovieKinematicsSkinKeys {
  /** What is asked. */
  export interface IProps {
    /** The motion. */
    readonly motion: IAutoMovieStagedMotion;

    /** Number of the body in it. */
    readonly body: number;

    /** The model that draws the body, with its rig. */
    readonly model: Pick<IAutoMovieModel, "rig" | "parts" | "outputs">;

    /**
     * What `AutoMovieGeometrySkinKeys.prepareModel` gave for this very model, held by a caller that
     * asks several intervals. Omitted, the model is prepared for this call.
     */
    readonly prepared?: AutoMovieGeometrySkinKeys.IModel;

    /** The seconds that are solved, on the clock of the motion. */
    readonly interval: IAutoMovieMotionInterval;
  }

  /** The rig of a model that follows a staged one. */
  export type IDrawn = IDrawnRig;

  /**
   * Solve the contacts, the correctives and the strain of all skins of a body as keys over an
   * interval.
   *
   * The poses are read once for each picture. At every second that is solved, the blend of two keys
   * stays within three rows of a picture that the body fills, and within a fiftieth of the lever of
   * a small fold. What begins and ends between two of these seconds is not seen. A skin that nothing
   * of this changes has no track, and neither has a body that does not exist in the interval.
   *
   * The first and the last second of the interval always have a key, solved from that second
   * alone. So a longer time can be asked in short intervals that share their ends, in any order
   * and by several callers, and both sides of an end that is no jump have one surface.
   *
   * A skin that cannot follow, because its model has no rig or not all of its links, is told as
   * `missing` and has no track.
   */
  export function choose(
    props: IProps,
  ): IAutoMovieStagingResult<readonly IAutoMovieSkinTrack[], readonly IAutoMovieSkinTrack[]> {
    return chooseSkinKeys(props);
  }

  /**
   * Take of a motion only what `choose` reads of it: one body with its values over the interval,
   * as the body 0 of a motion of its own.
   *
   * It gives the same tracks as the whole motion. An edit elsewhere leaves it equal, so whoever
   * keeps it knows whether a skin must be solved again.
   *
   * @param props.body Number of a body that the motion has.
   */
  export function cut(
    { motion, body, interval }: Omit<IProps, "model" | "prepared">,
  ): IAutoMovieStagedMotion {
    return cutSkinMotion(motion, body, interval);
  }

  /**
   * Let the rig of a model follow the rig of its body, so that it can be posed by the values of
   * the motion.
   *
   * @param staged The rig of the body.
   * @param skin The rig of the model.
   */
  export function follow(
    staged: IAutoMovieResolvedRig,
    skin: IAutoMovieSkinRig,
  ): IDrawn {
    return prepareDrawnRig(staged, skin);
  }
}
