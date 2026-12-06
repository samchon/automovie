import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IContactStriking } from "./IContactStriking";
import { partitionContactIslands } from "./partitionContactIslands";
import { prepareContactImpactScan } from "./prepareContactImpactScan";

function box(x0: number, x1: number): IAutoMovieResolveContactEvents.IBounds {
  return {
    min: { x: x0, y: -1, z: -1 },
    max: { x: x1, y: 1, z: 1 },
  };
}

function makeStriking(
  id: string,
  owner: string,
  place: number,
  x0: number,
  x1: number,
  group: number = -1,
): IContactStriking {
  const weapon: IAutoMovieResolveContactEvents.IWeapon = {
    id,
    owner,
    radius: 0.1,
    position: () => ({ x: x0, y: 0, z: 0 }),
    bounds: () => box(x0, x1),
  };
  return {
    weapon,
    place,
    group,
    start: -Infinity,
    sample: undefined,
    scan: prepareContactImpactScan(weapon, { step: 0.05 }),
  };
}

function makeBody(
  id: string,
  x0: number,
  x1: number,
): IAutoMovieResolveContactEvents.IBody {
  return {
    id,
    distance: () => 1,
    bounds: () => box(x0, x1),
  };
}

describe("partitionContactIslands", () => {
  test("splits disjoint fights into separate islands and omits non-overlapping loners", () => {
    const bodies = [
      makeBody("a0", 0, 1),
      makeBody("b0", 1, 2),
      makeBody("loner", 20, 21),
      makeBody("a1", 50, 51),
      makeBody("b1", 51, 52),
    ];
    const bodyPlaces = new Map(bodies.map((b, i) => [b.id, i]));
    const weapons = [
      makeStriking("w0", "a0", 0, 0, 1.5),
      makeStriking("w-lone", "loner", 1, 20, 21),
      makeStriking("w1", "a1", 2, 50, 51.5),
    ];
    const islands = partitionContactIslands(weapons, bodies, bodyPlaces, 0, 1);
    assert.equal(islands.length, 2);
    assert.deepEqual(
      islands.map((island) => ({
        bodies: island.bodies.map((b) => b.id),
        weapons: island.weapons.map((w) => w.weapon.id),
        candidates: island.candidates,
      })),
      [
        { bodies: ["a0", "b0"], weapons: ["w0"], candidates: [[1]] },
        { bodies: ["a1", "b1"], weapons: ["w1"], candidates: [[1]] },
      ],
    );
  });

  test("couples weapons that share a rigid-part group into one island", () => {
    const bodies = [
      makeBody("a", 0, 1),
      makeBody("b", 1, 2),
      makeBody("c", 50, 51),
      makeBody("d", 51, 52),
    ];
    const bodyPlaces = new Map(bodies.map((b, i) => [b.id, i]));
    const weapons = [
      makeStriking("w0", "a", 0, 0, 1.5, 0),
      makeStriking("w1", "c", 1, 50, 51.5, 0),
    ];
    const islands = partitionContactIslands(weapons, bodies, bodyPlaces, 0, 1);
    assert.equal(islands.length, 1);
    assert.deepEqual(
      islands[0]!.bodies.map((b) => b.id),
      ["a", "b", "c", "d"],
    );
    assert.deepEqual(islands[0]!.candidates, [[1], [3]]);
  });
});
