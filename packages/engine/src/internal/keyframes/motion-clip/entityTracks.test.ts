import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { entityTracks } from "./entityTracks";

describe("entityTracks", () => {
  test("builds linear translation and rotation tracks on copied times", () => {
    const times = [0, 1];
    const keys = { node: "cart", positions: [0, 0, 0, 1, 2, 3], rotations: [0, 0, 0, 1, 0, 0, 0, 1] };
    const [translation, rotation] = entityTracks(keys, times);
    assert.deepEqual(translation, {
      channel: { kind: "node", node: "cart", path: "translation" },
      interpolation: "linear",
      times: [0, 1],
      values: [0, 0, 0, 1, 2, 3],
    });
    assert.deepEqual(rotation, {
      channel: { kind: "node", node: "cart", path: "rotation" },
      interpolation: "linear",
      times: [0, 1],
      values: [0, 0, 0, 1, 0, 0, 0, 1],
    });
    assert.notEqual(translation!.times, times);
    assert.notEqual(translation!.times, rotation!.times);
  });
});
