import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineSwivelArcs,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieSwivelArcs,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBendEnclosureInterval } from "../bend-enclosure/IHumanBendEnclosureInterval";
import { prepareHumanBendEnclosureAt } from "../bend-enclosure/prepareHumanBendEnclosureAt";
import { prepareHumanBendEnclosureExcess } from "../bend-enclosure/prepareHumanBendEnclosureExcess";
import { prepareHumanBendEnclosureMiddle } from "../bend-enclosure/prepareHumanBendEnclosureMiddle";
import { prepareHumanBendEnclosureOuter } from "../bend-enclosure/prepareHumanBendEnclosureOuter";
import type { ICharted } from "./ICharted";
import type { IHumanBendUnmadeBoundProps } from "./IHumanBendUnmadeBoundProps";
import type { IPointed } from "./IPointed";
import type { IPointing } from "./IPointing";
import type { IProbe } from "./IProbe";
import type { IReserve } from "./IReserve";
import type { IWrist } from "./IWrist";
import { NONE } from "./NONE";
import { UNMADE_BOUND_PREMISE } from "./UNMADE_BOUND_PREMISE";
import { fitUnmadeBoundSinusoid } from "./fitUnmadeBoundSinusoid";
import { prepareUnmadeBoundCharted } from "./prepareUnmadeBoundCharted";
import { readUnmadeBoundWrist } from "./readUnmadeBoundWrist";
import { reserveUnmadeBoundRange } from "./reserveUnmadeBoundRange";

/**
 * Prepare the unmade-excess bound of one sweep.
 *
 * @param props The fixed hand terms.
 * @returns Given a branch's upper-arm rotation by swivel and its hinge
 *   rotation, the bound's reader over `[low, high]` degrees; null where no
 *   term can have an excess.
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
  const twistReserve: IReserve | null = reserveUnmadeBoundRange(props.range);
  const scaled: boolean =
    Math.abs(AutoMovieEngineVector3.length(props.axis) - 1) <= 1e-12;
  const wrist: IWrist | null = readUnmadeBoundWrist(props, unit);
  if ((twistReserve === null || !scaled) && wrist === null) return null;
  const flexed: ICharted = prepareUnmadeBoundCharted(
    false,
    wrist?.frame?.flexion,
    wrist?.flexionReserve ?? null,
  );
  const abducted: ICharted = prepareUnmadeBoundCharted(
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
    const w: IAutoMovieSwivelArcs.ISinusoid = fitUnmadeBoundSinusoid(
      halves.map((q: IAutoMovieQuaternion): number => q.w),
    );
    const s: IAutoMovieSwivelArcs.ISinusoid = fitUnmadeBoundSinusoid(
      halves.map((q: IAutoMovieQuaternion): number =>
        AutoMovieEngineVector3.dot(q, unit),
      ),
    );
    const probes: readonly IProbe[] = [45, 225].map(
      (swivel: number): IProbe => ({ swivel, turn: turn(swivel) }),
    );
    for (const { swivel, turn: q } of probes) {
      const along: number = AutoMovieEngineVector3.dot(q, unit);
      const fw: number = prepareHumanBendEnclosureAt(w)(swivel / 2);
      const fs: number = prepareHumanBendEnclosureAt(s)(swivel / 2);
      const gap: number = Math.min(
        Math.abs(fw - q.w) + Math.abs(fs - along),
        Math.abs(fw + q.w) + Math.abs(fs + along),
      );
      if (gap > UNMADE_BOUND_PREMISE) return NONE;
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
        return fitUnmadeBoundSinusoid(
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
        if (gap > UNMADE_BOUND_PREMISE) held = false;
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
