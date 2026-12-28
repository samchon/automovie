import type {
  IAutoMovieResolvedStaging,
  IAutoMovieRigLoose,
  IAutoMovieStagedState,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDrive } from "../test/trial/createDrive";
import { near } from "../test/trial/near";
import { withTimed } from "../test/trial/withTimed";
import { continueStaging } from "./continueStaging";

/** A cord of one point. */
const LINE: IAutoMovieRigLoose = {
  type: "cord", id: "line", material: "surface", closed: false, radius: 0.01, density: 0.2, stretch: null, bend: 0, twist: 0, damping: 0.5,
  rest: Float64Array.of(0, -0.5, 0), fixed: [],
};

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
/** The path places the cart, the previous motion places the box and the crate has a start. */
const open = (): IAutoMovieStaging => {
  const drive: IAutoMovieStaging = createDrive([]);
  return { ...drive, bodies: drive.bodies.map(({ start, ...body }) => body.id === "crate" ? { ...body, start } : body) };
};
const readOf = (staging: IAutoMovieStaging, work: (staging: IAutoMovieResolvedStaging) => void): void => {
  const earlier = withTimed(createDrive([]), (timed) => stateOf(timed.staging));
  withTimed(staging, (timed) => work(timed.staging), earlier);
};

describe("A staging that goes on from an earlier motion", (): void => {
  test("matches each earlier body once even in reverse order", (): void => {
    readOf(open(), (staging) => {
      const box = staging.bodies.find(({ id }) => id === "box")!;
      const before = stateOf(staging).bodies.find(({ id }) => id === "box")!;
      const counts = [8, 16].map((count) => {
        let reads = 0;
        const bodies = Array.from({ length: count }, (_, index) => ({ ...box, id: "box" + index }));
        const next = continueStaging({ ...staging, bodies }, {
          relations: [],
          bodies: bodies.map(({ id }) => ({ ...before, get id() { ++reads; return id; } })).reverse(),
        });
        assert.ok(next.bodies.every(({ start }) => start?.place.position.x === 3));
        return reads;
      });
      assert.deepEqual(counts, [8, 16]);
    });
  });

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

  test("a body takes its loose parts over as they were, and one without any gets none", (): void => {
    readOf(open(), (staging) => {
      const loose = {
        loose: [Float32Array.of(3, 0.5, 0)],
        looseSpeeds: [Float32Array.of(0, 0, 2)],
        cells: [null],
        rest: [Float64Array.of(0, -0.6, 0)],
        memory: [{ format: "automovie.loose.v1", data: Float64Array.of(7) }],
      };
      const corded: IAutoMovieResolvedStaging = {
        ...staging,
        bodies: staging.bodies.map((body) => body.id !== "box" ? body : { ...body, rig: { ...body.rig, rig: { ...body.rig.rig, loose: [LINE] } } }),
      };
      const state: IAutoMovieStagedState = stateOf(corded);
      const moved: IAutoMovieStagedState = {
        ...state, bodies: state.bodies.map((body) => body.sample.type === "present" ? { ...body, sample: { ...body.sample, ...loose } } : body),
      };
      const next: IAutoMovieResolvedStaging = continueStaging(corded, moved);
      const box: number = next.bodies.findIndex(({ id }) => id === "box");
      assert.deepEqual(next.bodies[box]!.start!.loose, loose);
      assert.equal(continueStaging(staging, stateOf(staging)).bodies.find(({ id }) => id === "box")!.start!.loose, undefined);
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
