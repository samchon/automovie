import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";

import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";

import { layerEquineLine } from "./layerEquineLine";

import type { AutoMovieArchetypeEquineTie } from "../../animals/AutoMovieArchetypeEquineTie";

import { endEquineTieArchetype } from "../equine-body-placement/endEquineTieArchetype";
import { UP } from "../world-axes/UP";

/** Tie an equid's lead to a ring and untie it. */
export function layerEquineTieArchetype<Id extends string, D extends string>(
  ride: AutoMovieArchetypeRide.IRide<Id, D>,
  lead: Id,
  length: number,
  tie: AutoMovieArchetypeEquineTie.ITie,
): AutoMovieArchetypeRide.IRide<Id, D> {
  const phases: readonly AutoMovieArchetypeEquineTie.IPhase[] =
    tie.untie === undefined ? [tie.tie] : [tie.tie, tie.untie];
  if (
    tie.radius <= 0 ||
    tie.tether <= 0 ||
    tie.tether > length ||
    phases.some(
      (phase: AutoMovieArchetypeEquineTie.IPhase): boolean =>
        phase.carry <= 0 || phase.wraps < 1 || phase.wrap <= 0,
    ) ||
    (tie.untie !== undefined && tie.untie.from < endEquineTieArchetype(tie.tie))
  )
    throw new RangeError(
      "A tie has a positive radius, a tether within the lead, phases with a positive carry, whole wraps and a positive wrap time, and an untie after the tie",
    );
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(tie.axis);
  const top: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    tie.ring,
    UP,
    tie.radius,
  );
  const knotted: number = endEquineTieArchetype(tie.tie);
  const loosed: number = tie.untie === undefined ? Infinity : tie.untie.from;
  function hanging(
    sample: AutoMovieArchetypeRide.ISample<Id, D>,
  ): IAutoMovieVector3 {
    return AutoMovieArchetypeFrame.compose(
      sample.placement,
      sample.archetype.affordance(lead).frame,
    ).translation;
  }
  const turn: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const jerk: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function round(turns: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      tie.ring,
      AutoMovieEngineQuaternion.rotateVector(
        turn(360 * turns),
        AutoMovieEngineVector3.subtract(top, tie.ring),
      ),
    );
  }
  function held(
    t: number,
    sample: AutoMovieArchetypeRide.ISample<Id, D>,
  ): IAutoMovieVector3 {
    if (t < tie.tie.from) return hanging(sample);
    if (t < knotted) return along(tie.tie, t, sample, false);
    if (t < loosed) return top;
    if (t < endEquineTieArchetype(tie.untie!)) return along(tie.untie!, t, sample, true);
    return hanging(sample);
  }
  // Tying carries the lead to the bar's top, then wraps; untying unwraps, then carries it back.
  function along(
    phase: AutoMovieArchetypeEquineTie.IPhase,
    t: number,
    sample: AutoMovieArchetypeRide.ISample<Id, D>,
    untying: boolean,
  ): IAutoMovieVector3 {
    const winding: number = phase.wraps * phase.wrap;
    function carried(share: number): IAutoMovieVector3 {
      return AutoMovieEngineVector3.prepareLerp(
        hanging(sample),
        top,
      )(jerk.share(share));
    }
    const local: number = t - phase.from;
    if (!untying)
      return local < phase.carry
        ? carried(local / phase.carry)
        : round(
            phase.wraps *
              jerk.share(
                (local - phase.carry) / winding,
              ),
          );
    return local < winding
      ? round(
          phase.wraps *
            (1 -
              jerk.share(
                local / winding,
              )),
        )
      : carried(1 - (local - winding) / phase.carry);
  }
  const laid: AutoMovieArchetypeRide.IRide<Id, D> = layerEquineLine(
    ride,
    lead,
    held,
    length,
  );
  function at(t: number): AutoMovieArchetypeRide.ISample<Id, D> {
    const sample: AutoMovieArchetypeRide.ISample<Id, D> = laid.at(t);
    if (t >= knotted && t < loosed) {
      const run: number = sample.archetype.span(lead).length;
      if (run > tie.tether)
        throw new AutoMovieArchetypeRefusal({
          kind: "parameter",
          archetype: sample.archetype.archetype,
          axis: "tether",
          value: run,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: tie.tether,
            unit: "m",
          },
          reason: `the tied halter is ${run} m from the knot at film second ${t}, beyond the ${tie.tether} m tether`,
          fix: "Keep the tied head within the tether's reach of the ring, or tie a longer tether.",
        });
    }
    return sample;
  }
  return {
    plan: ride.plan,
    duration: Math.max(
      ride.duration,
      tie.untie === undefined ? knotted : endEquineTieArchetype(tie.untie),
    ),
    instants: [
      ...ride.instants,
      { time: tie.tie.from, label: "tie:start" },
      { time: knotted, label: "tie:knot" },
      ...(tie.untie === undefined
        ? []
        : [
            { time: tie.untie.from, label: "untie:start" },
            { time: endEquineTieArchetype(tie.untie), label: "untie:free" },
          ]),
    ].sort(
      (
        p: AutoMovieArchetypeRide.IRide<Id, D>["instants"][number],
        q: AutoMovieArchetypeRide.IRide<Id, D>["instants"][number],
      ): number => p.time - q.time,
    ),
    at,
    frame: (id: Id, t: number): IAutoMovieTransform => {
      const sample: AutoMovieArchetypeRide.ISample<Id, D> = at(t);
      return AutoMovieArchetypeFrame.compose(
        sample.placement,
        sample.archetype.affordance(id).frame,
      );
    },
  };
}
