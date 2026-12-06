import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepare } from "./prepare";

describe("prepare", () => {
  test("hands finish the placement, plane, live ground and copied contacts", () => {
    const contacts = [{ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }];
    const seen: unknown[] = [];
    const read = prepare({ contacts }, (placement, plane, ground, used) => {
      seen.push(ground, used);
      return { placement, plane };
    });
    contacts[0]!.x = 100;
    const ground = { height: (): number => 1 };
    const fit = read({ translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } }, ground);
    assert.ok(fit.success);
    if (!fit.success) return;
    assert.equal(seen[0], ground);
    assert.deepEqual(seen[1], [{ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }]);
    assert.deepEqual(fit.value.plane.point, { x: 1, y: 1, z: 0 });
  });
  test("defers a subnormal centroid's division until after the live scale", () => {
    const tiny: number = 2 ** -1074;
    const read = prepare({ contacts: [{ x: tiny, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }] }, (placement) => placement);
    const fit = read({ translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 2 ** 1000, y: 1, z: 1 } });
    assert.ok(fit.success);
    if (!fit.success) return;
    // The ground point sits at 2^-75; an early division would round the centroid to 0 or 2^-74.
    assert.equal(fit.value.translation.x, 0);
  });
});
