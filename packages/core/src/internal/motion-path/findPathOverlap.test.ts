import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { nclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreMotionPath } from "../../motion/trajectory/AutoMovieCoreMotionPath";
import { orientBox } from "../mesh-separation/orientBox";
import { identity } from "../rotation/quaternion/identity";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add } from "../vectors/vector3/add";
import { boxCorners } from "../vectors/vector3/boxCorners";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { subtract } from "../vectors/vector3/subtract";
import type { IPlacedPath } from "./IPlacedPath";
import { findPathOverlap } from "./findPathOverlap";
import { placePath } from "./placePath";
import { prepareLeafTravel } from "./prepareLeafTravel";

describe("findPathOverlap", (): void => {
  it("passes a box that touches all along a straight run and finds a sliver", (): void => {
    for (const join of ["straight", "smooth"] as const) {
      const path: IPlacedPath = place({
        points: [at(0, 0, 0), at(0, 0, 7), at(0, 0, 30)],
        join,
      });
      assert.equal(findPathOverlap(path, CAR, post(0.5, 15), TOUCH), null);
      const found = findPathOverlap(path, CAR, post(0.4999, 15), TOUCH);
      assert.ok(found !== null && nclose(found.depth, 1e-4));
      // The car is 4 m long and the post 1 m.
      assert.ok(Math.abs(found.distance - 15) < 2.5);
    }
  });

  it("finds the car's end that swings over a curve's outside", (): void => {
    // On a circle of 10 m the end of a 4 m car lies hypot(10.5, 2) m out.
    const circle: IPlacedPath = place({
      points: Array.from({ length: 24 }, (_, i): IAutoMovieVector3 => {
        const angle: number = (i * Math.PI) / 12;
        return at(10 * Math.cos(angle), 0, 10 * Math.sin(angle));
      }),
      closed: true,
    });
    const outer: number = Math.hypot(10.5, 2);
    assert.equal(
      findPathOverlap(circle, CAR, post(outer + 0.02, 0), TOUCH),
      null,
    );
    const found = findPathOverlap(circle, CAR, post(outer - 0.2, 0), TOUCH);
    assert.ok(found !== null && found.depth < 0.25);
    // The middle of its side passes the same post freely.
    const short = { min: at(-0.5, 0, -0.1), max: at(0.5, 1, 0.1) };
    assert.equal(findPathOverlap(circle, short, post(10.6, 0), TOUCH), null);
  });

  it("never moves a carried point farther than its bound", (): void => {
    const path: IPlacedPath = place({
      points: [at(0, 0, 0), at(6, 3, 4), at(10, 1, -3), at(2, -2, -6)],
      closed: true,
      tilt: [0, 60, -30, 10],
    });
    const corners: IAutoMovieVector3[] = boxCorners(CAR.min, CAR.max);
    const lever: number = Math.max(...corners.map(length));
    for (const { leaf, sample } of path.placed) {
      const travel = prepareLeafTravel(path, leaf);
      const cubic = path.bake.cubics[leaf.segment]!;
      const read = (u: number): IAutoMovieVector3[] => {
        const { point, rotation } = sample(
          u,
          leaf.from + cubic.length(leaf.low, u),
        );
        return corners.map((corner) =>
          add(point, rotateVector(rotation, corner)),
        );
      };
      const middle: number = (leaf.low + leaf.high) / 2;
      const half: number = (leaf.high - leaf.low) / 2;
      const from: IAutoMovieVector3[] = read(middle);
      for (const axis of [at(1, 0, 0), at(0, 1, 0), at(0, 0, 1)])
        for (const share of [-1, -0.5, 0.5, 1]) {
          const reach: number = half * Math.abs(share);
          const bound: number = travel(middle, reach, axis, lever);
          for (const [i, to] of read(middle + half * share).entries())
            assert.ok(
              Math.abs(dot(subtract(to, from[i]!), axis)) <= bound + 1e-12,
            );
        }
    }
  });
});

const TOUCH: number = 1e-9;

/** A car 1 m wide, 1 m high and 4 m long. */
const CAR = { min: at(-0.5, 0, -2), max: at(0.5, 1, 2) };

function at(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

/** A post whose near face stands at `x`, 1 m wide about `z`. */
function post(x: number, z: number): ReturnType<typeof orientBox> {
  return orientBox(
    { min: at(0, 0, -0.5), max: at(1, 1, 0.5) },
    at(x, 0, z),
    identity(),
  );
}

function place(props: AutoMovieCoreMotionPath.IProps): IPlacedPath {
  const placed = placePath(props);
  assert.ok(placed.success);
  return placed.value;
}
