import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalDisturbanceFormCapture } from "./preparePhysicalDisturbanceFormCapture";

describe("preparePhysicalDisturbanceFormCapture", () => {
  const piece = (errors: AutoMovieEnginePhysicalDisturbanceForm.IPieceError[]): AutoMovieEnginePhysicalDisturbanceForm.IPiece => ({
    start: 1,
    end: 2,
    phase: "after",
    saturated: false,
    form: { kind: "exp", start: 1, q: { x: 1, z: 0 }, r: { x: 0.5, z: 0.25 } },
    errors,
    c0: { x: 0, z: 0 },
  });
  const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-12;

  test("reads the form alone without errors", () => {
    const out = preparePhysicalDisturbanceFormCapture(piece([]), 2)(1);
    assert.deepEqual(out, { position: { x: 1.5, z: 0.25 }, velocity: { x: 1, z: 0.5 } });
  });

  test("adds each error's decaying term and its rate", () => {
    const capture = preparePhysicalDisturbanceFormCapture(
      piece([{ b: { x: 0.2, z: -0.1 }, rate: 4 }]),
      2,
    );
    const u: number = 0.3;
    const grow: number = Math.exp(2 * u);
    const decay: number = Math.exp(-4 * u);
    const out = capture(1 + u);
    assert.ok(near(out.position.x, 1 + 0.5 * grow + 0.2 * decay));
    assert.ok(near(out.position.z, 0.25 * grow - 0.1 * decay));
    assert.ok(near(out.velocity.x, 0.5 * 2 * grow - 4 * 0.2 * decay));
    assert.ok(near(out.velocity.z, 0.25 * 2 * grow + 4 * 0.1 * decay));
  });
});
