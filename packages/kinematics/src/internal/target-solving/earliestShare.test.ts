import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { near } from "../test/trial/near";
import { earliestShare } from "./earliestShare";

const PEAK = 0.5;
const WAY = 40;

/** Degrees within which a range counts as kept. */
const ALLOWANCE: number = 180 / Math.PI / 1000;

/** The step that is found, how far it runs on behind its target, and how many shapes were asked. */
const find = (room: number, allowance: number = ALLOWANCE, gains?: boolean) => {
  let asked: number = 0;
  const found = earliestShare(
    { shapeStep: (props) => { asked += 1; return AutoMovieKinematicsEasedStep.shape(props); } },
    PEAK, WAY, room, allowance, gains,
  );
  assert.ok(found.success);
  return { step: found.value, beyond: WAY / found.value.done - WAY, asked };
};

describe("The earliest share at which a freedom may meet its target", (): void => {
  test("it runs on as far as its room, within the allowance of a range", (): void => {
    for (const room of [0.1, 1, 10]) near(find(room).beyond, room, ALLOWANCE, `the way behind the target in a room of ${room}`);
  });

  test("without a bound it is met when the movement is fastest", (): void => {
    assert.equal(find(Infinity, 0).asked, 1);
  });

  // A movement that is fastest in its middle has gone half of its way there, so it runs on as far as it has come.
  test("one that may still gain speed takes the whole room, and what no other movement can reach without a bound", (): void => {
    const even: number = find(Infinity, 0).step.product;
    for (const room of [WAY / 2, 2 * WAY, 5 * WAY]) {
      const { step, beyond } = find(room, ALLOWANCE, true);
      near(beyond, room, ALLOWANCE, `the way behind the target in a room of ${room}`);
      assert.equal(step.product > even, room > WAY);
    }
    const { product } = find(Infinity, 0, true).step;
    assert.ok(product < 3);
    near(product, 3, 1e-5, "the product of an even gain of acceleration");
  });

  test("without any room it still arrives with a speed, which carries it no farther than the allowance", (): void => {
    const { step, beyond } = find(0);
    assert.ok(beyond <= ALLOWANCE);
    assert.ok(step.product > 0);
  });

  test("without room and allowance it is met at rest", (): void => {
    near(find(0, 0).beyond, 0, 1e-12, "the way behind the target");
  });
});
