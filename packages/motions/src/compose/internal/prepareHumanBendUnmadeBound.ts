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

import { HUMAN_BEND_STRAIN_RESERVE } from "../../internal/bend-strain/HUMAN_BEND_STRAIN_RESERVE";
import type { IHumanBendEnclosureInterval } from "../../internal/bend-enclosure/IHumanBendEnclosureInterval";
import type { IHumanBendUnmadeBoundProps } from "./IHumanBendUnmadeBoundProps";
import { prepareHumanBendEnclosureAt } from "../../internal/bend-enclosure/prepareHumanBendEnclosureAt";
import { prepareHumanBendEnclosureExcess } from "../../internal/bend-enclosure/prepareHumanBendEnclosureExcess";
import { prepareHumanBendEnclosureMiddle } from "../../internal/bend-enclosure/prepareHumanBendEnclosureMiddle";
import { prepareHumanBendEnclosureOuter } from "../../internal/bend-enclosure/prepareHumanBendEnclosureOuter";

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
  const unit: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(props.axis);
  const twistReserve: IReserve | null = reserved(props.range);
  const scaled: boolean =
    Math.abs(AutoMovieEngineVector3.length(props.axis) - 1) <= 1e-12;
  const wrist: IWrist | null = wristOf(props, unit);
  if ((twistReserve === null || !scaled) && wrist === null) return null;
  const flexed: ICharted = prepareCharted(
    false,
    wrist?.frame?.flexion,
    wrist?.flexionReserve ?? null,
  );
  const abducted: ICharted = prepareCharted(
    true,
    wrist?.frame?.abduction,
    wrist?.abductionReserve ?? null,
  );
  const twistExcess:
    | ((interval: IHumanBendEnclosureInterval) => number)
    | undefined =
    twistReserve !== null && scaled
      ? prepareHumanBendEnclosureExcess(twistReserve.lo, twistReserve.hi)
      : undefined;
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
    const probes: readonly IProbe[] = [45, 225].map(
      (swivel: number): IProbe => ({ swivel, turn: turn(swivel) }),
    );
    for (const { swivel, turn: q } of probes) {
      const along: number = dot(q, unit);
      const fw: number = prepareHumanBendEnclosureAt(w)(swivel / 2);
      const fs: number = prepareHumanBendEnclosureAt(s)(swivel / 2);
      const gap: number = Math.min(
        Math.abs(fw - q.w) + Math.abs(fs - along),
        Math.abs(fw + q.w) + Math.abs(fs + along),
      );
      if (gap > PREMISE) return NONE;
    }

    // Where the forearm's axis turns to, sinusoids of the full swivel.
    let pointing: IPointing | null = null;
    if (wrist !== null) {
      const sampled: IAutoMovieVector3[] = [
        halves[0]!,
        turn(90),
        halves[1]!,
      ].map(
        (q: IAutoMovieQuaternion): IAutoMovieVector3 =>
          AutoMovieEngineQuaternion.rotateVector(q, unit),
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
      for (const { swivel, turn: q } of probes) {
        const d: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          q,
          unit,
        );
        const gap: number =
          Math.abs(
            prepareHumanBendEnclosureAt(read.flexion)(swivel) -
              AutoMovieEngineVector3.dot(d, wrist.flexion),
          ) +
          Math.abs(
            prepareHumanBendEnclosureAt(read.abduction)(swivel) -
              AutoMovieEngineVector3.dot(d, wrist.abduction),
          ) +
          Math.abs(
            prepareHumanBendEnclosureAt(read.cosine)(swivel) -
              AutoMovieEngineVector3.dot(d, unit),
          );
        if (gap > PREMISE) held = false;
      }
      if (held) pointing = read;
    }

    const swung: IPointed | null =
      pointing === null || wrist === null
        ? null
        : {
            flexion: AutoMovieEngineSwivelArcs.scaled(
              pointing.abduction,
              -wrist.sigma,
            ),
            abduction: AutoMovieEngineSwivelArcs.scaled(
              pointing.flexion,
              wrist.sigma,
            ),
            cosine: pointing.cosine,
          };
    const twisted: (
      low: number,
      high: number,
    ) => IHumanBendEnclosureInterval | null = prepareHumanBendEnclosureOuter(
      s,
      w,
      1,
    );
    const flexionOf:
      | ((low: number, high: number) => IHumanBendEnclosureInterval | null)
      | undefined =
      swung === null
        ? undefined
        : prepareHumanBendEnclosureOuter(swung.flexion, swung.cosine, 1);
    const abductionOf:
      | ((low: number, high: number) => IHumanBendEnclosureInterval | null)
      | undefined =
      swung === null
        ? undefined
        : prepareHumanBendEnclosureMiddle(swung.abduction);
    return (low: number, high: number): number => {
      // The twist must be defined over the arc for the swing to be one.
      const half: IHumanBendEnclosureInterval | null = twisted(
        low / 2,
        high / 2,
      );
      if (half === null) return 0;
      const turned: number =
        twistExcess !== undefined ? twistExcess([2 * half[0], 2 * half[1]]) : 0;
      if (swung === null) return turned;
      const flexion: IHumanBendEnclosureInterval | null = flexionOf!(low, high);
      const abduction: IHumanBendEnclosureInterval | null = abductionOf!(
        low,
        high,
      );
      return flexion === null || abduction === null
        ? turned
        : turned + flexed(flexion) + abducted(abduction);
    };
  };
}

/* A swivel the fits are checked at, and the turn asked there. */
interface IProbe {
  swivel: number;
  turn: IAutoMovieQuaternion;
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
 * The readings' vectors on a branch: the flexion's and the abduction's signed
 * sinusoids and the cosine along the forearm's own axis.
 */
interface IPointed {
  flexion: IAutoMovieSwivelArcs.ISinusoid;
  abduction: IAutoMovieSwivelArcs.ISinusoid;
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
 * Prepare the least excess of an axis over both charts and every alias after
 * the rest frame's lift; none for an axis without a range.
 */
function prepareCharted(
  middle: boolean,
  frame: IAutoMovieAxisFrame | undefined,
  reserve: IReserve | null,
): ICharted {
  if (reserve === null) return NONE;
  const { lo, hi } = reserve;
  const lifted: ILifted = prepareLifted(frame);
  const excess: (interval: IHumanBendEnclosureInterval) => number =
    prepareHumanBendEnclosureExcess(lo, hi);
  return (rig: IHumanBendEnclosureInterval): number => {
    const alternate: IHumanBendEnclosureInterval = middle
      ? [180 - rig[1], 180 - rig[0]]
      : [rig[0] + 180, rig[1] + 180];
    return Math.min(excess(lifted(rig)), excess(lifted(alternate)));
  };
}

/* An axis's least excess over an enclosed arc. */
type ICharted = (rig: IHumanBendEnclosureInterval) => number;

/* A rest-relative interval as clinical degrees. */
type ILifted = (rig: IHumanBendEnclosureInterval) => IHumanBendEnclosureInterval;

/*
 * Prepare a rest-relative interval as clinical degrees, `sign · rig + neutral`,
 * ordered.
 */
function prepareLifted(frame: IAutoMovieAxisFrame | undefined): ILifted {
  if (frame === undefined)
    return (rig: IHumanBendEnclosureInterval): IHumanBendEnclosureInterval =>
      rig;
  const { sign, neutral } = frame;
  return (rig: IHumanBendEnclosureInterval): IHumanBendEnclosureInterval => {
    const first: number = sign * rig[0] + neutral;
    const second: number = sign * rig[1] + neutral;
    return [Math.min(first, second), Math.max(first, second)];
  };
}
