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
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeRide } from "../../../core/AutoMovieArchetypeRide";
import { AutoMovieArchetypeEquineLiberty } from "../../../animals/AutoMovieArchetypeEquineLiberty";
import type { AutoMovieArchetypeEquineLibertyCue } from "../../../animals/AutoMovieArchetypeEquineLibertyCue";
import { AutoMovieArchetypeQuadruped } from "../../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedLateralRest } from "../../../animals/AutoMovieArchetypeQuadrupedLateralRest";
import type { AutoMovieArchetypeQuadrupedLateralRestPlan } from "../../../animals/AutoMovieArchetypeQuadrupedLateralRestPlan";
import { prepareEquineBlend } from "../prepareEquineBlend";

/** Stage a fall over a horse's ride. */
export function afterEquineFallArchetype<Id extends string, D extends string>(
  animal: AutoMovieArchetype<
    Id,
    D | AutoMovieArchetypeQuadrupedBody.Dimension
  >,
  ride: AutoMovieArchetypeRide.IRide<
    Id,
    D | AutoMovieArchetypeQuadrupedBody.Dimension
  >,
  cue: AutoMovieArchetypeEquineLibertyCue.IFall,
): AutoMovieArchetypeRide.IRide<
  Id,
  D | AutoMovieArchetypeQuadrupedBody.Dimension
> {
  /*
   * The source dimensions with the quadruped size the ride solves.
   */
  type Dimension = D | AutoMovieArchetypeQuadrupedBody.Dimension;
  function refuse(axis: string, value: unknown, reason: string): never {
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: animal.archetype,
      axis,
      value,
      feasible: null,
      reason,
      fix: "Stage a fall from a canter or gallop no faster than the bound, onto ground marked prepared, with a positive drop within the slide's time.",
    });
  }
  if (cue.prepared !== true)
    refuse(
      "surface",
      cue.prepared,
      "a fall goes only onto ground marked prepared",
    );
  if (cue.from < 0 || cue.from >= ride.duration)
    refuse("from", cue.from, "a fall starts within the ride");
  const speed: number = ride.plan.at(cue.from).speed;
  if (speed <= 0 || speed > FALL_SPEED)
    refuse(
      "speed",
      speed,
      `a fall starts from a moving horse no faster than ${FALL_SPEED} m/s`,
    );
  if (cue.slide <= 0)
    refuse("slide", cue.slide, "a fall slides a positive distance");
  const stop: number = (2 * cue.slide) / speed;
  if (cue.drop <= 0 || cue.drop > stop)
    refuse(
      "drop",
      cue.drop,
      `a fall's drop is positive and within its slide's ${stop} s`,
    );

  const start: AutoMovieArchetypeRide.ISample<Id, Dimension> = ride.at(
    cue.from,
  );
  const heading: IAutoMovieQuaternion = yaw(start.placement.rotation);
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    heading,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  const ground: IAutoMovieTransform = {
    ...start.placement,
    rotation: heading,
    translation: { ...start.placement.translation, y: 0 },
  };
  const clip: AutoMovieArchetypeQuadrupedLateralRestPlan.IClip<
    Id,
    Dimension
  > = AutoMovieArchetypeQuadrupedLateralRest.plan(
    animal,
    AutoMovieArchetypeEquineLiberty.rested(animal, ground, cue.rest),
    cue.lateral,
  );
  const down: number = clip.events.lateralOn;
  const lying: AutoMovieArchetypeQuadrupedLateralRestPlan.ISample<
    Id,
    Dimension
  > = clip.sample(down);
  function travel(t: number): number {
    const tau: number = Math.min(stop, t - cue.from);
    return speed * tau - (speed * speed * tau * tau) / (4 * cue.slide);
  }
  function slid(
    frame: IAutoMovieTransform,
    t: number,
  ): IAutoMovieTransform {
    return {
      ...frame,
      translation: AutoMovieEngineVector3.addScaled(
        frame.translation,
        forward,
        travel(t),
      ),
    };
  }

  // Once standing it may walk off from where it rose, along its heading.
  const risen: number = cue.from + stop + clip.duration - down;
  const stand: IAutoMovieVector3 = AutoMovieArchetypeFrame.compose(
    slid(ground, risen),
    clip.sample(clip.duration).placement,
  ).translation;
  const away: AutoMovieArchetypeRide.IRide<Id, Dimension> | undefined =
    cue.away === undefined
      ? undefined
      : AutoMovieArchetypeQuadruped.ride(
          animal,
          {
            start: {
              x: stand.x,
              z: stand.z,
              heading: (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
            },
            cruise: cue.away.speed,
            startSpeed: 0,
            endSpeed: 0,
            acceleration: 1,
            deceleration: 1,
            startFromStanding: true,
            legs: [{ kind: "straight", length: cue.away.length }],
          },
          "walk",
        );

  const jerk: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const blend: ReturnType<typeof prepareEquineBlend<Id, Dimension>> =
    prepareEquineBlend(start.archetype, lying.animal);

  function at(
    t: number,
  ): AutoMovieArchetypeRide.ISample<Id, Dimension> {
    if (t < cue.from) return ride.at(t);
    if (away !== undefined && t >= risen) return away.at(t - risen);
    const trajectory: AutoMovieArchetypeRide.ISample<Id, Dimension>["trajectory"] =
      ride.plan.at(Math.min(t, ride.duration));
    if (t >= cue.from + stop) {
      const shown: AutoMovieArchetypeQuadrupedLateralRestPlan.ISample<
        Id,
        Dimension
      > = clip.sample(Math.min(clip.duration, down + t - cue.from - stop));
      return {
        archetype: shown.animal,
        placement: AutoMovieArchetypeFrame.compose(
          slid(ground, t),
          shown.placement,
        ),
        trajectory,
      };
    }
    const flat: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
      slid(ground, t),
      lying.placement,
    );
    const share: number = jerk.share(Math.min(1, (t - cue.from) / cue.drop));
    if (share >= 1)
      return { archetype: lying.animal, placement: flat, trajectory };
    return {
      archetype: blend(slid(start.placement, t), flat, share),
      placement: flat,
      trajectory,
    };
  }
  const instants: Instant[] = [
    ...ride.instants.filter(
      (instant: Instant): boolean => instant.time < cue.from,
    ),
    { time: cue.from, label: "fall:start" },
    { time: cue.from + cue.drop, label: "fall:down" },
    { time: cue.from + stop, label: "fall:stop" },
    ...Object.entries(clip.events)
      .filter(([, seconds]: [string, number]): boolean => seconds > down)
      .map(
        ([label, seconds]: [string, number]): Instant => ({
          label: `rest:${label}`,
          time: cue.from + stop + seconds - down,
        }),
      ),
  ].sort((p: Instant, q: Instant): number => p.time - q.time);
  return {
    plan: ride.plan,
    duration: risen + (away?.duration ?? 0),
    instants: [
      ...instants,
      ...(away?.instants ?? []).map(
        (instant: Instant): Instant => ({
          ...instant,
          time: instant.time + risen,
        }),
      ),
    ],
    at,
    frame: (id: Id, t: number): IAutoMovieTransform => {
      const sample: AutoMovieArchetypeRide.ISample<Id, Dimension> =
        at(t);
      return AutoMovieArchetypeFrame.compose(
        sample.placement,
        sample.archetype.affordance(id).frame,
      );
    },
  };
}

/*
   * The turn about the vertical that carries +Z onto a rotation's forward
   * direction on the floor.
   */
function yaw(rotation: IAutoMovieQuaternion): IAutoMovieQuaternion {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  return AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
  );
}

/*
 * The fastest a trained fall is staged from, metres per second: an authored
 * bound at a canter or slow gallop.
 */
const FALL_SPEED: number = 7;

/*
 * A named instant of a ride.
 */
type Instant = AutoMovieArchetypeRide.IRide<string, string>["instants"][number];
