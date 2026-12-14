import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionTrajectory,
  IAutoMovieTransform,
  IAutoMovieVehicle,
} from "@automovie/interface";


import type { IPreparedVehicleRoll } from "../vehicleRoll";
import type { IPreparedVehicleWheels } from "../vehicleWheels-operations/IPreparedVehicleWheels";
import { prepareVehicleWheels } from "../vehicleWheels-operations/prepareVehicleWheels";
import { prepareVehicleChain } from "./prepareVehicleChain";

/** The rest transform every bone of the fixture shares. */
const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

/** The bicycle fixture's links. */
type BikeLink = "frame" | "rear" | "crank";

/** A frame with a continuous rear wheel and crank. */
const BIKE: IAutoMovieEntity<BikeLink> = {
  id: "bike",
  profile: null,
  rig: {
    id: "bike",
    bones: [
      { bone: "frame", parent: null, rest: REST, joint: { type: "fixed" } },
      {
        bone: "rear",
        parent: "frame",
        rest: REST,
        joint: { type: "continuous", axis: { x: 1, y: 0, z: 0 } },
      },
      {
        bone: "crank",
        parent: "frame",
        rest: REST,
        joint: { type: "continuous", axis: { x: 1, y: 0, z: 0 } },
      },
    ],
  },
  bodies: [],
  sites: [],
  slots: [],
  effectors: [],
};

/** A wheel that rolls 2 m per turn. */
const WHEELS: IAutoMovieVehicle.IWheel<"rear">[] = [
  { spin: "rear", radius: 1 / Math.PI },
];

/** One 1:1 gear: one crank turn per wheel turn, 2 m per crank turn. */
const CHAIN: IAutoMovieVehicle.IChain<"crank" | "rear"> = {
  crank: "crank",
  driven: "rear",
  gears: [{ chainring: 1, sprocket: 1 }],
};

/** Travel at 2 m/s along +z for 4 s. */
function state(second: number): IAutoMovieMotionTrajectory.IState {
  const travelled: number = 2 * Math.min(4, Math.max(0, second));
  return {
    distance: travelled,
    speed: 2,
    acceleration: 0,
    jerk: 0,
    progress: travelled,
    grade: 0,
    curvature: 0,
    curvatureRate: 0,
    curvatureSecond: 0,
    reverse: false,
    placement: { ...REST, translation: { x: 0, y: 0, z: travelled } },
  };
}

/** The planned straight ride. */
const TRAJECTORY: IAutoMovieMotionTrajectory.IPlan = {
  kind: "plan",
  trajectory: {
    kind: "timed",
    samples: [
      { time: 0, x: 0, z: 0 },
      { time: 4, x: 0, z: 8 },
    ],
  },
  length: 8,
  end: 4,
  peak: 2,
  instants: [],
  bends: [],
  legSpans: [],
  steps: [],
  easements: [],
  knots: [0, 4],
  profile: null,
  when: (distance: number): number => distance / 2,
  at: state,
};

/** Wheels whose driven roll counts its time and sample reads. */
function countedWheels(): {
  wheels: IPreparedVehicleWheels<BikeLink>;
  reads: { at: number; atSample: number };
} {
  const wheels = prepareVehicleWheels(BIKE, WHEELS, 0, TRAJECTORY);
  const reads = { at: 0, atSample: 0 };
  return {
    reads,
    wheels: {
      ...wheels,
      roll(link: BikeLink): IPreparedVehicleRoll {
        const roll: IPreparedVehicleRoll = wheels.roll(link);
        return {
          at: (t: number): number => {
            ++reads.at;
            return roll.at(t);
          },
          atSample: (sample) => {
            ++reads.atSample;
            return roll.atSample(sample);
          },
          rate: roll.rate,
        };
      },
    },
  };
}

describe("prepareVehicleChain", () => {
  test("locates fixed-gear pedal crossings by distance without scanning a straight for lean", () => {
    let interiors: number = 0;
    let leans: number = 0;
    const line: IAutoMovieMotionTrajectory.IPlan = {
      ...TRAJECTORY,
      trajectory: {
        start: { x: 0, z: 0, heading: 0 },
        legs: [{ kind: "straight", length: 8 }],
        cruise: 2,
        acceleration: 2,
        deceleration: 2,
        startSpeed: 2,
        endSpeed: 2,
      },
      at(t: number): IAutoMovieMotionTrajectory.IState {
        if (t > 0 && t < 4) ++interiors;
        return state(t);
      },
    };
    const wheels = prepareVehicleWheels(BIKE, WHEELS, 0, line);
    const chain = prepareVehicleChain(
      BIKE, { ...CHAIN, strike: 20 }, WHEELS, wheels, [], line, 60, (): number => {
        ++leans;
        return 0;
      },
    );
    assert.ok(!("success" in chain));
    assert.deepEqual(chain.instants.map(({ time }) => time), [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4]);
    assert.equal(interiors, 0);
    assert.equal(leans, 0);
    for (const t of [3.5, 0, 1, 3.5]) assert.ok(Math.abs(chain.crank(t) - 360 * t) <= 1e-9);
  });

  test("turns the crank one development per wheel roll and marks each top dead centre", () => {
    const { wheels } = countedWheels();
    const chain = prepareVehicleChain(BIKE, CHAIN, WHEELS, wheels, [], TRAJECTORY, 60, () => 0);
    assert.ok(!("success" in chain));
    // 8 m over a 2 m development is four turns: 1440 degrees at the end and
    // one top dead centre every half turn, the right arm up first.
    assert.ok(Math.abs(chain.crank(4) - 1440) <= 1e-9);
    assert.ok(Math.abs(chain.crank(1) - 360) <= 1e-9);
    const centres = chain.instants.filter((instant) => instant.name.endsWith("TopDeadCentre"));
    assert.equal(centres.length, 8);
    centres.forEach((instant, index) => {
      assert.equal(instant.name, index % 2 === 0 ? "rightTopDeadCentre" : "leftTopDeadCentre");
      assert.ok(Math.abs(instant.time - (index + 1) / 2) <= 1e-9);
    });
  });

  test("reads the driven wheel's distance from the caller without rereading the roll", () => {
    const { wheels, reads } = countedWheels();
    const chain = prepareVehicleChain(BIKE, CHAIN, WHEELS, wheels, [], TRAJECTORY, 60, () => 0);
    assert.ok(!("success" in chain));
    const prepared = { ...reads };
    // Repeated, reversed and shuffled seconds, each with the driven wheel's
    // signed distance as the frame's wheel spin reads it.
    const seconds: number[] = [0.25, 3.5, 1, 1, 2.75, 0.25];
    const shared: number[] = seconds.map((t) =>
      chain.crank(t, wheels.spins(wheels.sample(t, state(t)), "rear")[0]!.distance),
    );
    assert.deepEqual(reads, prepared);
    // Without a supplied distance the crank reads the roll once per sample:
    // the extra work the shared distance removes.
    const own: number[] = seconds.map((t) => chain.crank(t));
    assert.deepEqual(reads, { at: prepared.at + seconds.length, atSample: prepared.atSample });
    assert.deepEqual(shared, own);
  });
});
