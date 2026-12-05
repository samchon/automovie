import { assert, test } from "../../../../../../test/src/support/unit";
import { HUMAN_TRUNK_TAPES_STEPS } from "./HUMAN_TRUNK_TAPES_STEPS";
import { humanTrunkTapesSolve } from "./humanTrunkTapesSolve";

test("Trunk tape solve finds the half width whose girth reads the tape", () => {
  // An ellipse of half depth 100 and half width w, girth by Ramanujan.
  const girth = (w: number): number =>
    Math.PI * (3 * (w + 100) - Math.sqrt((3 * w + 100) * (w + 300)));
  const tape: number = girth(140);
  const w: number = humanTrunkTapesSolve(tape, girth, 120);
  // The bracket [0.3, 2.5] guess halves STEPS times.
  assert.ok(Math.abs(w - 140) <= (2.2 * 120) / 2 ** HUMAN_TRUNK_TAPES_STEPS);
});

test("Trunk tape solve holds an unreachable tape at its bracket's ends", () => {
  const girth = (w: number): number => 4 * w;
  assert.ok(Math.abs(humanTrunkTapesSolve(1, girth, 100) - 30) < 1e-6);
  assert.ok(Math.abs(humanTrunkTapesSolve(1e6, girth, 100) - 250) < 1e-6);
});

test("Trunk tape solve reads the girth exactly its step count of times", () => {
  let reads: number = 0;
  humanTrunkTapesSolve(400, (w: number): number => (reads++, 4 * w), 90);
  assert.equal(reads, HUMAN_TRUNK_TAPES_STEPS);
});
