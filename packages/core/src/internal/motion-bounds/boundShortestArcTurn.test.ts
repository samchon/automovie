import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { AutoMovieCoreRandom } from "../../random/AutoMovieCoreRandom";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import { boundShortestArcTurn } from "./boundShortestArcTurn";

describe("boundShortestArcTurn", () => {
  test("holds the turn of every sampled arc within the strays", () => {
    const random = draws();
    let bounded: number = 0;
    for (let round: number = 0; round < 300; ++round) {
      const from = direction(random);
      const to = direction(random);
      const strays: [number, number] = [
        Math.abs(random()) * 0.3,
        Math.abs(random()) * 0.3,
      ];
      const bound = boundShortestArcTurn(from, to, ...strays);
      if (bound === undefined) continue;
      ++bounded;
      const own = shortestArcBetween(from, to);
      for (let i: number = 0; i < 20; ++i) {
        const other = shortestArcBetween(
          stray(from, strays[0], random),
          stray(to, strays[1], random),
        );
        const { w } = AutoMovieCoreQuaternion.multiply(
          AutoMovieCoreQuaternion.inverse(own),
          other,
        );
        const turn: number = 2 * Math.acos(Math.min(1, Math.abs(w)));
        assert.ok(turn <= bound + 1e-7, `${turn} over ${bound}`);
      }
    }
    assert.ok(bounded > 100, `${bounded} bounded arcs`);
  });

  test("never widens as the strays shrink, and closes on no turn", () => {
    const random = draws();
    for (let round: number = 0; round < 100; ++round) {
      const from = direction(random);
      const to = direction(random);
      if (AutoMovieCoreVector3.dot(from, to) < -0.9) continue;
      let last: number = Infinity;
      for (const size of [0.2, 0.1, 0.05, 1e-3, 1e-6]) {
        const bound: number =
          boundShortestArcTurn(from, to, size, size) ?? Infinity;
        assert.ok(bound <= last, `${bound} after ${last}`);
        last = bound;
      }
      assert.ok(last < 1e-4, `${last}`);
    }
  });

  test("gives no bound where a half turn lies within the strays", () => {
    const from = { x: 1, y: 0, z: 0 };
    const near = { x: -Math.cos(0.1), y: Math.sin(0.1), z: 0 };
    assert.equal(boundShortestArcTurn(from, near, 0.06, 0.06), undefined);
    assert.notEqual(boundShortestArcTurn(from, near, 1e-4, 1e-4), undefined);
  });
});

/** A unit direction at most `most` radians from another. */
function stray(
  from: IAutoMovieVector3,
  most: number,
  random: () => number,
): IAutoMovieVector3 {
  const axis = AutoMovieCoreVector3.cross(from, direction(random));
  return AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.prepareAxisAngle(axis)(
      (random() * most * 180) / Math.PI,
    ),
    from,
  );
}

function direction(random: () => number): IAutoMovieVector3 {
  return AutoMovieCoreVector3.normalize({
    x: random(),
    y: random(),
    z: random(),
  });
}

/** Draws from -1 to 1. */
function draws(): () => number {
  const random = AutoMovieCoreRandom.createRandom("00000000000000e5");
  let index: number = 0;
  return (): number => random.float(index++) * 2 - 1;
}
