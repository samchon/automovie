import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import { ownsEquineLibertyRows } from "./ownsEquineLibertyRows";

describe("ownsEquineLibertyRows", (): void => {
  const phases = { from: 1, entry: 0.5, hold: 1, exit: 0.5 };

  test("owns the bow, the kneel and the sit", (): void => {
    const cues: AutoMovieArchetypeEquineStanceCue.Cue[] = [
      { kind: "bow", side: "left", ...phases },
      { kind: "kneel", ...phases },
      { kind: "sit", ...phases },
    ];
    for (const cue of cues) assert.equal(ownsEquineLibertyRows(cue), true, cue.kind);
  });

  test("leaves a comfort row to its own planner", (): void => {
    assert.equal(ownsEquineLibertyRows({ kind: "stamp", limb: "leftFore", ...phases }), false);
  });
});
