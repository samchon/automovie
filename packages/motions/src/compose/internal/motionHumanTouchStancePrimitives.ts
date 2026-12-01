import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanRise,
  IAutoMovieMotionHumanTouchStance,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { lowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import type { IHumanTouchStancePrimitivesScope } from "./IHumanTouchStancePrimitivesScope";

/*
 * The primitives of a solved touch stance
 * (`IAutoMovieMotionHumanTouchStance.IStance.primitives`): the girdle, the
 * heels, the turn and the lean written over the stroke's envelope, with an
 * optional correction, read from the stance's solved angles, lean and posture
 * moves.
 * Parameter scope: What the stance solved.
 * Returns: The stance's primitives on a clock.
 */
export function motionHumanTouchStancePrimitives(
  scope: IHumanTouchStancePrimitivesScope,
): IAutoMovieMotionHumanTouchStance.IStance["primitives"] {
  const {
    props,
    body,
    feet,
    girdle,
    raise,
    turn,
    leaning,
    lean,
    arrival,
    moved,
    twisted,
    planted,
  }: IHumanTouchStancePrimitivesScope = scope;
  return (
    clock: IAutoMovieMotionClock,
    correction?: IAutoMovieMotionHumanTouchStance.ICorrection,
  ): IAutoMovieMotionHumanPrimitive[] => {
    if (
      props.girdles === undefined &&
      girdle === 0 &&
      raise === 0 &&
      turn === 0 &&
      props.fixed !== true &&
      correction === undefined
    )
      return leaning ? [lean.primitive(clock)] : [];
    if (
      props.girdles === undefined &&
      girdle === 0 &&
      raise === 0 &&
      turn === 0 &&
      !leaning
    )
      return correction === undefined
        ? []
        : [
            {
              channels: [correction.channel],
              from: 0,
              to: clock.duration,
              write: correction.write,
            },
          ];
    function share(seconds: number): number {
      return clock.envelope(["start", "ready"], ["relax", "end"], seconds);
    }
    const channels: AutoMovieMotionHumanChannel[] =
      raise > 0
        ? ["root", "trunk", "leftLeg", "rightLeg"]
        : leaning
          ? ["root", "trunk"]
          : ["trunk"];
    if (correction !== undefined && !channels.includes(correction.channel))
      channels.push(correction.channel);
    return [
      {
        channels,
        from: 0,
        to: clock.duration,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          seconds: number,
          _before?: IAutoMovieMotionHumanPrimitive.Reader,
          resolution?: IAutoMoviePoseResolution.ISource,
          projection?: Parameters<IAutoMovieMotionHumanPrimitive["write"]>[4],
        ): IAutoMovieMotionHumanPosture => {
          const k: number = share(seconds);
          const degrees: number = raise * (props.heels?.(clock, seconds) ?? k);
          const ankles: IAutoMovieMotionHumanRise.Stance | undefined =
            degrees === 0 ? undefined : (props.placements?.(posture) ?? feet);
          const up: IAutoMovieMotionHumanPosture = twisted(
            moved(posture, girdle * k, degrees, ankles, k),
            turn * k,
          );

          // The lean is read at the full rise, so its angle does not
          // change with the share of the rise shown.
          const leaned: IAutoMovieMotionHumanPosture = leaning
            ? lean.tip(
                up,
                k *
                  (props.fixed === true
                    ? arrival
                    : lean.pitch(
                        twisted(moved(posture, girdle, raise, ankles), turn),
                        clock.progress("strokeStart", "strokeEnd", seconds),
                        resolution,
                      )),
              )
            : up;
          const settled: IAutoMovieMotionHumanPosture =
            ankles !== undefined
              ? planted(leaned, ankles, degrees, resolution)
              : leaning
                ? {
                    ...leaned,
                    root: lowerHumanPosture(body, leaned, undefined, resolution)
                      .root,
                  }
                : leaned;
          return correction === undefined
            ? settled
            : correction.write(
                settled,
                seconds,
                _before,
                resolution,
                projection,
              );
        },
      },
    ];
  };
}

/*
 * What the primitives of a solved touch stance read.
 */
