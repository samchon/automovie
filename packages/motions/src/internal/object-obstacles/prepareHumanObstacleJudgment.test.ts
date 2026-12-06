import type {
  IAutoMovieMotionHumanObstacle,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanObstacleJudgment } from "./prepareHumanObstacleJudgment";

/** A floor point. */
function at(x: number, z: number): IAutoMovieVector3 {
  return { x, y: 0, z };
}

/** A body half a metre broad and 1.8 m tall. */
const NEED: IAutoMovieMotionHumanObstacle.INeed = { breadth: 0.5, height: 1.8 };

/** A wall along z = 1 with a doorway 1 m wide and 2 m tall centred at x 0.5. */
const WALL: IAutoMovieMotionHumanObstacle = {
  subject: "wall",
  footprint: [at(-2, 1.1), at(2, 1.1), at(2, 0.9), at(-2, 0.9)],
  bottom: 0,
  top: 2.5,
  apertures: [
    {
      id: "door",
      at: { x: 0.5, y: 0, z: 1 },
      across: { x: 1, y: 0, z: 0 },
      width: 1,
      height: 2,
    },
  ],
};

test("passes a body through the opening with room on both sides", () => {
  const judged = prepareHumanObstacleJudgment(WALL, NEED);
  assert.equal(judged(at(0.5, 0), 0, 3), null);
  // At x 0.3 the path is 0.2 m off the middle: 2 (0.5 − 0.2) = 0.6 m ≥ 0.5 m.
  assert.equal(judged(at(0.3, 0), 0, 3), null);
});

test("reports the room left at the opening's edge as too narrow", () => {
  // At x 0 the path meets the door's edge: 2 (0.5 − 0.5) = 0 m of room.
  const block = prepareHumanObstacleJudgment(WALL, NEED)(at(0, 0), 0, 3);
  assert.ok(block !== null);
  assert.equal(block.cause, "narrow");
  assert.equal(block.aperture, "door");
  assert.ok(Math.abs(block.short!.has) <= 1e-12);
  assert.equal(block.short!.needs, 0.5);
});

test("reports a 2 m opening as too low for a 2.2 m body", () => {
  const block = prepareHumanObstacleJudgment(WALL, { ...NEED, height: 2.2 })(
    at(0.5, 0),
    0,
    3,
  );
  assert.ok(block !== null);
  assert.equal(block.cause, "headroom");
  assert.deepEqual(block.short, { has: 2, needs: 2.2 });
});

test("finds the wall solid away from the opening, along it, and without openings", () => {
  const judged = prepareHumanObstacleJudgment(WALL, NEED);
  assert.equal(judged(at(-1.5, 0), 0, 3)?.cause, "solid");
  // A path along the opening's width never crosses its line.
  assert.equal(judged(at(-2, 1), 4, 0)?.cause, "solid");
  const plain = prepareHumanObstacleJudgment({ ...WALL, apertures: undefined }, NEED);
  assert.equal(plain(at(0.5, 0), 0, 3)?.cause, "solid");
});
