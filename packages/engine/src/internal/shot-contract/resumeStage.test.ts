import type { IAutoMovieBeatEndActorState, IAutoMovieStage } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resumeStage } from "./resumeStage";

const stage = {
  actors: [
    { node: "a", position: { x: 0, y: 0, z: 0 }, facingDeg: 0 },
    { node: "b", position: { x: 1, y: 0, z: 1 }, facingDeg: 10 },
  ],
} as unknown as IAutoMovieStage;

describe("resumeStage", (): void => {
  test("places a prior actor at its end translation and heading, mount included", (): void => {
    const mount = { prop: "horse", seat: "saddle" };
    const prior = new Map([
      ["a", { transform: { translation: { x: 2, y: 0, z: 3 } }, facing: { x: 0, y: 0, z: -1 }, mount } as unknown as IAutoMovieBeatEndActorState],
    ]);
    const [a, b] = resumeStage(stage, prior).actors;
    assert.deepEqual(a!.position, { x: 2, y: 0, z: 3 });
    // atan2(0, −1) is 180°.
    assert.equal(a!.facingDeg, 180);
    assert.deepEqual(a!.attach, mount);
    assert.notEqual(a!.attach, mount);
    assert.equal(b, stage.actors[1]);
  });

  test("an unmounted prior actor has no attachment", (): void => {
    const prior = new Map([
      ["a", { transform: { translation: { x: 0, y: 0, z: 0 } }, facing: { x: 0, y: 0, z: 1 }, mount: null } as unknown as IAutoMovieBeatEndActorState],
    ]);
    const [a] = resumeStage(stage, prior).actors;
    assert.equal(a!.attach, undefined);
    assert.equal(a!.facingDeg, 0);
  });
});
