import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { placeStarts } from "../frame-moving/placeStarts";
import { createDrive } from "../test/trial/createDrive";
import { near } from "../test/trial/near";
import { withTimed } from "../test/trial/withTimed";
import { inertiaOf } from "./inertiaOf";

const [CART, BOX] = [0, 2];

/** Of a cube of 2 kg with sides of 0.2 m about its own centre, kg m squared. */
const CUBE: number = (2 * 0.2 * 0.2) / 6;

/** The inertia of some bodies of the drive as they begin, seen from the cart. */
const read = (bodies: readonly number[], turn: (one: IAutoMovieResolvedPose.IBody) => IAutoMovieResolvedPose.IBody = (one) => one): readonly number[] =>
  withTimed(createDrive([]), ({ passes, staging }) => {
    const starts: IAutoMovieResolvedPose = valueOf(placeStarts({ passes, staging }));
    return [...valueOf(inertiaOf(passes, staging, { bodies: starts.bodies.filter(({ body }) => bodies.includes(body)).map(turn) }, CART))];
  });

const compare = (actual: readonly number[], expected: readonly number[]): void => {
  assert.equal(actual.length, expected.length);
  expected.forEach((one, index) => near(actual[index]!, one, 1e-12, `number ${index}`));
};

describe("The inertia of what flies as one stiff thing", (): void => {
  test("a cube has the same about every axis", (): void => {
    compare(read([CART]), [CUBE, CUBE, CUBE, 0, 0, 0]);
  });

  test("two cubes side by side have it about the middle between them", (): void => {
    const apart: number = 2 * 2 * 0.5 * 0.5;
    compare(read([CART, BOX]), [2 * CUBE, 2 * CUBE + apart, 2 * CUBE + apart, 0, 0, 0]);
  });

  test("each body is swept once for all three axes", (): void => {
    withTimed(createDrive([]), ({ passes, staging }) => {
      const pose: IAutoMovieResolvedPose = valueOf(placeStarts({ passes, staging }));
      const swept: number[] = [];
      const counting: Pick<typeof passes, "sweepTree"> = {
        sweepTree: (asked) => {
          assert.equal(asked.want.mass, "inertia");
          swept.push(asked.pose.body);
          return passes.sweepTree(asked);
        },
      };
      valueOf(inertiaOf(counting, staging, pose, CART));
      assert.deepEqual(swept, pose.bodies.map(({ body }) => body));
    });
  });

  test("it is told in the axes of the root, however that is turned", (): void => {
    const half: number = Math.SQRT1_2;
    const quarter = { x: 0, y: half, z: 0, w: half };
    // The whole is turned about the root, so in its axes nothing has changed.
    compare(
      read([CART, BOX], (one) => ({
        ...one,
        root: {
          position: AutoMovieGeometryQuaternion.rotateVector(quarter, one.root.position),
          rotation: AutoMovieGeometryQuaternion.multiply(quarter, one.root.rotation),
        },
      })),
      read([CART, BOX]),
    );
  });
});

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}
