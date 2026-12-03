import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanRise,
  IAutoMovieMotionHumanTouchStance,
} from "@automovie/interface";

import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import type { IHumanTouchStanceMoves } from "./IHumanTouchStanceMoves";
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
export function prepareMotionHumanTouchStancePrimitives(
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
  const standing: ReturnType<IHumanTouchStanceMoves["moved"]> = moved(feet);
  const plantedFeet: ReturnType<IHumanTouchStanceMoves["planted"]> | undefined =
    feet === undefined ? undefined : planted(feet);
  const lower: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture = prepareLowerHumanPosture(body)();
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
              start: 0,
              end: clock.end,
              write: correction.write,
            },
          ];
    const channels: AutoMovieMotionHumanChannel[] =
      raise > 0
        ? ["root", "trunk", "leftLeg", "rightLeg"]
        : leaning
          ? ["root", "trunk"]
          : ["trunk"];
    // The stance writes the trunk always, the root once it leans or rises and
    // the legs once it rises; a correction on another channel adds its own.
    const corrected: AutoMovieMotionHumanChannel | undefined =
      correction?.channel;
    const written: boolean =
      corrected === "trunk" ||
      (corrected === "root" && (raise > 0 || leaning)) ||
      ((corrected === "leftLeg" || corrected === "rightLeg") && raise > 0);
    if (corrected !== undefined && !written) channels.push(corrected);
    const envelope: (t: number) => number = clock.envelope(
      ["start", "ready"],
      ["relax", "end"],
    );
    const stroke: (t: number) => number = clock.ratio(
      "strokeStart",
      "strokeEnd",
    );
    const heels = props.prepareHeels?.(clock);
    return [
      {
        channels,
        start: 0,
        end: clock.end,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
          _before?: IAutoMovieMotionHumanPrimitive.Reader,
          projection?: IAutoMovieMotionHumanPosture.Projection,
        ): IAutoMovieMotionHumanPosture => {
          const weight: number = envelope(t);
          const degrees: number = raise * (heels?.(t) ?? weight);
          const placed: IAutoMovieMotionHumanRise.Stance | undefined =
            degrees === 0 ? undefined : props.placements?.(posture);
          const rise: ReturnType<IHumanTouchStanceMoves["moved"]> =
            placed === undefined ? standing : moved(placed);
          const up: IAutoMovieMotionHumanPosture = twisted(
            rise(posture, girdle * weight, degrees, weight),
            turn * weight,
          );

          // The lean is read at the full rise, so its angle does not
          // change with the part of the rise shown.
          const leaned: IAutoMovieMotionHumanPosture = leaning
            ? lean.tip(
                up,
                weight *
                  (props.fixed === true
                    ? arrival
                    : lean.pitch(
                        twisted(rise(posture, girdle, raise), turn),
                        stroke(t),
                      )),
              )
            : up;
          const settle:
            | ReturnType<IHumanTouchStanceMoves["planted"]>
            | undefined =
            degrees === 0
              ? undefined
              : placed === undefined
                ? plantedFeet
                : planted(placed);
          const settled: IAutoMovieMotionHumanPosture =
            settle !== undefined
              ? settle(leaned, degrees)
              : leaning
                ? { ...leaned, root: lower(leaned).root }
                : leaned;
          return correction === undefined
            ? settled
            : correction.write(settled, t, _before, projection);
        },
      },
    ];
  };
}

/*
 * What the primitives of a solved touch stance read.
 */
