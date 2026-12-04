import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { prepareXpbdArticulationFactor } from "./prepareXpbdArticulationFactor";
import { prepareXpbdArticulationPropagation } from "./prepareXpbdArticulationPropagation";
import { readXpbdArticulationPointChange } from "./readXpbdArticulationPointChange";
import { readXpbdSpatialInertia } from "./readXpbdSpatialInertia";

describe("readXpbdSpatialInertia", () => {
  it("puts the centre offset into both moment and force blocks", () => {
    const body: AutoMovieEngineXpbdBody = bodyAt({ x: 1, y: 2, z: 3 });
    body.setMass(2, ORIGIN, { x: 3, y: 4, z: 5 }, ROTATION);

    // Parallel-axis inertia with m = 2 and c = (1, 2, 3), plus the
    // moment of a unit force about the same origin in the off-diagonal blocks.
    assert.deepEqual(readXpbdSpatialInertia(body, ORIGIN), [
      [29, -4, -6, 0, -6, 4],
      [-4, 24, -12, 6, 0, -2],
      [-6, -12, 15, -4, 2, 0],
      [0, 6, -4, 2, 0, 0],
      [-6, 0, 2, 0, 2, 0],
      [4, -2, 0, 0, 0, 2],
    ].flat());
  });
});

describe("prepareXpbdArticulationFactor", () => {
  it("refuses the factor of a free tree without inertia", () => {
    const root: AutoMovieEngineXpbdArticulation.ITree = tree(
      new Array<number>(36).fill(0),
    );
    assert.equal(prepareXpbdArticulationFactor(0)(root), null);
  });
});

describe("prepareXpbdArticulationPropagation", () => {
  it("uses the root's inverse inertia and mass on every external impulse", () => {
    const diagonal: number[] = [2, 3, 4, 2, 2, 2];
    const inertia: number[] = diagonal.flatMap(
      (element: number, i: number): number[] =>
        diagonal.map((_: number, j: number): number => (i === j ? element : 0)),
    );
    const root: AutoMovieEngineXpbdArticulation.ITree = tree(inertia);
    const factor: AutoMovieEngineXpbdArticulation.IFactor | null =
      prepareXpbdArticulationFactor(0)(root);
    assert(factor !== null);
    const propagate: ReturnType<typeof prepareXpbdArticulationPropagation> =
      prepareXpbdArticulationPropagation(root, factor, false);

    const first: AutoMovieEngineXpbdArticulation.IResponse = propagate({
      state: 0,
      impulse: [2, 6, 12, 8, 10, 12],
    });
    const second: AutoMovieEngineXpbdArticulation.IResponse = propagate({
      state: 0,
      impulse: [-2, 3, 4, 2, 4, -6],
    });

    assert.deepEqual(first, { change: [[1, 2, 3, 4, 5, 6]], rates: [] });
    assert.deepEqual(second, { change: [[-1, 1, 1, 1, 2, -3]], rates: [] });
  });
});

describe("readXpbdArticulationPointChange", () => {
  it("adds the angular velocity change crossed with the point offset", () => {
    assert.deepEqual(
      readXpbdArticulationPointChange([0, 0, 2, 3, 1, 2], { x: 0, y: 2, z: 0 }),
      { x: -1, y: 1, z: 2 },
    );
  });
});

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const ROTATION: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function bodyAt(center: IAutoMovieVector3): AutoMovieEngineXpbdBody {
  return new AutoMovieEngineXpbdBody(0, true, center, ROTATION);
}

function tree(own: number[]): AutoMovieEngineXpbdArticulation.ITree {
  return {
    origin: ORIGIN,
    free: true,
    states: [{ body: bodyAt(ORIGIN), own }],
    edges: [],
    places: [0],
  };
}
