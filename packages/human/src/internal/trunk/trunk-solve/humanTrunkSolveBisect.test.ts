import { assert, test } from "../../../../../../test/src/support/unit";
import { HUMAN_TRUNK_SOLVE_STEPS } from "./HUMAN_TRUNK_SOLVE_STEPS";
import { humanTrunkSolveBisect } from "./humanTrunkSolveBisect";

test("Trunk bisection finds a rising root within its step budget", () => {
  const x: number = humanTrunkSolveBisect(0, 100, (t: number): number => t * t - 2000, 1);
  assert.ok(Math.abs(x - Math.sqrt(2000)) <= 100 / 2 ** (HUMAN_TRUNK_SOLVE_STEPS + 1));
});

test("Trunk bisection finds a falling root with its sign", () => {
  const x: number = humanTrunkSolveBisect(0, 10, (t: number): number => 3 - t, -1);
  assert.ok(Math.abs(x - 3) <= 10 / 2 ** (HUMAN_TRUNK_SOLVE_STEPS + 1));
});

test("Trunk bisection reads its result last", () => {
  const read: number[] = [];
  const x: number = humanTrunkSolveBisect(0, 1, (t: number): number => (read.push(t), t - 0.3), 1);
  assert.equal(read.length, HUMAN_TRUNK_SOLVE_STEPS + 1);
  assert.equal(read.at(-1), x);
});

test("Trunk bisection holds an end when the function does not cross", () => {
  const x: number = humanTrunkSolveBisect(2, 6, (): number => -1, 1);
  assert.ok(Math.abs(x - 6) <= 4 / 2 ** (HUMAN_TRUNK_SOLVE_STEPS + 1));
});
