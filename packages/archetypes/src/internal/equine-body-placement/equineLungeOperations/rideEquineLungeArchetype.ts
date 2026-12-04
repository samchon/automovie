import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeRide } from "../../../core/AutoMovieArchetypeRide";
import { AutoMovieArchetypeTrajectory } from "../../../core/AutoMovieArchetypeTrajectory";
import { AutoMovieArchetypeEquineStance } from "../../../animals/AutoMovieArchetypeEquineStance";
import type { AutoMovieArchetypeEquineStanceCue } from "../../../animals/AutoMovieArchetypeEquineStanceCue";
import { AutoMovieArchetypeQuadruped } from "../../../animals/AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedGait } from "../../../animals/AutoMovieArchetypeQuadrupedGait";
import type { AutoMovieArchetypeEquineLunge } from "../../../animals/AutoMovieArchetypeEquineLunge";

/** Plan the lunge. */
export function rideEquineLungeArchetype<Id extends string, D extends string>(
  animal: AutoMovieArchetype<
    Id,
    D | AutoMovieArchetypeQuadrupedBody.Dimension
  >,
  params: AutoMovieArchetypeEquineLunge.IParams,
): AutoMovieArchetypeRide.IRide<
  Id,
  D | AutoMovieArchetypeQuadrupedBody.Dimension
> {
  type Ride = AutoMovieArchetypeRide.IRide<
    Id,
    D | AutoMovieArchetypeQuadrupedBody.Dimension
  >;
  const { centre, radius, bearing, reins, acceleration, turn, face } = params;
  if (
    radius <= 0 ||
    acceleration <= 0 ||
    turn <= 0 ||
    face < 0 ||
    reins.length === 0 ||
    reins.some((rein: AutoMovieArchetypeEquineLunge.IRein): boolean => rein.work.length === 0)
  )
    refuse(
      animal.archetype,
      "params",
      params,
      "a lunge needs a positive radius, acceleration and turn, a nonnegative face and reins with works",
    );
  reins.forEach((rein: AutoMovieArchetypeEquineLunge.IRein, k: number): void => {
    if (k > 0 && reins[k - 1]!.side === rein.side)
      refuse(
        animal.archetype,
        `reins[${k}].side`,
        rein.side,
        "consecutive reins change sides",
      );
  });
  const species: AutoMovieArchetypeQuadruped.ISpecies =
    AutoMovieArchetypeQuadruped.species(animal);
  const withers: number | undefined = animal.dimensions.withersHeight;
  const half: number = halfTrack(animal);

  // Each work's speed, admitted against the circle.
  const speeds: number[][] = reins.map((rein: AutoMovieArchetypeEquineLunge.IRein, k: number): number[] =>
    rein.work.map((work: AutoMovieArchetypeEquineLunge.IWork, w: number): number => {
      const range: ReturnType<typeof AutoMovieArchetypeQuadrupedGait.range> =
        AutoMovieArchetypeQuadrupedGait.range(species, work.gait, withers);
      const speed: number = work.speed ?? (range.minimum + range.maximum) / 2;
      if (work.laps <= 0 || speed < range.minimum || speed > range.maximum)
        refuse(
          animal.archetype,
          `reins[${k}].work[${w}]`,
          work,
          `a work takes positive laps at a speed within the ${work.gait}'s admitted ${range.minimum} to ${range.maximum} m/s`,
        );
      const least: number = Math.max(
        speed > range.minimum
          ? (half * speed) / (speed - range.minimum)
          : Infinity,
        range.maximum > speed
          ? (half * speed) / (range.maximum - speed)
          : Infinity,
      );
      if (radius < least)
        throw new AutoMovieArchetypeRefusal({
          kind: "parameter",
          archetype: animal.archetype,
          axis: "radius",
          value: radius,
          feasible: {
            kind: "range",
            minimum: least,
            maximum: Infinity,
            unit: "m",
          },
          reason: `on a ${radius} m circle at ${speed} m/s the inside or outside hooves would leave the ${work.gait}'s admitted speeds`,
          fix: "Widen the circle, or take the work at a speed nearer the middle of its gait.",
        });
      return speed;
    }),
  );

  const segments: ISegment<
    Id,
    D | AutoMovieArchetypeQuadrupedBody.Dimension
  >[] = [];
  let start: AutoMovieArchetypeQuadruped.IRideTrajectory["start"] = {
    x: centre.x + radius * Math.sin((bearing * Math.PI) / 180),
    z: centre.z + radius * Math.cos((bearing * Math.PI) / 180),
    heading: bearing + (reins[0]!.side === "left" ? 90 : -90),
  };
  let film: number = 0;
  const faces: Instant[] = [];
  reins.forEach((rein: AutoMovieArchetypeEquineLunge.IRein, k: number): void => {
    const sign: number = rein.side === "left" ? 1 : -1;
    function arc(length: number): number {
      return (sign * length * 180) / (Math.PI * radius);
    }
    const legs: AutoMovieArchetypeQuadruped.IRideLeg[] = [];
    const marks: number[] = [];
    let speed: number = 0;
    function shift(to: number): void {
      if (to === speed) return;
      legs.push({
        kind: "turn",
        radius,
        angle: arc(Math.abs(to * to - speed * speed) / (2 * acceleration)),
      });
      marks.push(to);
      speed = to;
    }
    rein.work.forEach((work: AutoMovieArchetypeEquineLunge.IWork, w: number): void => {
      shift(speeds[k]![w]!);
      legs.push({
        kind: "turn",
        radius,
        angle: sign * 360 * work.laps,
        gait: work.gait,
      });
      marks.push(speed);
    });
    shift(0);
    const going: Ride = AutoMovieArchetypeQuadruped.ride(animal, {
      start,
      time: film,
      cruise: Math.max(...speeds[k]!),
      acceleration,
      deceleration: acceleration,
      startSpeed: 0,
      startFromStanding: true,
      leanIn: true,
      legs,
      speeds: marks,
    });
    const halt: number = going.duration;
    const last: boolean = k === reins.length - 1;
    const settle: number = turn / 4;
    const cues: AutoMovieArchetypeEquineStanceCue.ISpin[] = [
      {
        kind: "spin",
        about: "centre",
        degrees: 90 * sign,
        from: halt,
        entry: turn,
        hold: face,
        exit: settle,
      },
    ];
    if (!last)
      cues.push({
        kind: "spin",
        about: "centre",
        degrees: 90 * sign,
        from: halt + turn + face + settle,
        entry: turn,
        hold: 0,
        exit: settle,
      });
    segments.push({
      from: film,
      ride: AutoMovieArchetypeEquineStance.after(animal, going, cues),
    });
    faces.push({ time: halt + turn, label: `rein${k + 1}:face` });
    film = cues.at(-1)!.from + turn + cues.at(-1)!.hold + settle;
    if (last) return;

    // Two turns on the centre carry the root through the hooves' middle to its far side.
    const stopped: AutoMovieArchetypeRide.ISample<
      Id,
      D | AutoMovieArchetypeQuadrupedBody.Dimension
    > = going.at(halt);
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieArchetypeQuadrupedBody.LIMBS.reduce(
        (
          sum: IAutoMovieVector3,
          limb: AutoMovieArchetypeQuadrupedBody.Limb,
        ): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            sum,
            endpoint(stopped.archetype.parts, limb),
          ),
        { x: 0, y: 0, z: 0 },
      ),
      1 / AutoMovieArchetypeQuadrupedBody.LIMBS.length,
    );
    const root: IAutoMovieVector3 = AutoMovieArchetypeFrame.compose(
      stopped.placement,
      AutoMovieArchetypeFrame.upright({
        x: 2 * middle.x,
        y: 0,
        z: 2 * middle.z,
      }),
    ).translation;
    start = {
      x: root.x,
      z: root.z,
      heading: headingOf(stopped.placement) + 180,
    };
  });

  const total: number = film;
  const nextRein = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    segments.length,
    (index) => segments[index]!.from,
  );
  function find(t: number): Ride {
    return segments[Math.max(0, nextRein(t) - 1)]!.ride;
  }
  function at(
    seconds: number,
  ): AutoMovieArchetypeRide.ISample<
    Id,
    D | AutoMovieArchetypeQuadrupedBody.Dimension
  > {
    return find(seconds).at(Math.min(seconds, total));
  }
  const instants: Instant[] = segments
    .flatMap(
      (
        segment: ISegment<Id, D | AutoMovieArchetypeQuadrupedBody.Dimension>,
        k: number,
      ): Instant[] =>
        segment.ride.instants
          .filter(
            (instant: Instant): boolean =>
              instant.time >= segment.from &&
              (k === segments.length - 1 ||
                instant.time < segments[k + 1]!.from),
          )
          .map(
            (instant: Instant): Instant => ({
              ...instant,
              label: `rein${k + 1}:${instant.label}`,
            }),
          ),
    )
    .concat(faces)
    .sort((p: Instant, q: Instant): number => p.time - q.time);
  const first: Ride = segments[0]!.ride;
  return {
    plan: {
      ...first.plan,
      end: total,
      at: (seconds: number): AutoMovieArchetypeTrajectory.IState =>
        find(seconds).plan.at(seconds),
    },
    duration: total,
    instants,
    at,
    frame: (id: Id, seconds: number): IAutoMovieTransform => {
      const sample: AutoMovieArchetypeRide.ISample<
        Id,
        D | AutoMovieArchetypeQuadrupedBody.Dimension
      > = at(seconds);
      return AutoMovieArchetypeFrame.compose(
        sample.placement,
        sample.archetype.affordance(id).frame,
      );
    },
  };
}

/*
   * Half the hooves' lateral spacing at rest, metres: the fore pair's.
   */
function halfTrack<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
): number {
  return (
    Math.abs(
      endpoint(animal.parts, "leftFore").x -
        endpoint(animal.parts, "rightFore").x,
    ) / 2
  );
}

/*
   * A limb's terminal endpoint in the model's space: the far end of its last
   * bar.
   */
function endpoint(
  parts: readonly IAutoMovieModelPart[],
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
): IAutoMovieVector3 {
  const pastern: IAutoMovieModelPart = parts.find(
    (part: IAutoMovieModelPart): boolean =>
      part.id === AutoMovieArchetypeQuadrupedBody.BONES[limb][3],
  )!;
  const frame: IAutoMovieTransform = pastern.transform!;
  if (
    pastern.geometry.type !== "primitive" ||
    (pastern.geometry.shape.type !== "capsule" &&
      pastern.geometry.shape.type !== "cylinder")
  )
    throw new Error(
      `equine part ${pastern.id} is not a capsule or cylinder bar`,
    );
  const height: number = pastern.geometry.shape.height;
  return AutoMovieEngineVector3.add(
    frame.translation,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: height / 2,
      z: 0,
    }),
  );
}

/*
   * A placement's heading, degrees, 0 along +Z, positive toward +X.
   */
function headingOf(placement: IAutoMovieTransform): number {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    placement.rotation,
    { x: 0, y: 0, z: 1 },
  );
  return (Math.atan2(forward.x, forward.z) * 180) / Math.PI;
}

/*
   * A refusal of a malformed lunge.
   */
function refuse(
  archetype: string,
  axis: string,
  value: unknown,
  reason: string,
): never {
  throw new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype,
    axis,
    value,
    feasible: null,
    reason,
    fix: "Give a positive radius, acceleration and turn, reins that alternate sides, and works of positive laps within their gaits' speeds.",
  });
}

/*
 * A named instant of a ride.
 */
type Instant = AutoMovieArchetypeRide.IRide<string, string>["instants"][number];

/*
 * One rein's ride and the film second it takes over.
 */
interface ISegment<Id extends string, D extends string> {
  /*
   * The film second the rein begins.
   */
  from: number;

  /*
   * The rein's ride, its halt and turns included.
   */
  ride: AutoMovieArchetypeRide.IRide<Id, D>;
}
