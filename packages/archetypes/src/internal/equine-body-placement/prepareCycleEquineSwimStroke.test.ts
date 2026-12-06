import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCycleEquineSwimStroke } from "./prepareCycleEquineSwimStroke";

const LINEAR = (u: number): number => u;

describe("prepareCycleEquineSwimStroke", (): void => {
  const joint = { flexion: 60, extension: 150, flexed: 0.7, extended: 0.2 };
  const cycle = prepareCycleEquineSwimStroke(joint, LINEAR);

  test("holds the extension and flexion at their events", (): void => {
    assert.ok(nclose(cycle(0.2), 150, 1e-12));
    assert.ok(nclose(cycle(0.7), 60, 1e-12));
  });

  test("blends by the share between the events in both directions", (): void => {
    // Half way from extension (0.2) to flexion (0.7), then half way back over the wrapped half cycle.
    assert.ok(nclose(cycle(0.45), 105, 1e-12));
    assert.ok(nclose(cycle(0.95), 105, 1e-12));
  });

  test("wraps the phase and the event order", (): void => {
    assert.ok(nclose(cycle(1.45), cycle(0.45), 1e-12));
    const wrapped = prepareCycleEquineSwimStroke({ flexion: 0, extension: 100, flexed: 0.1, extended: 0.6 }, LINEAR);
    // From extension at 0.6 the flexion comes half a cycle later, at 0.1.
    assert.ok(nclose(wrapped(0.85), 50, 1e-12));
    assert.ok(nclose(wrapped(0.1), 0, 1e-12));
  });
});
