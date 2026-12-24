import type { IAutoMovieResolvedStaging, IAutoMovieStagedState, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDrive } from "../test/trial/createDrive";
import { near } from "../test/trial/near";
import { withTimed } from "../test/trial/withTimed";
import { continueStaging } from "./continueStaging";

/** A state in which the box moves 2 m beside the begin, and nothing else exists. */
const stateOf = ({ bodies }: IAutoMovieResolvedStaging): IAutoMovieStagedState => ({
  bodies: bodies.map(({ id, rig }): IAutoMovieStagedState.IBody => ({
    id, rig, held: null,
    sample: id === "box"
      ? {
          type: "present", frames: Float64Array.of(3, 1, 0, 0, 0, 0, 1), velocities: Float64Array.of(1, 0, 0, 0, 90, 0),
          values: new Float64Array(rig.coordinates.length), rates: new Float64Array(rig.coordinates.length),
          loose: [], looseSpeeds: [], cells: [],
        }
      : { type: "absent" },
  })),
  relations: [],
});
/** The drive in which no body states where it begins. */
const open = (): IAutoMovieStaging => {
  const drive: IAutoMovieStaging = createDrive([]);
  return { ...drive, bodies: drive.bodies.map(({ start: _start, ...body }) => body) };
};
const readOf = (staging: IAutoMovieStaging, work: (staging: IAutoMovieResolvedStaging) => void): void => withTimed(staging, (timed) => work(timed.staging));

describe("A staging that goes on from an earlier motion", (): void => {
  test("a body without a start begins where it was, with the speeds that it had", (): void => {
    readOf(open(), (staging) => {
      const { bodies } = continueStaging(staging, stateOf(staging));
      const { start } = bodies.find(({ id }) => id === "box")!;
      assert.ok(start?.in.type === "fixed" && start.in.body === -1 && start.velocity !== null);
      near(start.place.position.x, 3, 0, "its place");
      assert.deepEqual(start.velocity, { linear: { x: 1, y: 0, z: 0 }, angular: { x: 0, y: 90, z: 0 } });
      // One that did not exist there gets nothing.
      assert.equal(bodies.find(({ id }) => id === "cart")!.start, null);
    });
  });

  test("a stated start counts, and so does another rig", (): void => {
    readOf(createDrive([]), (staging) => assert.equal(continueStaging(staging, stateOf(staging)), staging));
    readOf(open(), (staging) => {
      const state: IAutoMovieStagedState = stateOf(staging);
      const other: IAutoMovieStagedState = { ...state, bodies: state.bodies.map((body) => ({ ...body, rig: { ...body.rig, digest: "another" } })) };
      assert.equal(continueStaging(staging, other), staging);
    });
  });

  test("without an earlier motion nothing changes", (): void => {
    readOf(open(), (staging) => assert.equal(continueStaging(staging, null), staging));
  });
});
