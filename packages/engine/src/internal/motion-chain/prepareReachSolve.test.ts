import type { IAutoMovieMotionChainCcd, IAutoMovieMotionChainFabrik, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCcd } from "./prepareCcd";
import { prepareFabrik } from "./prepareFabrik";
import { prepareLink } from "./prepareLink";
import { prepareReacher } from "./prepareReacher";
import { prepareReachSolve } from "./prepareReachSolve";
import { prepareSegments } from "./prepareSegments";
import { prepareSingle } from "./prepareSingle";
import { prepareTwoBone } from "./prepareTwoBone";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const parent = { position: origin, rotation: identity };
const FABRIK: IAutoMovieMotionChainFabrik = { type: "fabrik", iterations: 8, tolerance: 1e-6 };
const CCD: IAutoMovieMotionChainCcd = { type: "ccd", iterations: 8, tolerance: 1e-6 };

function reacher(count: number) {
  const links = Array.from({ length: count }, (_, i) =>
    prepareLink({ link: `l${i}`, rest: { position: { x: 0, y: i === 0 ? 0 : -1, z: 0 }, rotation: identity }, limit: { type: "free" } }),
  );
  return prepareReacher(links, prepareSegments(links, { x: 0, y: -1, z: 0 }));
}

describe("prepareReachSolve", () => {
  const goal = { parent, target: { x: 1, y: -1, z: 0 }, pole: { x: 1, y: 0, z: 0 } };

  test("solves a one-link chain by its closed form whatever the solver", () => {
    const one = reacher(1);
    const want = prepareSingle(one)(goal, [identity]);
    for (const solver of [FABRIK, CCD, { type: "twoBone" } as const])
      assert.deepEqual(prepareReachSolve(one, solver)(goal, [identity]), want, solver.type);
  });

  test("dispatches a longer chain to the solver it names", () => {
    const two = reacher(2);
    const start = [identity, identity];
    assert.deepEqual(prepareReachSolve(two, { type: "twoBone" })(goal, start), prepareTwoBone(two)(goal, start));
    assert.deepEqual(prepareReachSolve(two, FABRIK)(goal, start), prepareFabrik(two, FABRIK)(goal, start));
    assert.deepEqual(prepareReachSolve(two, CCD)(goal, start), prepareCcd(two, CCD)(goal, start));
  });
});
