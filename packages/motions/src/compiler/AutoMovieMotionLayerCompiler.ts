import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBreath,
  IAutoMovieMotionHumanLayerAffect,
  IAutoMovieMotionHumanLayerBreath,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitAffectLayer } from "../internal/motion-compiler/film/affect/admitAffectLayer";
import { admitBreathLayer } from "../internal/motion-compiler/film/layers/admitBreathLayer";

/** Admit the secondary layers a performer wears over everything it does. */
export namespace AutoMovieMotionLayerCompiler {
  /**
   * Admit a breathing layer.
   *
   * @param options The breathing's declared options.
   * @returns The layer, or the refusal of an option on its axis.
   */
  export function breath(
    options: IAutoMovieMotionHumanBreath.IOptions,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanLayerBreath,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanLayerBreath | null
  > {
    return admitBreathLayer(options);
  }

  /**
   * Admit an affect layer.
   *
   * @param layer The displays and their pulses.
   * @returns The layer of the admitted displays, or none when every display is
   *   refused.
   */
  export function affect(
    layer: IAutoMovieMotionHumanLayerAffect,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanLayerAffect,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanLayerAffect | null
  > {
    return admitAffectLayer(layer);
  }
}
