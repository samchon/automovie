import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareGazeChainJoints } from "./prepareGazeChainJoints";

describe("prepareGazeChainJoints", (): void => {
  test("turns the head alone without a rig", (): void => {
    assert.deepEqual(prepareGazeChainJoints(null)(20, -30), [
      { bone: "head", flexion: 20, abduction: null, twist: -30 },
    ]);
  });

  test("turns the head alone when the head does not hang from the neck", (): void => {
    const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
    const rest = { translation: { x: 0, y: 0.1, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } };
    const rig = {
      id: "rig",
      bones: [
        { bone: "neck" as const, parent: null, rest, constraint: null },
        { bone: "head" as const, parent: null, rest, constraint: null },
      ],
    };
    assert.deepEqual(prepareGazeChainJoints(rig)(10, 5), [
      { bone: "head", flexion: 10, abduction: null, twist: 5 },
    ]);
  });
});
