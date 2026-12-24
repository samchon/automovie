import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStagedSamplePresent,
  IAutoMovieStagedState,
  IAutoMovieStaging,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import type { ITimed } from "./ITimed";
import { continueStaging } from "./continueStaging";
import { engageBodies } from "./engageBodies";
import { layBase } from "./layBase";
import { layJoints } from "./layJoints";
import { layRuns } from "./layRuns";
import { loopsOpened } from "./loopsOpened";
import { openedOf } from "./openedOf";
import { placeStarts } from "./placeStarts";
import { releasedMembers } from "./releasedMembers";
import { standCurve } from "./standCurve";
import { standParted } from "./standParted";
import { writeMovement } from "./writeMovement";

/** Number of the last link, which came off, and of the only coupling, which let go. */
const [OFF, LOOP] = [2, 0];
/** Two hinges whose tip is tied to the root. */
const RIG: IAutoMovieRig = {
  ...createReachRig("arm", ["y", "y"], 1, 0),
  couplings: [{ type: "loop", id: "tied", a: "tip", b: "root", hold: { x: { type: "open" }, turnY: { type: "open" } } }],
};
const STAGE: IAutoMovieStaging = (() => {
  const drive: IAutoMovieStaging = createDrive([]);
  const { start: _start, ...arm } = placeBody("arm", RIG, {}, true);
  return { ...drive, bodies: [arm, ...drive.bodies] };
})();

/** The arm stands at the origin, and its last link lies two metres beside it and slides on. */
const FRAMES: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 2, 0.5, 0, 0, 0, 0, 1);
const SPEEDS: Float64Array = Float64Array.from({ length: 18 }, (_, index) => (index === 6 * OFF ? 0.3 : 0));
const stateOf = ({ bodies }: IAutoMovieResolvedStaging, apart: Partial<IAutoMovieStagedSamplePresent>): IAutoMovieStagedState => ({
  bodies: bodies.map(({ id, rig }): IAutoMovieStagedState.IBody => ({
    id, rig, held: null,
    sample: id === "arm"
      ? { type: "present", frames: FRAMES, velocities: SPEEDS, values: Float64Array.of(10, 20), rates: Float64Array.of(0, 0), loose: [], looseSpeeds: [], cells: [], ...apart }
      : { type: "absent" },
  })),
  relations: [],
});

/** Work on the staging that goes on from the state. */
const goOn = <Value>(work: (timed: ITimed) => Value): Value =>
  withTimed(STAGE, (timed) => work({ ...timed, staging: continueStaging(timed.staging, stateOf(timed.staging, { parted: [OFF], opened: [LOOP] })) }));

describe("A thing that goes on after it came apart", (): void => {
  test("what is off and what let go is handed on, also without a loose part, and nothing where all holds", (): void => {
    goOn(({ staging }) => {
      const { loose, values } = staging.bodies[0]!.start!;
      assert.deepEqual([loose?.parted, loose?.opened, loose?.frames, loose?.velocities, [...values]], [[OFF], [LOOP], FRAMES, SPEEDS, [10, 20]]);
    });
    withTimed(STAGE, ({ staging }) => assert.equal(continueStaging(staging, stateOf(staging, {})).bodies[0]!.start!.loose, undefined));
  });

  test("the link begins where it was left, with its speed", (): void => {
    goOn(({ passes, staging }) => {
      const placed = placeStarts({ passes, staging });
      assert.ok(placed.success);
      const own: IAutoMovieResolvedPose.IBody = placed.value.bodies.find(({ body }) => body === 0)!;
      assert.deepEqual(own.parted, [{
        link: OFF, frame: { position: { x: 2, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        velocity: { linear: { x: 0.3, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
      }]);
    });
  });

  test("it lies there until something moves it, and a run takes it over from its begin on", (): void => {
    goOn(({ staging }) => {
      const interval = { start: 0, end: 4 };
      const whole = {
        body: 0, interval, holder: -1, place: standCurve("place", [0, 0, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval),
        coordinates: [null, null], still: Float64Array.of(10, 20),
      };
      const stood = standParted(staging, [whole]);
      assert.deepEqual(stood[0]!.parted!.map(({ link, place }) => [link, [...place.times], place.coefficients[0]]), [[OFF, [0, 4], 2]]);
      for (const from of [0, 1]) {
        const during = { start: from, end: 2 };
        const run = {
          ...whole, interval: during,
          parted: [{ link: OFF, place: standCurve("place", [5, 0, 0], during), attitude: standCurve("attitude", [0, 0, 0, 1], during) }],
        };
        const times: readonly number[] = from === 0 ? [0, 2, 4] : [0, 1, 2, 4];
        const joints = layJoints(stood, [{ run: { pieces: [run] } }] as unknown as Parameters<typeof layJoints>[1]);
        assert.deepEqual(joints[0]!.parted!.map(({ place }) => [...place.times]), [times]);
        // Laid once more over what has it already, it says the same.
        for (const below of [stood, joints]) {
          const laid = layRuns(below, [{ pieces: [run] }]);
          assert.deepEqual(laid.map(({ parted }) => parted!.length), laid.map(() => 1));
          assert.equal(laid.at(-1)!.parted![0]!.place.coefficients[0], 5);
          assert.equal(laid[0]!.parted![0]!.place.coefficients[0], from === 0 ? 5 : 2);
        }
      }
      assert.equal(standParted(staging, [{ ...whole, body: 1 }])[0]!.parted, undefined);
    });
  });

  test("the motion leaves what it began with to the next one", (): void => {
    goOn((timed) => {
      const base = layBase(timed);
      assert.ok(base.success);
      const written = writeMovement(timed, base.value, { name: null, loose: [] });
      assert.ok(written.success);
      const { value: state } = AutoMovieKinematicsMotionPlaying.state({ motion: written.value, second: 4, side: "left" });
      const sample = state!.bodies.find(({ id }) => id === "arm")!.sample;
      assert.ok(sample.type === "present");
      assert.deepEqual([sample.parted, sample.opened], [[OFF], [LOOP]]);
      assert.deepEqual(sample.frames.subarray(7 * OFF, 7 * OFF + 3), FRAMES.subarray(7 * OFF, 7 * OFF + 3));
    });
  });

  test("a loop that lets go is open from its second on, and is told once", (): void => {
    goOn((timed) => {
      const part = { body: 0, link: null, loose: null };
      const state = { part, places: FRAMES, speeds: SPEEDS, rest: null, memory: new Float64Array(0) };
      const at = (second: number, a: number, b: number): AutoMoviePhysicsLooseSimulation.IEvent => ({
        second, statement: -1, kind: "parted", a: { ...part, link: a }, b: { ...part, link: b },
        point: { x: 0, y: 0, z: 0 }, impulse: { x: 0, y: 0, z: 0 }, normal: null, speed: null,
      });
      const end = [{ ...state, opened: [LOOP] }];
      const read = (events: readonly AutoMoviePhysicsLooseSimulation.IEvent[], begun = [state]) => loopsOpened(timed.staging, { end, events }, begun, 3).map(({ second }) => second);
      assert.deepEqual([read([at(1, 1, 0), at(2, 0, OFF)]), read([at(1, 1, 0)]), read([]), read([], end)], [[2], [1], [3], []]);

      const whole: ITimed = { ...timed, staging: { ...timed.staging, bodies: timed.staging.bodies.map((body) => ({ ...body, start: body.start && { ...body.start, loose: undefined! } })) } };
      const base = layBase(timed);
      assert.ok(base.success);
      const written = writeMovement(whole, base.value, { name: null, loose: [{ loose: [], events: [], opened: [{ body: 0, coupling: LOOP, second: 2 }] }] });
      const openAt = (side: "left" | "right"): readonly number[] | undefined => {
        const { value } = AutoMovieKinematicsMotionPlaying.state({ motion: written.value!, second: 2, side });
        const { sample } = value!.bodies.find(({ id }) => id === "arm")!;
        return sample.type === "present" ? sample.opened : undefined;
      };
      assert.deepEqual([openAt("left"), openAt("right")], [undefined, [LOOP]]);
    });
  });

  test("a loop that let go binds no pose any more, and every other rig stays the same", (): void => {
    goOn(({ staging }) => {
      const engaged = engageBodies(staging, null, openedOf(staging, null));
      const [coupling] = engaged.bodies[0]!.rig.couplings;
      assert.ok(coupling?.type === "sum" && coupling.coordinates.length === 0);
      assert.notEqual(engaged.bodies[0]!.rig.digest, staging.bodies[0]!.rig.digest);
      assert.equal(engaged.bodies[1], staging.bodies[1]);
    });
    withTimed(STAGE, ({ staging }) => {
      assert.equal(engageBodies(staging, null, openedOf(staging, null)), staging);
      assert.deepEqual([...openedOf(staging, stateOf(staging, { opened: [LOOP] }))], [["arm", [LOOP]]]);
    });
  });

  test("a link that was on its way goes on by its mechanics, also where the rig does not leave its joint to them", (): void => {
    goOn(({ staging, schedule }) => {
      const { seconds } = schedule;
      assert.deepEqual(releasedMembers({ staging, schedule }).map(({ part, from, to, joints }) => [part, seconds[from], seconds[to], joints]), [[{ body: 0, link: null, loose: 0 }, 0, 4, ["h1"]]]);
      const still: IAutoMovieResolvedStaging = continueStaging(
        { ...staging, bodies: staging.bodies.map((body) => ({ ...body, start: null })) },
        stateOf(staging, { parted: [OFF], velocities: new Float64Array(18) }),
      );
      assert.deepEqual(releasedMembers({ staging: still, schedule }), []);
    });
  });
});
