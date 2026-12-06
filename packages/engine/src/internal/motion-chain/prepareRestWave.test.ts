import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRestWave } from "./prepareRestWave";

describe("prepareRestWave", () => {
  test("lays every link but the tail point straight back along -Z at rest", () => {
    const rest = prepareRestWave([0, 0.3, 0.7, 1.2], 2);
    assert.equal(rest.speed, 2);
    assert.equal(rest.advance, 0);
    const frames = rest.at(5);
    assert.deepEqual(
      frames.map((frame) => frame.position),
      [
        { x: 0, y: 0, z: -0 },
        { x: 0, y: 0, z: -0.3 },
        { x: 0, y: 0, z: -0.7 },
      ],
    );
    for (const frame of frames) assert.deepEqual(frame.rotation, { x: 0, y: 0, z: 0, w: 1 });
    assert.deepEqual(rest.stretch(5), [1, 1, 1]);
    assert.deepEqual(rest.rate(5), [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
    ]);
  });

  test("returns fresh frames on each read", () => {
    const rest = prepareRestWave([0, 1], 1);
    const first = rest.at(0);
    first[0]!.position.z = 9;
    assert.equal(rest.at(0)[0]!.position.z, -0);
  });
});
