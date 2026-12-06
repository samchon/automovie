import {
  AutoMovieArchetypeFrame,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeQuadruped,
  type AutoMovieArchetypeEquine,
} from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * A ride trajectory's `tailFollow` swings a horse's tail behind its hindquarters
 * instead of carrying it rigidly with them.
 *
 * The tail is one segment hanging from its dock, a uniform rod whose natural
 * frequency is `ω = sqrt(3 g / 2 L)`, so a steady acceleration `a` holds its
 * far end `a / ω² = 2 a L / 3 g` behind its rigid carriage. Its damping ratio
 * is a hanging hair collective's measured logarithmic decrement 1.47, `ζ = Λ /
 * sqrt(4 π² + Λ²)` (Bechthold et al. 2018).
 *
 * Scenarios:
 *
 * 1. Standing before the start, the following tail lies on the rigid one.
 * 2. Accelerating at 1 m/s² from standing, the far end trails the rigid one along
 *    the heading by at least half that steady lag at some sampled second;
 *    braking at 1 m/s², it swings ahead of it by more than 1 mm.
 * 3. At no sampled second does the far end pass forward of the dock in the
 *    hindquarters' frame, the plane standing for the buttocks and hind legs.
 * 4. After the stop the tail settles on the rigid one within 1 µm once its decay
 *    `e^(-ζω t)` has shrunk four tail lengths below 0.1 µm, a bound on any
 *    swing the stop leaves.
 * 5. A shuffled read order gives the tail of a fresh ride's sequential reads.
 * 6. Trotting at a constant 3 m/s, the placement never accelerates, yet the far
 *    end leaves the rigid one by more than 1 mm: the trunk's bob and the
 *    pelvis's turn drive the tail through the hindquarters' frame. A tail hung
 *    from the placement would lie on the rigid one throughout.
 */
export function test_archetype_quadruped_tail_follow(): void {
  const trajectory: AutoMovieArchetypeQuadruped.IRideTrajectory = {
    start: { x: 0, z: 0, heading: 0 },
    cruise: 1.5,
    startSpeed: 0,
    endSpeed: 0,
    acceleration: 1,
    deceleration: 1,
    startFromStanding: true,
    legs: [{ kind: "straight", length: 6 }],
  };
  const horse: ReturnType<typeof AutoMovieArchetypeHorse.create> =
    AutoMovieArchetypeHorse.create({}, 1);
  const rigid: Ride = AutoMovieArchetypeQuadruped.ride(
    horse,
    trajectory,
    "walk",
  );
  const following: Ride = AutoMovieArchetypeQuadruped.ride(
    horse,
    { ...trajectory, tailFollow: true },
    "walk",
  );
  function instant(label: string): number {
    return following.instants.find(
      (mark: { label: string }): boolean => mark.label === label,
    )!.time;
  }

  // 1. Settled before the start.
  TestValidator.predicate(
    "the standing tail lies on the rigid one",
    vclose(tail(following, 0).tip, tail(rigid, 0).tip, 1e-9),
  );

  // 2. and 3. Trailing a start, swinging forward at a halt, never past the dock.
  const length: number = AutoMovieEngineVector3.distance(
    tail(rigid, 0).dock,
    tail(rigid, 0).tip,
  );
  const lag: number = (2 * 1 * length) / (3 * 9.80665);
  function lead(seconds: number): number {
    const shown: ITail = tail(following, seconds);
    return AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(shown.tip, tail(rigid, seconds).tip),
      shown.forward,
    );
  }
  let trailing: number = Infinity;
  let ahead: number = -Infinity;
  let past: number = -Infinity;
  const depart: number = instant("depart");
  const cruise: number = instant("cruise");
  const brake: number = instant("brake");
  const stop: number = instant("stop");
  for (let k: number = 1; k <= 12; ++k) {
    const starting: number = depart + ((cruise - depart) * k) / 12;
    const halting: number = brake + ((stop + 1 - brake) * k) / 12;
    trailing = Math.min(trailing, lead(starting));
    ahead = Math.max(ahead, lead(halting));
    for (const seconds of [starting, halting]) {
      const shown: ITail = tail(following, seconds);
      past = Math.max(
        past,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(shown.tip, shown.dock),
          hindward(horse, following, seconds),
        ),
      );
    }
  }
  TestValidator.predicate(
    "the tail trails the start by half its steady lag",
    trailing <= -lag / 2,
  );
  TestValidator.predicate("the tail swings ahead at the halt", ahead > 1e-3);
  TestValidator.predicate("the tail never passes the dock", past <= 1e-9);

  // 4. Settled after the stop.
  const zeta: number = 1.47 / Math.hypot(2 * Math.PI, 1.47);
  const omega: number = Math.sqrt((3 * 9.80665) / (2 * length));
  const settled: number = stop + Math.log((4 * length) / 1e-7) / (zeta * omega);
  TestValidator.predicate(
    "the tail settles on the rigid one",
    vclose(tail(following, settled).tip, tail(rigid, settled).tip, 1e-6),
  );

  // 5. Shuffled reads.
  const shuffled: Ride = AutoMovieArchetypeQuadruped.ride(
    horse,
    { ...trajectory, tailFollow: true },
    "walk",
  );
  const order: readonly number[] = [stop, depart + 0.4, brake, depart + 0.4, 1];
  const reads: IAutoMovieVector3[] = order.map(
    (seconds: number): IAutoMovieVector3 => tail(shuffled, seconds).tip,
  );
  const fresh: Ride = AutoMovieArchetypeQuadruped.ride(
    horse,
    { ...trajectory, tailFollow: true },
    "walk",
  );
  [...order]
    .map((seconds: number, index: number): readonly [number, number] => [
      seconds,
      index,
    ])
    .sort(
      (a: readonly [number, number], b: readonly [number, number]): number =>
        a[0] - b[0],
    )
    .forEach((entry: readonly [number, number]): void => {
      TestValidator.predicate(
        `a shuffled read at ${entry[0]} s matches a sequential one`,
        vclose(reads[entry[1]]!, tail(fresh, entry[0]).tip, 0),
      );
    });

  // 6. The trunk's bob and the pelvis's turn at a constant speed.
  const steady: AutoMovieArchetypeQuadruped.IRideTrajectory = {
    start: { x: 0, z: 0, heading: 0 },
    cruise: 3,
    startSpeed: 3,
    endSpeed: 3,
    legs: [{ kind: "straight", length: 9 }],
  };
  const trot: Ride = AutoMovieArchetypeQuadruped.ride(horse, steady, "trot");
  const swung: Ride = AutoMovieArchetypeQuadruped.ride(
    horse,
    { ...steady, tailFollow: true },
    "trot",
  );
  let moved: number = 0;
  for (let k: number = 1; k <= 48; ++k) {
    const seconds: number = (3 * k) / 48 - 0.01;
    moved = Math.max(
      moved,
      AutoMovieEngineVector3.distance(
        tail(swung, seconds).tip,
        tail(trot, seconds).tip,
      ),
    );
  }
  TestValidator.predicate(
    "the trot's bob and pitch swing the tail",
    moved > 1e-3,
  );
}

/*
 * The hindquarters' forward direction in the world at a second: the ride's
 * heading turned by the hindquarters' rotation from the neutral horse.
 */
function hindward(
  horse: ReturnType<typeof AutoMovieArchetypeHorse.create>,
  ride: Ride,
  seconds: number,
): IAutoMovieVector3 {
  const sample: ReturnType<Ride["at"]> = ride.at(seconds);
  function quarters(
    parts: readonly IAutoMovieModelPart[],
  ): IAutoMovieModelPart {
    return parts.find(
      (candidate: IAutoMovieModelPart): boolean =>
        candidate.id === "hindquarters",
    )!;
  }
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.multiply(
      sample.placement.rotation,
      AutoMovieEngineQuaternion.multiply(
        quarters(sample.archetype.parts).transform!.rotation,
        AutoMovieEngineQuaternion.inverse(
          quarters(horse.parts).transform!.rotation,
        ),
      ),
    ),
    { x: 0, y: 0, z: 1 },
  );
}

/*
 * A horse's ride.
 */
type Ride = ReturnType<
  typeof AutoMovieArchetypeQuadruped.ride<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >
>;

/*
 * A tail's two ends in the world and the ride's heading.
 */
interface ITail {
  dock: IAutoMovieVector3;
  tip: IAutoMovieVector3;
  forward: IAutoMovieVector3;
}

/*
 * The tail bar's dock, the end nearer the hindquarters, and its far end at a
 * second.
 */
function tail(ride: Ride, seconds: number): ITail {
  const sample: ReturnType<Ride["at"]> = ride.at(seconds);
  function part(id: string): IAutoMovieModelPart {
    return sample.archetype.parts.find(
      (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
    )!;
  }
  const bar: IAutoMovieModelPart = part("tail");
  const height: number =
    bar.geometry.type === "primitive" &&
    (bar.geometry.shape.type === "capsule" ||
      bar.geometry.shape.type === "cylinder")
      ? bar.geometry.shape.height
      : 0;
  const half: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    bar.transform!.rotation,
    { x: 0, y: height / 2, z: 0 },
  );
  const ends: readonly IAutoMovieVector3[] = [
    AutoMovieEngineVector3.add(bar.transform!.translation, half),
    AutoMovieEngineVector3.subtract(bar.transform!.translation, half),
  ].map(
    (end: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieArchetypeFrame.point(sample.placement, end),
  );
  const hips: IAutoMovieVector3 = AutoMovieArchetypeFrame.point(
    sample.placement,
    part("hindquarters").transform!.translation,
  );
  const near: boolean =
    AutoMovieEngineVector3.distance(ends[0]!, hips) <
    AutoMovieEngineVector3.distance(ends[1]!, hips);
  return {
    dock: near ? ends[0]! : ends[1]!,
    tip: near ? ends[1]! : ends[0]!,
    forward: AutoMovieEngineQuaternion.rotateVector(sample.placement.rotation, {
      x: 0,
      y: 0,
      z: 1,
    }),
  };
}
