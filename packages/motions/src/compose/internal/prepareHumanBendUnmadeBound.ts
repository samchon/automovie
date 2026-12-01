import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSwivelArcs,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAngleRange,
  IAutoMovieAxisFrame,
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieSwivelArcs,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBendEnclosureAt } from "./humanBendEnclosureAt";
import { humanBendEnclosureExcess } from "./humanBendEnclosureExcess";
import { humanBendEnclosureMiddle } from "./humanBendEnclosureMiddle";
import { humanBendEnclosureOuter } from "./humanBendEnclosureOuter";
import type { IHumanBendEnclosureInterval } from "./IHumanBendEnclosureInterval";
import { HUMAN_BEND_STRAIN_RESERVE } from "./HUMAN_BEND_STRAIN_RESERVE";
import type { IHumanBendUnmadeBoundProps } from "./IHumanBendUnmadeBoundProps";

/*
 * Prepare the unmade-excess bound of one sweep.
 * Parameter props: The fixed hand terms.
 * Returns: Given a branch's upper-arm rotation by swivel and its hinge
 * rotation, the bound's reader over `[low, high]` degrees; null where no
 * term can have an excess.
 */
export function prepareHumanBendUnmadeBound(
  props: IHumanBendUnmadeBoundProps,
):
  | ((
      upper: (swivel: number) => IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
    ) => (low: number, high: number) => number)
  | null {
  const unit: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    props.axis,
  );
  const twistReserve: IReserve | null = reserved(props.range);
  const scaled: boolean =
    Math.abs(AutoMovieEngineVector3.length(props.axis) - 1) <= 1e-12;
  const wrist: IWrist | null = wristOf(props, unit);
  if ((twistReserve === null || !scaled) && wrist === null) return null;
  return (
    upper: (swivel: number) => IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
  ): ((low: number, high: number) => number) => {
    function turn(swivel: number): IAutoMovieQuaternion {
      return AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.multiply(props.parent, upper(swivel)),
              props.rest,
            ),
            lower,
          ),
        ),
        props.rotation,
      );
    }

    // The twist's vector, sinusoids of the half swivel.
    const halves: IAutoMovieQuaternion[] = [0, 180, 360].map(turn);
    const w: IAutoMovieSwivelArcs.ISinusoid = fit(
      halves.map((q: IAutoMovieQuaternion): number => q.w),
    );
    const s: IAutoMovieSwivelArcs.ISinusoid = fit(
      halves.map((q: IAutoMovieQuaternion): number => dot(q, unit)),
    );
    for (const swivel of [45, 225]) {
      const q: IAutoMovieQuaternion = turn(swivel);
      const fw: number = humanBendEnclosureAt(w, swivel / 2);
      const fs: number = humanBendEnclosureAt(s, swivel / 2);
      const gap: number = Math.min(
        Math.abs(fw - q.w) + Math.abs(fs - dot(q, unit)),
        Math.abs(fw + q.w) + Math.abs(fs + dot(q, unit)),
      );
      if (gap > PREMISE) return NONE;
    }

    // Where the forearm's axis turns to, sinusoids of the full swivel.
    let pointing: IPointing | null = null;
    if (wrist !== null) {
      const sampled: IAutoMovieVector3[] = [0, 90, 180].map(
        (swivel: number): IAutoMovieVector3 =>
          AutoMovieEngineQuaternion.rotateVector(turn(swivel), unit),
      );
      function along(
        axis: IAutoMovieVector3,
      ): IAutoMovieSwivelArcs.ISinusoid {
        return fit(
          sampled.map((d: IAutoMovieVector3): number =>
            AutoMovieEngineVector3.dot(d, axis),
          ),
        );
      }
      const read: IPointing = {
        flexion: along(wrist.flexion),
        abduction: along(wrist.abduction),
        cosine: along(unit),
      };
      let held: boolean = true;
      for (const swivel of [45, 225]) {
        const d: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          turn(swivel),
          unit,
        );
        const gap: number =
          Math.abs(
            humanBendEnclosureAt(read.flexion, swivel) -
              AutoMovieEngineVector3.dot(d, wrist.flexion),
          ) +
          Math.abs(
            humanBendEnclosureAt(read.abduction, swivel) -
              AutoMovieEngineVector3.dot(d, wrist.abduction),
          ) +
          Math.abs(
            humanBendEnclosureAt(read.cosine, swivel) -
              AutoMovieEngineVector3.dot(d, unit),
          );
        if (gap > PREMISE) held = false;
      }
      if (held) pointing = read;
    }

    return (low: number, high: number): number => {
      // The twist must be defined over the arc for the swing to be one.
      const half: IHumanBendEnclosureInterval | null =
        humanBendEnclosureOuter(s, w, 1, low / 2, high / 2);
      if (half === null) return 0;
      let sum: number = 0;
      if (twistReserve !== null && scaled)
        sum += humanBendEnclosureExcess(
          [2 * half[0], 2 * half[1]],
          twistReserve.lo,
          twistReserve.hi,
        );
      if (pointing !== null && wrist !== null) {
        const flexion: IHumanBendEnclosureInterval | null =
          humanBendEnclosureOuter(
            AutoMovieEngineSwivelArcs.scaled(
              pointing.abduction,
              -wrist.sigma,
            ),
            pointing.cosine,
            1,
            low,
            high,
          );
        const abduction: IHumanBendEnclosureInterval | null =
          humanBendEnclosureMiddle(
            AutoMovieEngineSwivelArcs.scaled(pointing.flexion, wrist.sigma),
            low,
            high,
          );
        if (flexion !== null && abduction !== null) {
          if (wrist.flexionReserve !== null)
            sum += charted(
              flexion,
              false,
              wrist.frame?.flexion,
              wrist.flexionReserve,
            );
          if (wrist.abductionReserve !== null)
            sum += charted(
              abduction,
              true,
              wrist.frame?.abduction,
              wrist.abductionReserve,
            );
        }
      }
      return sum;
    };
  };
}

/*
 * The reserved interval of a range: its ends drawn in by the strain's `RESERVE`
 * share of its width.
 */
interface IReserve {
  /*
   * The reserved start, degrees.
   */
  lo: number;

  /*
   * The reserved end, degrees.
   */
  hi: number;
}

/*
 * The hand's admitted basis, read in the swing's frame, and its reserves.
 */
interface IWrist {
  /*
   * The flexion axis.
   */
  flexion: IAutoMovieVector3;

  /*
   * The abduction axis.
   */
  abduction: IAutoMovieVector3;

  /*
   * The sign of the handed twist axis along the forearm's axis.
   */
  sigma: 1 | -1;

  /*
   * The hand's rest frame.
   */
  frame: IAutoMovieRestFrame | undefined;

  /*
   * The flexion's reserved interval, or null where it has no range.
   */
  flexionReserve: IReserve | null;

  /*
   * The abduction's reserved interval, or null where it has no range.
   */
  abductionReserve: IReserve | null;
}

/*
 * Where the forearm's axis turns to, as sinusoids of the swivel: along the
 * hand's flexion and abduction axes and along itself.
 */
interface IPointing {
  /*
   * Along the flexion axis.
   */
  flexion: IAutoMovieSwivelArcs.ISinusoid;

  /*
   * Along the abduction axis.
   */
  abduction: IAutoMovieSwivelArcs.ISinusoid;

  /*
   * Along the forearm's own axis.
   */
  cosine: IAutoMovieSwivelArcs.ISinusoid;
}

/*
 * The reader of a branch no bound is certified on.
 */
function NONE(): number {
  return 0;
}

/*
 * The largest disagreement of a fitted value with the turn's own the premise
 * admits: rounding of the quaternion products, far below what moves an angle by
 * `SLACK` at `FLOOR`.
 */
const PREMISE: number = 1e-12;

/*
 * A range's reserved interval, or null for no range.
 */
function reserved(
  range: IAutoMovieAngleRange | null | undefined,
): IReserve | null {
  if (range === null || range === undefined) return null;
  const reserve: number =
    HUMAN_BEND_STRAIN_RESERVE * (range.max - range.min);
  return { lo: range.min + reserve, hi: range.max - reserve };
}

/*
 * The hand's basis where the swing identity reads it: proximal twist along the
 * forearm's axis; null otherwise.
 */
function wristOf(
  props: IHumanBendUnmadeBoundProps,
  unit: IAutoMovieVector3,
): IWrist | null {
  if (props.handAxes === undefined || props.handRange === null) return null;
  const basis: IAutoMovieJointAxes =
    AutoMovieEngineKinematics.normalizeJointAxes(
      props.handAxes,
      "AutoMovieMotionHumanBendUnmadeBound axes",
    );
  if (basis.rotationOrder === "flexion-abduction-twist") return null;
  if (basis.twistPlacement === "distal") return null;
  if (
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.cross(basis.twist, unit),
    ) > 1e-12
  )
    return null;
  const handed: number =
    AutoMovieEngineVector3.dot(
      basis.twist,
      AutoMovieEngineVector3.cross(basis.flexion, basis.abduction),
    ) >= 0
      ? 1
      : -1;
  const flexionReserve: IReserve | null = reserved(props.handRange.flexion);
  const abductionReserve: IReserve | null = reserved(props.handRange.abduction);
  if (flexionReserve === null && abductionReserve === null) return null;
  return {
    flexion: basis.flexion,
    abduction: basis.abduction,
    sigma: handed * AutoMovieEngineVector3.dot(basis.twist, unit) > 0 ? 1 : -1,
    frame: props.handFrame,
    flexionReserve,
    abductionReserve,
  };
}

/*
 * A sinusoid fitted from its values at the parameter's 0, 90 and 180 degrees.
 */
function fit(values: number[]): IAutoMovieSwivelArcs.ISinusoid {
  return AutoMovieEngineSwivelArcs.fitted(values[0]!, values[1]!, values[2]!);
}

/*
 * The quaternion's vector part along a unit axis.
 */
function dot(q: IAutoMovieQuaternion, unit: IAutoMovieVector3): number {
  return q.x * unit.x + q.y * unit.y + q.z * unit.z;
}

/*
 * The least excess of an axis over both charts and every alias after the rest
 * frame's lift.
 */
function charted(
  rig: IHumanBendEnclosureInterval,
  middle: boolean,
  frame: IAutoMovieAxisFrame | undefined,
  reserve: IReserve,
): number {
  const alternate: IHumanBendEnclosureInterval = middle
    ? [180 - rig[1], 180 - rig[0]]
    : [rig[0] + 180, rig[1] + 180];
  return Math.min(
    humanBendEnclosureExcess(
      lifted(rig, frame),
      reserve.lo,
      reserve.hi,
    ),
    humanBendEnclosureExcess(
      lifted(alternate, frame),
      reserve.lo,
      reserve.hi,
    ),
  );
}

/*
 * A rest-relative interval as clinical degrees, `sign · rig + neutral`,
 * ordered.
 */
function lifted(
  rig: IHumanBendEnclosureInterval,
  frame: IAutoMovieAxisFrame | undefined,
): IHumanBendEnclosureInterval {
  if (frame === undefined) return rig;
  const ends: IHumanBendEnclosureInterval = [
    frame.sign * rig[0] + frame.neutral,
    frame.sign * rig[1] + frame.neutral,
  ];
  return [Math.min(ends[0], ends[1]), Math.max(ends[0], ends[1])];
}
