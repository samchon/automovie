import { qclose, vclose } from "@automovie/config";
import type {
  IAutoMovieEnvironment,
  IAutoMovieFilmView,
  IAutoMovieModelPlace,
  IAutoMovieModelPublication,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISceneReader } from "../reader/ISceneReader";
import type { prepareRidingPlaces } from "../reader/prepareRidingPlaces";
import type { IScenePopulations } from "./IScenePopulations";
import { prepareCrowdViews } from "./prepareCrowdViews";

type Path = readonly [string, ...string[]];

function at(x: number, y: number = 0, z: number = 0): IAutoMovieRigidTransform {
  return { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

/** A quarter turn about the up axis, which takes z to x and x to -z. */
const QUARTER: IAutoMovieRigidTransform["rotation"] = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

function crowd(...seats: readonly (readonly [number, Path, IAutoMovieRigidTransform])[]): IScenePopulations.IHeld {
  return {
    // The views hand the crowd on and read nothing of it.
    crowd: { riders: seats.map(([slot]) => slot) } as unknown as IAutoMovieFilmView.ICrowd,
    riders: seats.map(([slot, path, frame]) => ({ slot, path, frame })),
  };
}

const BENCH: IAutoMovieModelPlace = { id: "bench" } as IAutoMovieModelPlace;

const BOAT: IAutoMovieEnvironment.IPlacement = {
  id: "boat", entryId: "boat", path: ["boat"], iterations: [], frame: at(2),
  model: {} as IAutoMovieModelPublication, bounds: null, anchored: false, anchoredParts: [],
};

/** A table that moves everything below its paths by one object each. */
function table(deltas: Readonly<Record<string, IAutoMovieRigidTransform>>): prepareRidingPlaces.IPosedTable {
  return {
    deltaForPath: ([name]: readonly string[]) => (name === undefined ? undefined : deltas[name]),
  } as unknown as prepareRidingPlaces.IPosedTable;
}

function moved(root: IAutoMovieRigidTransform, bench: IAutoMovieRigidTransform | null): ISceneReader.IMoved {
  return {
    placement: { path: ["boat"], iterations: [] },
    root,
    carried: ({ id }) => (id === "bench" ? bench : null),
  };
}

describe("prepareCrowdViews", (): void => {
  test("names the link behind each seat once, by the boat or by the ride below it", (): void => {
    const asked: string[] = [];
    const views: prepareCrowdViews.IPrepared = prepareCrowdViews(
      [
        crowd(
          [0, ["boat", "bench"], at(3)], [1, ["boat", "bench"], at(3)],
          [2, ["boat"], at(2)], [3, ["boat", "bench", "end"], at(4)],
          [4, ["lift", "seat"], at(9)], [5, ["quay", "seat"], at(9)],
        ),
        crowd([7, ["lift", "seat"], at(9)]),
      ],
      ([name]) => (name === "boat" ? BOAT : null),
      () => [BENCH],
      (path, place) => {
        asked.push(`body ${path.join("/")} ${place?.id ?? "root"}`);
        return { body: "boat", link: place?.id ?? "hull" };
      },
      (path) => {
        asked.push(`ride ${path.join("/")}`);
        return path[0] === "lift" ? { body: "shaft", link: "car" } : null;
      },
    );
    assert.equal(views.rides, true);
    const [first, second] = views.read(0, [], null);
    assert.deepEqual(first!.carriers, [
      { slots: [0, 1], body: "boat", link: "bench" },
      // What lies below a bench is no affordance of the boat, so it goes with the root.
      { slots: [2], body: "boat", link: "hull" },
      { slots: [3], body: "boat", link: "hull" },
      // Nothing is known of the seat on the quay, which is therefore not listed.
      { slots: [4], body: "shaft", link: "car" },
    ]);
    assert.deepEqual(second!.carriers, [{ slots: [7], body: "shaft", link: "car" }]);
    // One question for each place of a crowd, and none at any later second.
    const questions: readonly string[] = [
      "body boat bench", "body boat root", "body boat root", "ride lift/seat", "ride quay/seat", "ride lift/seat",
    ];
    assert.deepEqual([...asked].sort(), [...questions].sort());
    const later: readonly IAutoMovieFilmView.IPopulation[] = views.read(1, [moved(at(5), null)], null);
    assert.equal(asked.length, questions.length);
    assert.equal(later[0]!.carriers, first!.carriers);
    assert.equal(later[1]!.carriers, second!.carriers);
  });

  test("moves a seat with the same link that it names", (): void => {
    const views: prepareCrowdViews.IPrepared = prepareCrowdViews(
      [crowd(
        [0, ["boat", "bench"], at(3)], [1, ["boat", "stern"], at(2, 0, -1)],
        [2, ["lift", "seat"], at(9)], [3, ["lift", "floor"], at(8)], [4, ["quay"], at(0)],
      )],
      ([name]) => (name === "boat" ? BOAT : null),
      () => [BENCH],
      () => null,
      () => null,
    );
    const rise: IAutoMovieRigidTransform = at(0, 6);
    // The boat turns about its own place at x = 2, and the bench swings on by itself.
    const root: IAutoMovieRigidTransform = { ...at(2), rotation: QUARTER };
    const bench: IAutoMovieRigidTransform = at(7, 1);
    const [view] = views.read(0.5, [moved(root, bench)], table({ lift: rise }));
    assert.equal(view!.second, 0.5);
    assert.deepEqual(view!.carried.map(({ slots }) => slots), [[0], [1], [2, 3]]);
    const [seat, stern, lift] = view!.carried.map(({ delta }) => delta);
    // From x = 3 at rest to (7, 1, 0) without a turn.
    assert.ok(vclose(seat!.position, { x: 4, y: 1, z: 0 }, 1e-12));
    assert.ok(qclose(seat!.rotation, at(0).rotation, 1e-12));
    // The quarter turn about x = 2 takes the origin of the world to (2, 0, 2).
    assert.ok(vclose(stern!.position, { x: 2, y: 0, z: 2 }, 1e-12));
    assert.ok(qclose(stern!.rotation, QUARTER, 1e-12));
    assert.equal(lift, rise);

    // A bench that the rig does not know goes with the root, as its link says.
    const [unknown] = views.read(1, [moved(root, null)], null);
    assert.deepEqual(unknown!.carried.map(({ slots }) => slots), [[0], [1]]);
    assert.ok(vclose(unknown!.carried[0]!.delta.position, stern!.position, 1e-12));
    // Without a body, and without a ride that has moved, nothing is posed.
    assert.deepEqual(views.read(2, [], null)[0]!.carried, []);
    // Before the pickup of the boat, a ride below it may pose its seats.
    assert.deepEqual(views.read(3, [], table({ boat: rise }))[0]!.carried, [{ slots: [0, 1], delta: rise }]);
  });

  test("has nothing to carry for a crowd that sits on nothing", (): void => {
    const views: prepareCrowdViews.IPrepared = prepareCrowdViews(
      [crowd()], () => assert.fail(), () => assert.fail(), () => assert.fail(), () => assert.fail(),
    );
    assert.equal(views.rides, false);
    const [view] = views.read(0, [moved(at(5), null)], table({ boat: at(1) }));
    assert.deepEqual([view!.carried, view!.carriers], [[], []]);
  });
});
