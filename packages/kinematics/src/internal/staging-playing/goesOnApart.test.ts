import type {
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStagedSamplePresent,
  IAutoMovieStagedState,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { continueStaging } from "./continueStaging";
import { engageBodies } from "./engageBodies";
import { openedOf } from "./openedOf";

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

function withArm<Value>(work: (timed: AutoMovieKinematicsStepPlaying.ITimed) => Value): Value {
  const previous = { ...STAGE, bodies: [placeBody("arm", RIG, {}, true), ...STAGE.bodies.slice(1)] };
  const earlier = withTimed(previous, ({ staging }) => stateOf(staging, {}));
  return withTimed(STAGE, work, earlier);
}

/** Work on the staging that goes on from the state. */
const goOn = <Value>(work: (timed: AutoMovieKinematicsStepPlaying.ITimed) => Value): Value =>
  withArm((timed) => work({ ...timed, staging: continueStaging(timed.staging, stateOf(timed.staging, { parted: [OFF], opened: [LOOP] })) }));

describe("A thing that goes on after it came apart", (): void => {
  test("what is off and what let go is handed on, also without a loose part, and nothing where all holds", (): void => {
    goOn(({ staging }) => {
      const { loose, values } = staging.bodies[0]!.start!;
      assert.deepEqual([loose?.parted, loose?.opened, loose?.frames, loose?.velocities, [...values]], [[OFF], [LOOP], FRAMES, SPEEDS, [10, 20]]);
    });
    withArm(({ staging }) => assert.equal(continueStaging(staging, stateOf(staging, {})).bodies[0]!.start!.loose, undefined));
  });

  test("a loop that let go binds no pose any more, and every other rig stays the same", (): void => {
    goOn(({ staging }) => {
      const engaged = engageBodies(staging, null, openedOf(staging, null));
      const [coupling] = engaged.bodies[0]!.rig.couplings;
      assert.ok(coupling?.type === "sum" && coupling.coordinates.length === 0);
      assert.notEqual(engaged.bodies[0]!.rig.digest, staging.bodies[0]!.rig.digest);
      assert.equal(engaged.bodies[1], staging.bodies[1]);
    });
    withArm(({ staging }) => {
      assert.equal(engageBodies(staging, null, openedOf(staging, null)), staging);
      assert.deepEqual([...openedOf(staging, stateOf(staging, { opened: [LOOP] }))], [["arm", [LOOP]]]);
    });
  });
});
