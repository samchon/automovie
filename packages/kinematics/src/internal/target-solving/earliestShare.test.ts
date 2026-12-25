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
const find = (room: number, allowance: number = ALLOWANCE) => {
  let asked: number = 0;
  const found = earliestShare(
    { shapeStep: (props) => { asked += 1; return AutoMovieKinematicsEasedStep.shape(props); } },
    PEAK, WAY, room, allowance,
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

  test("without any room it still arrives with a speed, which carries it no farther than the allowance", (): void => {
    const { step, beyond } = find(0);
    assert.ok(beyond <= ALLOWANCE);
    assert.ok(step.product > 0);
  });

  test("without room and allowance it is met at rest", (): void => {
    near(find(0, 0).beyond, 0, 1e-12, "the way behind the target");
  });
});
