import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInfluence,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { HUMAN_BALANCE_RANGE } from "../../balance-authoring/HUMAN_BALANCE_RANGE";
import { prepareLeantHumanBalance } from "../../balance-authoring/prepareLeantHumanBalance";
import { prepareTippedHumanBalance } from "../../balance-authoring/prepareTippedHumanBalance";
import { prepareReadHumanStanceObservation } from "../../foot-support/prepareReadHumanStanceObservation";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { IHumanChangeKey } from "../../prepared-tracks/IHumanChangeKey";
import { prepareHumanChange } from "../../prepared-tracks/prepareHumanChange";
import type { IInfluenceKeyTime } from "../../trunk-authoring/IInfluenceKeyTime";
import { influenceKeyTimes } from "../../trunk-authoring/influenceKeyTimes";
import { prepareInfluenceKeyWeight } from "../../trunk-authoring/prepareInfluenceKeyWeight";

/**
 * Balance a sustained force's moment with planted feet.
 *
 * Moment balance and segment masses follow Winter, Biomechanics and Motor
 * Control of Human Movement, 4th ed., Table 4.1. Lateral lean follows Zhang,
 * Ye and Wang (2010), Comput Methods Biomech Biomed Engin 13:339.
 *
 * @param context The performer and the parts prepared beneath the lean.
 * @param phases The clock that names the window's instants.
 * @param props The force, what leans and the window.
 * @param path The operand's address, for the findings.
 * @returns The leaning part, or a `base` finding on the force when the lean it
 *   needs at the window's opening is longer than the shift range, 0.4 m.
 */
export function prepareBalanceLeanInto<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanBalance.ILeanInto<Instant>,
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const timed: ReturnType<typeof phases.influence> = phases.influence({
    start: props.start,
    end: props.end,
  });
  if (!timed.success) return timed;
  const influence: IAutoMovieMotionInfluence = timed.value;
  const leant: ReturnType<typeof prepareLeantHumanBalance> = prepareLeantHumanBalance(
    context,
    props.force,
    prepareReadHumanStanceObservation(context),
    influence.start,
  );
  if (!leant.success) return withContactWarnings(leant, timed);
  const first: ReturnType<typeof leant.value> = leant.value(influence.start);
  if (!first.success) return withContactWarnings(first, timed, leant);
  const warnings: IAutoMovieMotionError[] = [
    ...(timed.warnings ?? []),
    ...(leant.warnings ?? []),
    ...(first.warnings ?? []),
  ];
  const needed: IAutoMovieVector3 = first.value.shift;
  const length: number = Math.hypot(needed.x, needed.z);
  if (length > HUMAN_BALANCE_RANGE)
    return withContactWarnings(refuseHumanMotion({
      kind: "base",
      axis: `${path}.props.force`,
      value: length,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: HUMAN_BALANCE_RANGE,
        unit: "metres",
      },
      reason: `the force needs the centre ${length.toFixed(3)} m off the ankles, beyond the ${HUMAN_BALANCE_RANGE} m a lean reaches`,
      fix: "brace with a step or take a smaller force",
    }, context.offset + influence.start), { warnings });

  const tipped: ReturnType<typeof prepareTippedHumanBalance> =
    prepareTippedHumanBalance(context);
  const weigh: (t: number) => number = prepareInfluenceKeyWeight(influence);
  const times: readonly IInfluenceKeyTime[] = influenceKeyTimes(influence, true);
  const keys: IHumanChangeKey[] = [];
  for (const key of times) {
    const sampled: ReturnType<typeof leant.value> = key.time === influence.start
      ? first
      : leant.value(key.time);
    if (!sampled.success) return withContactWarnings(sampled, { warnings });
    if (sampled !== first) warnings.push(...(sampled.warnings ?? []));
    const { beneath, shift }: typeof sampled.value = sampled.value;
    const delta: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      shift,
      weigh(key.time),
    );
    keys.push({
      ...key,
      beneath,
      changed: props.by === "trunk"
        ? tipped(beneath, delta)
        : { ...beneath, root: AutoMovieCoreVector3.add(beneath.root, delta) },
    });
  }
  return withContactWarnings(
    readHumanValidation(
      context,
      (): IAutoMovieMotionHumanPreparedPart =>
        prepareHumanPart({
          tracks: prepareHumanChange(
            context,
            keys,
            influence.start,
            influence.end,
          ),
        }),
      influence.start,
    ),
    { warnings },
  );
}
