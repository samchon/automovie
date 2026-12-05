import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { AutoMovieArchetypeEquineExpression } from "../../animals/AutoMovieArchetypeEquineExpression";
import { AutoMovieArchetypeEquineLiberty } from "../../animals/AutoMovieArchetypeEquineLiberty";
import { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedRest } from "../../animals/AutoMovieArchetypeQuadrupedRest";
import type { AutoMovieArchetypeQuadrupedRestPlan } from "../../animals/AutoMovieArchetypeQuadrupedRestPlan";
import { afterEquineRecumbency } from "./afterEquineRecumbency";
import { AutoMovieArchetypeEquineFoal } from "../../animals/AutoMovieArchetypeEquineFoal";

import { udderEquineFoalArchetype } from "./udderEquineFoalArchetype";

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
    AutoMovieArchetypeQuadrupedRest.plan(
      foal,
      AutoMovieArchetypeEquineLiberty.rested(foal, place, timing.foal),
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
          ([label, time]: [string, number]): Instant => ({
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
      : nursed(foal, born, lying, timing.suckle),
  ];
}

/**
   * The risen foal walks to the risen mare's flank and suckles: an S-curve of
   * two opposite quarter turns steps it across, a straight brings it level with
   * the udder, and a last turn faces it in at the udder from beside the barrel,
   * where it reaches up under the belly.
   */
function nursed<Id extends string, D extends string>(
  foal: AutoMovieArchetype<Id, D | AutoMovieArchetypeQuadrupedBody.Dimension>,
  born: AutoMovieArchetypeRide.IRide<
    Id,
    D | AutoMovieArchetypeQuadrupedBody.Dimension
  >,
  lying: AutoMovieArchetypeRide.IRide<
    Id,
    D | AutoMovieArchetypeQuadrupedBody.Dimension
  >,
  nurse: AutoMovieArchetypeEquineFoal.INurse,
): AutoMovieArchetypeRide.IRide<
  Id,
  D | AutoMovieArchetypeQuadrupedBody.Dimension
> {
  /**
   * The source dimensions with the quadruped size the ride solves.
   */
  type Dimension = D | AutoMovieArchetypeQuadrupedBody.Dimension;
  const both: number = Math.max(born.duration, lying.duration);
  const stood: AutoMovieArchetypeRide.ISample<Id, Dimension> = born.at(
    born.duration,
  );
  const mare: AutoMovieArchetypeRide.ISample<Id, Dimension> = lying.at(
    lying.duration,
  );
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    mare.placement.rotation,
  );
  function local(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, mare.placement.translation),
    );
  }
  const teat: IAutoMovieVector3 = local(udderEquineFoalArchetype(mare));
  const from: IAutoMovieVector3 = local(stood.placement.translation);
  // Its last turn of `NURSE.turn` faces it in at the udder from `NURSE.out` out, clear of the barrel and the hind leg; the S-curve of two quarter turns before it steps it across and a straight brings it up.
  const outward: number = nurse.side === "left" ? 1 : -1;
  const turn: number = (NURSE.turn * Math.PI) / 180;
  const facing: IAutoMovieVector3 = {
    x: -outward * Math.sin(turn),
    y: 0,
    z: Math.cos(turn),
  };
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    teat,
    facing,
    -NURSE.out,
  );
  const before: IAutoMovieVector3 = {
    x: centre.x + outward * NURSE.radius * (1 - Math.cos(turn)),
    y: 0,
    z: centre.z - NURSE.radius * Math.sin(turn),
  };
  const across: number = before.x - from.x;
  const radius: number = Math.abs(across) / 2;
  const straight: number = before.z - from.z - 2 * radius;
  if (straight < 0)
    throw new RangeError(
      "The foal stands too near the udder to walk round to the flank",
    );
  const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    stood.placement.rotation,
    { x: 0, y: 0, z: 1 },
  );
  const sign: number = across >= 0 ? 1 : -1;
  const approach: AutoMovieArchetypeRide.IRide<Id, Dimension> =
    AutoMovieArchetypeQuadruped.ride(
      foal,
      {
        start: {
          x: stood.placement.translation.x,
          z: stood.placement.translation.z,
          heading: (Math.atan2(ahead.x, ahead.z) * 180) / Math.PI,
        },
        cruise: NURSE.speed,
        startSpeed: 0,
        endSpeed: 0,
        acceleration: 2,
        deceleration: 2,
        startFromStanding: true,
        legs: [
          { kind: "turn", radius, angle: sign * 90 },
          { kind: "turn", radius, angle: -sign * 90 },
          ...(straight > 0
            ? [{ kind: "straight" as const, length: straight }]
            : []),
          {
            kind: "turn",
            radius: NURSE.radius,
            angle: -outward * NURSE.turn,
          },
        ],
      },
      "walk",
    );
  function at(
    t: number,
  ): AutoMovieArchetypeRide.ISample<Id, Dimension> {
    return t < both ? born.at(t) : approach.at(t - both);
  }
  const walked: AutoMovieArchetypeRide.IRide<Id, Dimension> = {
    plan: born.plan,
    duration: both + approach.duration,
    instants: [
      ...born.instants,
      ...approach.instants.map(
        (instant: Instant): Instant => ({
          ...instant,
          time: instant.time + both,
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
  // It walks up with its head lowered, then reaches from that carriage up to the udder, its trajectory planned around the mare.
  const arrive: number = walked.duration + NURSE.settle;
  return AutoMovieArchetypeEquineExpression.layer(foal, walked, [
    {
      kind: "carriage",
      carriage: "doze",
      from: both,
      to: arrive,
      ease: Math.min(NURSE.ease, (arrive - both) / 4),
    },
    AutoMovieArchetypeEquineFoal.suckling(lying, {
      from: arrive,
      to: arrive + 2 * NURSE.ease + nurse.duration,
      ease: NURSE.ease,
    }),
  ]);
}

/**
 * Where a suckling foal stands, facing in at the udder: its centre's distance
 * from the udder, metres, the degrees and radius of its turn in; its walking
 * speed and its pause before reaching: authored.
 */
const NURSE: Readonly<INurseShape> = {
  out: 1.12,
  turn: 90,
  radius: 0.4,
  speed: 1,
  settle: 0.3,
  ease: 1,
};

/**
 * A suckling foal's authored place.
 */
interface INurseShape {
  /**
   * Metres out from the mare's centre line.
   */
  out: number;

  /**
   * Degrees of its last turn in, from the mare's heading.
   */
  turn: number;

  /**
   * Metres of radius of its last turn in.
   */
  radius: number;

  /**
   * Its walking speed, metres per second.
   */
  speed: number;

  /**
   * Seconds it settles before reaching.
   */
  settle: number;

  /**
   * Seconds its reach eases in and out.
   */
  ease: number;
}

/**
 * A named instant of a ride.
 */
type Instant = AutoMovieArchetypeRide.IRide<string, string>["instants"][number];
