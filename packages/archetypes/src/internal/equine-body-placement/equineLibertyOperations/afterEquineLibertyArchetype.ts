import type { IAutoMovieTransform } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeRide } from "../../../core/AutoMovieArchetypeRide";
import type { AutoMovieArchetypeEquineLibertyCue } from "../../../animals/AutoMovieArchetypeEquineLibertyCue";
import { AutoMovieArchetypeEquineStance } from "../../../animals/AutoMovieArchetypeEquineStance";
import type { AutoMovieArchetypeEquineStanceCue } from "../../../animals/AutoMovieArchetypeEquineStanceCue";
import { AutoMovieArchetypeQuadrupedLateralRest } from "../../../animals/AutoMovieArchetypeQuadrupedLateralRest";
import type { AutoMovieArchetypeQuadrupedLateralRestPlan } from "../../../animals/AutoMovieArchetypeQuadrupedLateralRestPlan";
import { AutoMovieArchetypeQuadrupedRest } from "../../../animals/AutoMovieArchetypeQuadrupedRest";
import type { AutoMovieArchetypeQuadrupedRestPlan } from "../../../animals/AutoMovieArchetypeQuadrupedRestPlan";
import { AutoMovieArchetypeEquineLiberty } from "../../../animals/AutoMovieArchetypeEquineLiberty";

/** Play liberty rows and an optional recline over a horse's ride after it halts. */
export function afterEquineLibertyArchetype<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
  ride: AutoMovieArchetypeRide.IRide<Id, D>,
  rows: readonly AutoMovieArchetypeEquineStanceCue.Cue[],
  recline?: AutoMovieArchetypeEquineLibertyCue.IRecline,
): AutoMovieArchetypeRide.IRide<Id, D> {
  const stance: AutoMovieArchetypeRide.IRide<Id, D> =
    AutoMovieArchetypeEquineStance.after(animal, ride, rows);
  if (recline === undefined) return stance;
  const last: number = Math.max(
    ride.duration,
    ...rows.map(
      (row: AutoMovieArchetypeEquineStanceCue.Cue): number =>
        row.from + row.entry + row.hold + row.exit,
    ),
  );
  if (recline.from < last)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: animal.archetype,
      axis: "from",
      value: recline.from,
      feasible: null,
      reason: `a recline starts once the horse has halted and its rows have ended, at ${last} s`,
      fix: "Start the recline after the ride's halt and the last row.",
    });
  const halt: AutoMovieArchetypeRide.ISample<Id, D> = ride.at(ride.duration);
  const params: AutoMovieArchetypeQuadrupedRestPlan.IParams = AutoMovieArchetypeEquineLiberty.rested(
    animal,
    halt.placement,
    recline.rest,
  );
  const clip: Clip<Id, D> =
    recline.lateral === undefined
      ? AutoMovieArchetypeQuadrupedRest.plan(animal, params)
      : AutoMovieArchetypeQuadrupedLateralRest.plan(
          animal,
          params,
          recline.lateral,
        );
  const from: number = recline.from;
  function at(seconds: number): AutoMovieArchetypeRide.ISample<Id, D> {
    if (seconds < from) return stance.at(seconds);
    const local: number = Math.min(clip.duration, seconds - from);
    const shown: Shown<Id, D> = clip.sample(local);
    return {
      archetype: shown.animal,
      // A sternal rest poses its parts in place; a lateral rest adds a rigid placer.
      placement:
        shown.kind === "lateral"
          ? AutoMovieArchetypeFrame.compose(halt.placement, shown.placement)
          : AutoMovieArchetypeFrame.copy(halt.placement),
      trajectory: ride.plan.at(Math.min(seconds, ride.duration)),
    };
  }
  const instants: Instant[] = [
    ...stance.instants,
    ...Object.entries(clip.events).map(
      ([label, seconds]: [string, number]): Instant => ({
        label: `rest:${label}`,
        time: recline.from + seconds,
      }),
    ),
  ].sort((p: Instant, q: Instant): number => p.time - q.time);
  return {
    plan: ride.plan,
    duration: Math.max(stance.duration, recline.from + clip.duration),
    instants,
    at,
    frame: (id: Id, seconds: number): IAutoMovieTransform => {
      const sample: AutoMovieArchetypeRide.ISample<Id, D> = at(seconds);
      return AutoMovieArchetypeFrame.compose(
        sample.placement,
        sample.archetype.affordance(id).frame,
      );
    },
  };
}

/*
 * A rest clip, sternal or lateral.
 */
type Clip<Id extends string, D extends string> =
  | AutoMovieArchetypeQuadrupedRestPlan.IClip<Id, D>
  | AutoMovieArchetypeQuadrupedLateralRestPlan.IClip<Id, D>;

/*
 * A rest clip's sample.
 */
type Shown<Id extends string, D extends string> =
  | AutoMovieArchetypeQuadrupedRestPlan.ISample<Id, D>
  | AutoMovieArchetypeQuadrupedLateralRestPlan.ISample<Id, D>;

/*
 * A named instant of a ride.
 */
type Instant = AutoMovieArchetypeRide.IRide<string, string>["instants"][number];
