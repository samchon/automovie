import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePinStaticStanceTargets } from "./preparePinStaticStanceTargets";

describe("preparePinStaticStanceTargets", () => {
  const leg = { foot: "leftFoot", index: 0, height: (bones: readonly ({ worldPosition: { y: number } } | undefined)[]) => (bones[0]!.worldPosition.y <= 0.01 ? 0 : null) };
  const frames = [0.5, 0, 0.005, 0.3].map((y, i) => [{ worldPosition: { x: i, y, z: 0 } }]);
  const times = [0, 0.1, 0.2, 0.3];
  test("pins each stance run at its first grounded sample with its touchdown velocity", () => {
    const { plants, targets } = preparePinStaticStanceTargets([leg] as never, times)(frames as never);
    assert.equal(plants.length, 1);
    const plant = plants[0]!;
    assert.deepEqual([plant.start, plant.end], [0.1, 0.2]);
    assert.deepEqual(plant.position, { x: 1, y: 0, z: 0 });
    assert.ok(Math.abs(plant.touchdown!.x - 10) < 1e-12 && Math.abs(plant.touchdown!.y + 5) < 1e-12);
    assert.equal(targets[1]![0], plant.position);
    assert.equal(targets[2]![0], plant.position);
    assert.equal(targets[0]![0], undefined);
  });
  test("carries an opening target into a run that starts at the first sample, without a touchdown", () => {
    const grounded = [[{ worldPosition: { x: 0, y: 0, z: 0 } }]];
    const opening = [{ x: 9, y: 1, z: 9 }];
    const { plants } = preparePinStaticStanceTargets([leg] as never, [0])(grounded as never, opening);
    assert.deepEqual(plants, [{ foot: "leftFoot", start: 0, end: 0, position: { x: 9, y: 1, z: 9 } }]);
    assert.notEqual(plants[0]!.position, opening[0]);
  });
});
