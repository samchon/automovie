import type { IAutoMovieTransform } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedRest } from "../../animals/AutoMovieArchetypeQuadrupedRest";
import { planQuadrupedRestArchetype } from "../quadruped-anatomy/planQuadrupedRestArchetype";
import type { AutoMovieArchetypeQuadrupedRestPlan } from "../../animals/AutoMovieArchetypeQuadrupedRestPlan";
import { afterEquineRecumbency } from "./afterEquineRecumbency";
import type { AutoMovieArchetypeEquineFoal } from "../../animals/AutoMovieArchetypeEquineFoal";
import { nursedEquineFoalArchetype } from "./nursedEquineFoalArchetype";
import { restedEquineLibertyArchetype } from "../quadruped-placement/restedEquineLibertyArchetype";

/**
 * The foaling: the mare lies down on her side, the foal is delivered lying
 * behind her and rises.
 */
export function foalingEquineFoalArchetype<Id extends string, D extends string>(
  mare: AutoMovieArchetype<Id, D | AutoMovieArchetypeQuadrupedBody.Dimension>,
  ride: AutoMovieArchetypeRide.IRide<
    Id,
    D | AutoMovieArchetypeQuadrupedBody.Dimension
  >,
  foal: AutoMovieArchetype<Id, D | AutoMovieArchetypeQuadrupedBody.Dimension>,
  timing: AutoMovieArchetypeEquineFoal.IFoaling,
): readonly [
  AutoMovieArchetypeRide.IRide<
    Id,
    D | AutoMovieArchetypeQuadrupedBody.Dimension
  >,
  AutoMovieArchetypeRide.IRide<
    Id,
    D | AutoMovieArchetypeQuadrupedBody.Dimension
  >,
] {
  /**
   * The source dimensions with the quadruped size the ride solves.
   */
  type Dimension = D | AutoMovieArchetypeQuadrupedBody.Dimension;
  const lying: AutoMovieArchetypeRide.IRide<Id, Dimension> =
    afterEquineRecumbency(mare, ride, { from: timing.from, ...timing.mare });
  const halt: AutoMovieArchetypeRide.ISample<Id, Dimension> = ride.at(
    ride.duration,
  );
  const place: IAutoMovieTransform = {
    ...halt.placement,
    translation: AutoMovieArchetypeFrame.point(halt.placement, {
      x: 0,
      y: 0,
      z: -timing.behind,
    }),
  };
  const clip: AutoMovieArchetypeQuadrupedRestPlan.IClip<Id, Dimension> =
    planQuadrupedRestArchetype(
      foal,
      restedEquineLibertyArchetype(foal, place, timing.foal),
    );
  const down: number = clip.events.bellyOn;
  function at(
    t: number,
  ): AutoMovieArchetypeRide.ISample<Id, Dimension> {
    const shown: AutoMovieArchetypeQuadrupedRestPlan.ISample<Id, Dimension> =
      clip.sample(
        Math.min(clip.duration, down + Math.max(0, t - timing.delivery)),
      );
    return {
      archetype: shown.animal,
      // A sternal rest poses its parts in place.
      placement: AutoMovieArchetypeFrame.copy(place),
      trajectory: ride.plan.at(Math.min(t, ride.duration)),
    };
  }
  const born: AutoMovieArchetypeRide.IRide<Id, Dimension> = {
    plan: ride.plan,
    duration: timing.delivery + clip.duration - down,
    instants: [
      { time: timing.delivery, label: "foal:delivered" },
      ...Object.entries(clip.events)
        .filter(([, time]: [string, number]): boolean => time > down)
        .map(
          ([label, time]: [string, number]): AutoMovieArchetypeRide.IRideInstant => ({
            label: `rest:${label}`,
            time: timing.delivery + time - down,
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
  return [
    lying,
    timing.suckle === undefined
      ? born
      : nursedEquineFoalArchetype(foal, born, lying, timing.suckle),
  ];
}
