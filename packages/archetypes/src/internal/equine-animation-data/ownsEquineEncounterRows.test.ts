import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import { ownsEquineEncounterRows } from "./ownsEquineEncounterRows";

describe("ownsEquineEncounterRows", (): void => {
  test("owns the strike and the kick", (): void => {
    const hoof = { point: { x: 0, y: 0.5, z: 1 }, normal: { x: 0, y: 0, z: -1 } };
    const strike: AutoMovieArchetypeEquineStanceCue.Cue = { kind: "strike", side: "left", from: 1, entry: 0.2, hold: 0.1, exit: 0.3, ...hoof };
    const kick: AutoMovieArchetypeEquineStanceCue.Cue = { kind: "kick", from: 1, entry: 0.2, hold: 0.1, exit: 0.3, hooves: { left: hoof, right: hoof } };
    assert.equal(ownsEquineEncounterRows(strike), true);
    assert.equal(ownsEquineEncounterRows(kick), true);
  });
});
