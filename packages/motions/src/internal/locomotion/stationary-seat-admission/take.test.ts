import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { before, describe, test } from "node:test";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { results } from "../stationary-seat-admission-2/results";
import type { IHandover } from "./IHandover";
import type { IInputs } from "./IInputs";
import type { IPath } from "./IPath";
import type { Results } from "./Results";
import { handover } from "./handover";
import { release } from "./release";
import { take } from "./take";

/** A seated lowering over 1.5 s with one ground support. */
const INPUTS = (tempo?: number): IInputs => ({
  clock: { descent: 0.25, contact: 1, duration: 1.5, stretches: true, tempo },
  lowering: {
    start: { x: 0, y: 0.9, z: 0 },
    goal: { x: 0, y: 0.5, z: -0.125 },
    feet: { left: { x: 0.1, y: 0, z: 0.25 }, right: { x: -0.1, y: 0, z: 0.25 } },
    crossing: { x: 0, y: 0.75, z: 0 },
    crossed: false,
    yaw: 0,
    turn: 0.5,
    peak: 0.75,
    final: { pitch: 5, joints: {} },
  },
  supports: [{ kind: "ground" }],
  armrests: { yaw: 0, left: undefined, right: undefined },
  pose: { skeleton: "humanoid", root: null, joints: [] },
  palm: { yaw: 0, pitch: 0, roll: 0, joints: {} },
});

/** An admitted path; its trajectories are only carried, never read. */
const CARRIED: IAutoMovieMotionHumanArmTrajectory.Played = () => assert.fail("a lent path is not read by its handover");
const PATH = (hanging: boolean): IPath => ({ hanging, arms: { left: CARRIED, right: CARRIED } });

/** One preparation's handover as the pace loop builds it, borrowing `previous`. */
const prepared = (previous: Results | undefined): IHandover & IAutoMovieMotionHumanActionContext.IHandover => {
  let ordinal: number = 0;
  return { ...handover(previous), warm: [], last: [], next: () => ordinal++ };
};

let body: IAutoMovieMotionHumanBody;
before(async () => {
  body = await humanFixtureBody("m-average");
});

describe("take", () => {
  test("replays each command's path into the next preparation only for the same body and inputs", () => {
    const first = prepared(undefined);
    const paths: IPath[] = [PATH(false), PATH(true)];
    for (const path of paths) {
      const stage = take(first)!(body, INPUTS());
      assert.equal(stage?.earlier, undefined);
      stage!.remember(path);
    }
    const lent: Results | undefined = results(first);
    // Each command keeps its ordinal: the second reads the second path.
    const second = prepared(lent);
    assert.equal(take(second)!(body, INPUTS())?.earlier, paths[0]);
    assert.equal(take(second)!(body, INPUTS())?.earlier, paths[1]);
    // Another tempo or another body is another admission.
    assert.equal(take(prepared(lent))!(body, INPUTS(1.25))?.earlier, undefined);
    assert.equal(take(prepared(lent))!({ ...body }, INPUTS())?.earlier, undefined);
  });

  test("lends nothing once released", () => {
    const first = prepared(undefined);
    take(first)!(body, INPUTS())!.remember(PATH(false));
    const second = prepared(results(first));
    release(second);
    assert.equal(take(second)!(body, INPUTS())?.earlier, undefined);
  });

  test("reads no earlier admission from a handover the pace loop did not build", () => {
    let ordinal: number = 0;
    const foreign: IAutoMovieMotionHumanActionContext.IHandover = { warm: [], last: [], next: () => ordinal++ };
    assert.equal(take(undefined), undefined);
    assert.equal(take(foreign)!(body, INPUTS())?.earlier, undefined);
  });
});
