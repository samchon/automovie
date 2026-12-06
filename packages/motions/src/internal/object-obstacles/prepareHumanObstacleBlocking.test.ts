import type {
  IAutoMovieMotionHumanObstacle,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanObstacleBlocking } from "./prepareHumanObstacleBlocking";

/** A floor point. */
function at(x: number, z: number): IAutoMovieVector3 {
  return { x, y: 0, z };
}

/** A body half a metre broad and 1.8 m tall. */
const NEED: IAutoMovieMotionHumanObstacle.INeed = { breadth: 0.5, height: 1.8 };

/** A solid wall 0.2 m thick along z = `z`, from x −2 to 2, 2.5 m tall. */
function wall(subject: string, z: number): IAutoMovieMotionHumanObstacle {
  return {
    subject,
    footprint: [at(-2, z + 0.1), at(2, z + 0.1), at(2, z - 0.1), at(-2, z - 0.1)],
    bottom: 0,
    top: 2.5,
  };
}

test("stops a path at the near face of a solid wall", () => {
  const block = prepareHumanObstacleBlocking([wall("wall", 1)], NEED)(at(0, 0), at(0, 3));
  assert.ok(block !== null);
  assert.equal(block.cause, "solid");
  assert.equal(block.subject, "wall");
  assert.ok(Math.abs(block.distance - 0.9) <= 1e-12);
  assert.ok(Math.abs(block.at.z - 0.9) <= 1e-12);
  assert.equal(block.at.x, 0);
});

test("reports the nearest of several blocking obstacles", () => {
  const block = prepareHumanObstacleBlocking(
    [wall("far", 2), wall("near", 1)],
    NEED,
  )(at(0, 0), at(0, 3));
  assert.equal(block?.subject, "near");
  assert.ok(Math.abs(block!.distance - 0.9) <= 1e-12);
});

test("blocks a tall body under a beam and passes a shorter one", () => {
  const beam: IAutoMovieMotionHumanObstacle = { ...wall("beam", 1), bottom: 2 };
  const tall = prepareHumanObstacleBlocking([beam], { ...NEED, height: 2.2 })(
    at(0, 0),
    at(0, 3),
  );
  assert.equal(tall?.cause, "headroom");
  assert.deepEqual(tall?.short, { has: 2, needs: 2.2 });
  assert.equal(prepareHumanObstacleBlocking([beam], NEED)(at(0, 0), at(0, 3)), null);
});

test("ignores an obstacle buried in the floor and a path beside the wall", () => {
  const buried: IAutoMovieMotionHumanObstacle = { ...wall("pit", 1), bottom: -1, top: 0 };
  assert.equal(prepareHumanObstacleBlocking([buried], NEED)(at(0, 0), at(0, 3)), null);
  assert.equal(
    prepareHumanObstacleBlocking([wall("wall", 1)], NEED)(at(3, 0), at(3, 3)),
    null,
  );
});
