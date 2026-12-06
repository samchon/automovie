import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePart } from "./preparePart";

describe("preparePart", (): void => {
  test("pads an envelope by 32 single-precision ulps of its largest coordinate", (): void => {
    const part = { id: "a", geometry: { kind: "envelope" as const, bounds: { min: { x: -4, y: 0, z: 0 }, max: { x: 1, y: 2, z: 3 } } } };
    const prepared = preparePart(part);
    assert.ok(prepared !== null);
    const margin: number = 32 * 2 ** -23 * 4;
    assert.equal(prepared.margin, margin);
    assert.equal(prepared.shape, null);
    assert.strictEqual(prepared.source, part);
    assert.deepEqual(prepared.bounds, {
      min: { x: -4 - margin, y: -margin, z: -margin },
      max: { x: 1 + margin, y: 2 + margin, z: 3 + margin },
    });
  });

  test("uses a unit floor for the margin near the origin", (): void => {
    const prepared = preparePart({ id: "a", geometry: { kind: "envelope", bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 0.5, y: 0.5, z: 0.5 } } } });
    assert.equal(prepared?.margin, 2 ** -18);
  });

  test("rejects absent geometry and an inverted envelope", (): void => {
    assert.equal(preparePart({ id: "a", geometry: null }), null);
    assert.equal(
      preparePart({ id: "a", geometry: { kind: "envelope", bounds: { min: { x: 1, y: 0, z: 0 }, max: { x: 0, y: 1, z: 1 } } } }),
      null,
    );
  });
});
