import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { modelState } from "../model-runtime/modelState";
import { identity } from "../rigid-transforms/transform/identity";
import { sweepPieces } from "./sweepPieces";

test("an affine table keeps both sides of a narrow peak next to an endpoint", () => {
  const joints = ["drive", "plate"].map((id): IAutoMovieModelProducts.IJoint => ({
    id, kind: "slider", parent: null, rest: identity(), parts: [],
    axes: [{ channel: "slide", direction: { x: 1, y: 0, z: 0 }, unit: "m", range: null }],
  }));
  const width = 2 ** -44;
  const laws: readonly IJointLaw[] = [{
    id: "plate", reversible: false, terms: [{ type: "table", id: "drive", table: [
      { leader: 0, follower: 0 }, { leader: width, follower: 1 },
      { leader: 2 * width, follower: 0 }, { leader: 1, follower: 0 },
    ] }],
  }];
  const read = modelState({ joints, laws });
  const from = read({ drive: [0] });
  const to = read({ drive: [1] });
  for (const reverse of [false, true]) {
    const rows = sweepPieces({ joints, laws }, reverse ? to : from, reverse ? from : to, read);
    const values = rows.map(({ phase, state }) => [phase, state.plate![0]]);
    assert.deepEqual(values, reverse
      ? [[0, 0], [1 - 2 * width, 0], [1 - width, 1], [1, 0]]
      : [[0, 0], [width, 1], [2 * width, 0], [1, 0]]);
  }
});

test("a downstream table follows both crossings of a product between equal endpoints", () => {
  const joints = ["plate", "product", "support", "a", "b"].map((id): IAutoMovieModelProducts.IJoint => ({
    id, kind: "slider", parent: null, rest: identity(), parts: [],
    axes: [{ channel: "slide", direction: { x: 1, y: 0, z: 0 }, unit: "m", range: null }],
  }));
  const laws: readonly IJointLaw[] = [
    { id: "plate", reversible: false, terms: [{ type: "table", id: "product", table: [
      { leader: 0, follower: 0 }, { leader: 3 / 16, follower: 0 }, { leader: 1 / 4, follower: 1 },
    ] }] },
    { id: "product", reversible: false, terms: [{ type: "ratio", ratio: 1, id: "a", times: "b" }] },
    { id: "support", reversible: false, terms: [{ type: "table", id: "a", table: [
      { leader: 0, follower: 0 }, { leader: 1, follower: 0 }, { leader: 2, follower: 1 },
    ] }] },
  ];
  const read = modelState({ joints, laws });
  const start = read({ a: [0], b: [1] });
  const end = read({ a: [1], b: [0] });
  let evaluations = 0;
  const moments = sweepPieces({ joints, laws }, start, end, (input, tell) => {
    ++evaluations;
    return read(input, tell);
  });
  assert.equal(evaluations, 0);
  const motion = moments[0]!.motion;
  assert.ok(motion);
  // t(1-t) reaches 3/16 at 1/4 and 3/4. Just inside either
  // crossing the table slope is 16 and the product speed approaches 1/2.
  assert.ok(motion.rates.get("plate")! >= 8);
  assert.ok(motion.rates.get("product")! >= 1);
  assert.equal(motion.rates.get("support"), 0);
  for (const [phase, height] of [[3 / 4, 0], [1 / 2, 1], [1 / 4, 0], [3 / 8, 3 / 4]] as const)
    assert.equal(motion.at(phase).plate![0], height);
  assert.equal(evaluations, 4);
});
