import type { IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createBlockRig } from "../test/trial/createBlockRig";
import { solvePose } from "./solvePose";

describe("The places of common masses in a pose", (): void => {
  const half = { x: 0.1, y: 0.1, z: 0.1 };
  const block = (id: string, side: number) => createBlockRig({
    id, half, mass: 1, sites: [{ id: "hand", frame: { ...TRIAL_ORIGIN, position: { x: side * 0.5, y: 0, z: 0 } } }],
  });
  const joins: IAutoMovieStagingStatement = {
    type: "relation", id: "joins", during: { type: "interval", from: { type: "instant", id: "start" }, to: null }, meet: "frames",
    a: { type: "body", body: "one", frame: "hand" }, b: { type: "body", body: "other", frame: "hand" }, hold: {},
  };
  const stated: stateBodies.IStated = stateBodies({
    bodies: [{ rig: block("one", 1) }, { rig: block("other", -1), place: { ...TRIAL_ORIGIN, position: { x: 1, y: 0, z: 0 } } }],
    statements: [joins],
  });
  /** Borders for the mass of some bodies only, whatever these hold on to. */
  const solve = (bodies: readonly number[], most: number): AutoMovieKinematicsPoseSolve.ISolved => acceptStaged(solvePose(askPose(stated, {
    masses: [{ bodies: Int32Array.from(bodies), centre: [null, null, null], velocity: null, edges: [{ normal: { x: 1, y: 0, z: 0 }, most }], rank: 1 }],
  })));

  test("a body within its own borders stays there while it holds another one outside of them", (): void => {
    const { answers, pose, rounds } = solve([0], 0.1);
    assert.ok(answers.every(({ outcome }) => outcome.type === "met"));
    assert.deepEqual(pose.bodies.map(({ root }) => root.position.x), [0, 1]);
    assert.equal(rounds, 0);
  });

  test("both bodies go back when their common mass has the border", (): void => {
    const { answers, pose } = solve([0, 1], 0.1);
    assert.ok(answers.every(({ outcome }) => outcome.type === "met"));
    const [one, other] = pose.bodies.map(({ root }) => root.position.x);
    assert.ok((one! + other!) / 2 <= 0.1 + stated.staging.staging.tolerance.distance, `${one} and ${other}`);
  });
});
