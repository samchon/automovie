import assert from "node:assert/strict";
import type { IAutoMovieMotionHumanOperand } from "@automovie/interface";
import { test } from "vitest";

import { findHumanChainedTakeoff } from "./findHumanChainedTakeoff";

const of = (...types: IAutoMovieMotionHumanOperand["type"][]): IAutoMovieMotionHumanOperand<string>[] =>
  types.map((type) => ({ type }) as IAutoMovieMotionHumanOperand<string>);

test("a chained flight leaves from the takeoff before it, or from a takeoff it is layered over", (): void => {
  const none = (): undefined => undefined;
  // takeoff, flight, landing: the flight follows the push, the landing nothing.
  const jump = of("flightTakeoff", "flight", "flightLand");
  assert.deepEqual(findHumanChainedTakeoff(jump, 1, [0], none), { type: "group", index: 0 });
  // A bout: each flight leaves from the push just before it.
  const bout = of("flight", "flightTakeoff", "flight", "flightTakeoff", "flight");
  assert.deepEqual(findHumanChainedTakeoff(bout, 2, [0], none), { type: "group", index: 1 });
  assert.deepEqual(findHumanChainedTakeoff(bout, 4, [0], none), { type: "group", index: 3 });
  // The first flight leaves from the base push the group lies over.
  assert.deepEqual(
    findHumanChainedTakeoff(bout, 0, [2, 0], (slot) => (slot === 0 ? 5 : undefined)),
    { type: "operand", index: 5 },
  );
  // A flight after another flight, with no push between them, follows none.
  assert.equal(findHumanChainedTakeoff(of("flightTakeoff", "flight", "flight"), 2, [0], none), undefined);
  assert.equal(findHumanChainedTakeoff(of("flight"), 0, undefined, none), undefined);
});
