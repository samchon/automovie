import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalDisturbanceFollowPiece } from "./preparePhysicalDisturbanceFollowPiece";
import { preparePhysicalDisturbanceFormCapture } from "./preparePhysicalDisturbanceFormCapture";
import { preparePhysicalDisturbanceFormCenter } from "./preparePhysicalDisturbanceFormCenter";

describe("preparePhysicalDisturbanceFollowPiece", () => {
  const piece: AutoMovieEnginePhysicalDisturbanceForm.IPiece = {
    start: 0,
    end: 1,
    phase: "after",
    saturated: true,
    form: { kind: "exp", start: 0, q: { x: 0.1, z: 0 }, r: { x: 0.02, z: 0.01 } },
    errors: [{ b: { x: 0.01, z: 0 }, rate: 6 }],
    c0: { x: 0, z: 0.05 },
  };
  const prepared = preparePhysicalDisturbanceFollowPiece(piece, 3);

  test("keeps the piece's fields", () => {
    assert.equal(prepared.start, 0);
    assert.equal(prepared.end, 1);
    assert.equal(prepared.saturated, true);
    assert.equal(prepared.form, piece.form);
    assert.equal(prepared.c0, piece.c0);
  });

  test("reads the piece's capture point and centre", () => {
    const capture = preparePhysicalDisturbanceFormCapture(piece, 3);
    const center = preparePhysicalDisturbanceFormCenter(piece, 3);
    for (const t of [0, 0.4, 1]) {
      assert.deepEqual(prepared.capture(t), capture(t));
      assert.deepEqual(prepared.center(t), center(t));
    }
  });
});
