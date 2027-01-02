import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieEnvironmentEntry, IAutoMoviePartSpace } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieEnvironmentBuilding,
  AutoMovieEnvironmentFeature,
  AutoMovieEnvironmentFixture,
  AutoMovieEnvironmentLayout,
  AutoMovieEnvironmentLift,
  AutoMovieEnvironmentOpening,
  AutoMovieEnvironmentRide,
  AutoMovieEnvironmentRoom,
  AutoMovieEnvironmentSite,
  AutoMovieEnvironmentSpace,
  AutoMovieEnvironmentStructure,
  AutoMovieEnvironmentTrack,
} from "../../index";
import { plainBox } from "./place-changes/plainBox";
import { plainDoor } from "./place-changes/plainDoor";
import { plantedParcel } from "./place-changes/plantedParcel";

const at = (x: number, z = 0) => ({ xyz: [x, 0, z], xyzw: [0, 0, 0, 1] }) as const;
const box = plainBox([0.5, 0.5, 0.5]);
const finish = { color: "#887766", roughness: 0.6 };
const neighbor: IAutoMovieEnvironmentEntry = {
  type: "place", id: "neighbor", place: { offset: { x: 30, y: 0, z: 0 } },
  content: { type: "object", model: { part: box } },
};

/** Pass a source through, or put null or undefined in its place as an untyped caller can. */
type Supply = <T>(source: T) => T;
const sound: Supply = (source) => source;
const missing = [null, undefined].map((absent): Supply => <T>(_: T): T => absent as T);

interface ISubject {
  readonly entries?: readonly IAutoMovieEnvironmentEntry[];
  readonly space?: IAutoMoviePartSpace;
  readonly seed?: number;
}

function inspect(owner: AutoMovieCompiler, { entries = [], space, seed }: ISubject) {
  const api = owner.environment;
  const result = api.compile({
    type: "environment", id: "yard", entries,
    ...(space === undefined ? {} : { space }),
    ...(seed === undefined ? {} : { seed }),
  });
  const errors = result.success ? [] : result.errors;
  assert.ok(result.value, JSON.stringify(errors));
  const drawings = api.display(result.value);
  const layers = api.spaceLayers(result.value);
  const graph = api.routeGraph(result.value);
  const instances = api.instances(result.value);
  assert.ok(drawings.value && layers.value && graph.value && instances.value, JSON.stringify(errors));
  const drawn = new Set(drawings.value.map(({ placement }) => placement));
  return {
    compileErrors: errors,
    inspections: [drawings, layers, graph, instances].map((answer) => ({
      success: answer.success,
      errors: answer.success ? [] : answer.errors,
      warnings: answer.warnings ?? [],
    })),
    errors: errors.map(({ kind, segments, value, reason, causes }) =>
      [kind, segments, value, reason, causes?.map((cause) => cause.kind) ?? null] as const),
    warnings: result.warnings ?? [],
    placed: result.value.placements.map(({ id, path, frame, bounds }) =>
      ({ path, frame, bounds, drawn: drawn.has(id) })),
    openings: layers.value.flatMap((layer) => layer.openings.map(({ id, fill, profile }) =>
      ({ id, fill, outline: profile?.outline }))),
    links: graph.value.links.map(({ connectorId, from, to, length }) => ({ connectorId, from, to, length })),
    plants: instances.value.flatMap(({ transforms }) => transforms.map(({ prototype }) => prototype)),
  };
}

type Shot = ReturnType<typeof inspect>;
type Path = readonly string[];

/** Remove one source twice in a used session. The rest stays, and its return restores the place. */
function compare(
  make: (supply: Supply) => ISubject,
  { lost, kept = (path) => !lost(path) }: {
    readonly lost: (path: Path) => boolean;
    readonly kept?: (path: Path) => boolean;
  },
  check: (bad: Shot, before: Shot) => void,
): void {
  using owner = new AutoMovieCompiler();
  const before = inspect(owner, make(sound));
  assert.deepEqual(before.errors, []);
  const names = JSON.stringify(before.placed.map(({ path }) => path));
  assert.ok(before.placed.some(({ path }) => lost(path)), names);
  const rest = (shot: Shot) => shot.placed.filter(({ path }) => kept(path));
  assert.ok(rest(before).length, names);
  for (const supply of missing) {
    using fresh = new AutoMovieCompiler();
    const bad = inspect(owner, make(supply));
    assert.deepEqual(bad.placed.filter(({ path }) => lost(path)), []);
    assert.deepEqual(rest(bad), rest(before));
    assert.deepEqual(bad.warnings, before.warnings);
    check(bad, before);
    assert.deepEqual(inspect(fresh, make(supply)), bad);
    assert.deepEqual(inspect(owner, make(sound)), before);
  }
}

const noPart = (...owner: (string | number)[]) =>
  ["dependency", ["space", ...owner, "use", "part"], null, "The part use has no source.", ["missing"]];
const noModel = (...owner: string[]) =>
  ["reference", [...owner, "model"], null, "Missing placed model.", null];

for (const kind of ["Fixture.placementSet", "Site.placement", "Room.roomSpace"] as const)
  for (const nested of [false, true])
    test(kind + " reports a missing part" + (nested ? " in a nested room" : "") + " and keeps its siblings", () => {
      compare((supply) => {
        const pieces = [
          { name: "lamp", part: supply(box), frame: at(0) },
          { name: "desk", part: box, frame: at(4) },
        ];
        const room = kind === "Room.roomSpace" ? AutoMovieEnvironmentRoom.roomSpace({ id: "room", pieces })
          : AutoMovieEnvironmentSpace.compose({
              id: "room", places: kind === "Fixture.placementSet"
                ? AutoMovieEnvironmentFixture.placementSet({ pieces })
                : pieces.map(({ part, ...piece }) => AutoMovieEnvironmentSite.placement({ ...piece, use: part })),
            });
        return { space: nested ? AutoMovieEnvironmentSpace.compose({
          id: "house", places: [{ name: "step", use: { part: box }, frame: at(9) }],
          children: [{ name: "annex", space: room, frame: at(12) }],
        }) : room };
      }, { lost: (path) => path.at(-1) === "lamp" }, (bad) => {
        assert.deepEqual(bad.errors, [noPart(...(nested ? ["children", 0, "space"] : []), "places", 0)]);
        const desk = bad.placed.find(({ path }) => path.at(-1) === "desk");
        assert.deepEqual(desk?.path, nested ? ["annex", "desk"] : ["desk"]);
        assert.equal(desk?.frame.position.x, nested ? 16 : 4);
      });
    });

test("Fixture.placementSet reports one missing part once for all of its copies", () => {
  compare((supply) => ({ space: AutoMovieEnvironmentSpace.compose({
    id: "room", places: AutoMovieEnvironmentFixture.placementSet({ pieces: [
      { name: "row", frame: at(0), part: {
        part: supply(box), copies: [{ key: "a", frame: at(0) }, { key: "b", frame: at(2) }],
      } },
      { name: "desk", part: box, frame: at(6) },
    ] }),
  }) }), { lost: ([name]) => name === "row" }, (bad, before) => {
    assert.deepEqual(before.placed.map(({ path }) => path), [["row", "a"], ["row", "b"], ["desk"]]);
    assert.deepEqual(bad.errors, [noPart("places", 0)]);
  });
});

test("Site.opening leaves a bare void where its part is missing and keeps the other installation", () => {
  const room = (id: string, x: number) =>
    ({ id, outline: { type: "rectangle", x, z: 0, width: 4, depth: 4 } }) as const;
  const gap = (id: string, from: string, to: string) => AutoMovieEnvironmentOpening.betweenRooms({
    id, kind: "passage", from, to, width: 1, height: 2,
  });
  compare((supply) => ({ space: AutoMovieEnvironmentSpace.compose({
    id: "suite", places: [],
    layout: AutoMovieEnvironmentLayout.create({ id: "plan", entries: [{
      type: "place", id: "house", content: AutoMovieEnvironmentBuilding.building({
        wallThickness: 0.15, slabThickness: 0.1, finish,
        levels: [{
          id: "ground", height: 3, rooms: [room("hall", 0), room("study", 4), room("annex", 8)],
          openings: [gap("west", "hall", "study"), gap("east", "study", "annex")],
        }],
      }),
    }] }),
    openings: ["west", "east"].map((id) => AutoMovieEnvironmentSite.opening({
      path: ["house", "ground", id], use: id === "west" ? supply(plainDoor()) : plainDoor(),
      mount: "mount", controls: ["swing"], width: 1, height: 2,
    })),
  }) }), { lost: (path) => path.at(-1) === "west" }, (bad, before) => {
    assert.deepEqual(bad.errors, [noPart("openings", 0)]);
    const [west, east] = bad.openings;
    assert.equal(bad.openings.length, 2);
    assert.equal(west?.fill, null);
    assert.deepEqual(west?.outline, before.openings[0]!.outline);
    assert.deepEqual(east, before.openings[1]);
  });
});

for (const kind of ["Building", "Layout", "Structure"] as const)
  test(kind + ".building reports a missing fill and keeps the window beside it", () => {
    const entry = kind === "Structure" ? "building" : "unit";
    const hall = { x: 0, z: 0, width: 6, depth: 4 };
    const edge = { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } };
    compare((supply) => {
      const fill = (id: string) =>
        ({ type: "model", model: id === "left" ? supply({ part: plainDoor() }) : { part: plainDoor() } }) as const;
      if (kind === "Building") return { entries: [neighbor, {
        type: "place", id: entry, content: AutoMovieEnvironmentBuilding.building({
          wallThickness: 0.15, slabThickness: 0.1, finish,
          levels: [{
            id: "ground", height: 3, rooms: [{ id: "hall", outline: { type: "rectangle", ...hall } }],
            openings: ["left", "right"].map((id) => ({
              id, kind: "window", wall: { from: "hall", to: null, edge }, sill: 0, fill: fill(id),
              along: { align: "center" as const, offset: id === "left" ? -1.5 : 1.5 },
            })),
          }],
        }),
      }] };
      const building: AutoMovieEnvironmentLayout.IBuildingProps = {
        color: finish.color, wallThickness: 0.15, slabThickness: 0.1,
        levels: [{
          id: "ground", height: 3, rooms: { hall: { type: "rectangle", value: hall } },
          openings: ["left", "right"].map((id) => ({
            id, kind: "window", between: { from: "hall", to: null }, edge,
            offset: id === "left" ? -1.5 : 1.5, fill: fill(id),
          })),
        }],
      };
      return kind === "Layout"
        ? { entries: [neighbor, { type: "place", id: entry, content: AutoMovieEnvironmentLayout.building(building) }] }
        : { entries: [neighbor], space: AutoMovieEnvironmentStructure.building({ id: "house", building }) };
    }, {
      lost: (path) => path.at(-1) === "left",
      kept: (path) => path.at(-1) === "right" || path[0] === "neighbor",
    }, (bad) => {
      assert.deepEqual(bad.errors, [noModel(...(kind === "Structure" ? ["space", "layout"] : []),
        "entries", entry, "content", "levels", "ground", "openings", "left", "fill")]);
      assert.deepEqual(bad.placed.filter(({ path }) => path.at(-1) === "right").map(({ path }) => path),
        [[entry, "ground", "right"]]);
    });
  });

for (const outermost of [true, false])
  test("Feature.passage reports a missing end and keeps the other passage" +
    (outermost ? " in the outermost layout" : " in the layout of a space"), () => {
    const bank = (id: string, x: number, z: number): IAutoMovieEnvironmentEntry => ({
      type: "place", id, place: { offset: { x, y: 0, z } },
      content: { type: "mass", outline: { type: "rectangle", x: 20, z: 0, width: 1, depth: 1 }, height: 1, finish },
    });
    const make = (from: readonly [string, ...string[]], to: readonly [string, ...string[]]): ISubject => {
      const span = (start: typeof from, end: typeof to) => AutoMovieEnvironmentFeature.passage({
        from: start, to: end, form: { type: "bridge", thickness: 0.1 }, width: 1.2, color: "#aaaaaa",
      });
      const entries: readonly IAutoMovieEnvironmentEntry[] = [
        bank("near", 0, 0), bank("far", 0, 4), bank("inlet", 6, 0), bank("outlet", 6, 5),
        { type: "connect", id: "span", content: span(from, to) },
        { type: "connect", id: "other", content: span(["inlet"], ["outlet"]) },
      ];
      return outermost ? { entries } : { space: AutoMovieEnvironmentSpace.compose({
        id: "river", places: [], layout: AutoMovieEnvironmentLayout.create({ id: "banks", entries }),
      }) };
    };
    using owner = new AutoMovieCompiler();
    const before = inspect(owner, make(["near"], ["far"]));
    assert.deepEqual(before.errors, []);
    const other = (shot: Shot) => shot.links.filter(({ connectorId }) => connectorId.endsWith("/other"));
    assert.equal(other(before).length, 2);
    assert.equal(before.links.length, 4);
    for (const supply of missing)
      for (const sides of [["from"], ["to"], ["from", "to"]]) {
        const request = make(
          sides.includes("from") ? supply(["near"]) : ["near"], sides.includes("to") ? supply(["far"]) : ["far"],
        );
        using fresh = new AutoMovieCompiler();
        const bad = inspect(owner, request);
        assert.deepEqual(bad.errors.map(([kind, segments, , reason]) => [kind, segments, reason]), sides.map((side) => [
          "placement", [...(outermost ? [] : ["space", "layout"]), "entries", "span", "content", side],
          "Missing anchor path",
        ]), JSON.stringify(bad.errors));
        assert.deepEqual(bad.links, other(before));
        assert.deepEqual(bad.placed, before.placed.filter(({ path }) => path[0] !== "span"));
        assert.deepEqual(inspect(fresh, request), bad);
        assert.deepEqual(inspect(owner, make(["near"], ["far"])), before);
      }
  });

test("Site.passage keeps the independent places when a house with an installed door loses the span under it", () => {
  const bank = (id: string, x: number, z: number): IAutoMovieEnvironmentEntry => ({
    type: "place", id, place: { offset: { x, y: 0, z } },
    content: { type: "mass", outline: { type: "rectangle", x: 20, z: 0, width: 1, depth: 1 }, height: 1, finish },
  });
  const span = (from: readonly [string, ...string[]], to: readonly [string, ...string[]]) =>
    ({ from, to, form: { type: "bridge", thickness: 0.1 }, width: 1.2, color: "#aaaaaa" }) as const;
  const make = (supply: Supply): ISubject => ({ entries: [neighbor], space: AutoMovieEnvironmentSite.passage({
    id: "river", places: [{ name: "post", use: { part: box }, frame: at(-9) }],
    entries: [bank("near", 0, 0), bank("far", 0, 4), bank("inlet", 60, 0), bank("outlet", 60, 5), {
      type: "place", id: "house", place: { on: ["span"] }, content: AutoMovieEnvironmentLayout.building({
        color: finish.color, wallThickness: 0.15, slabThickness: 0.1, levels: [{
          id: "ground", height: 3, rooms: { hall: { type: "rectangle", value: { x: 0, z: 0, width: 4, depth: 4 } } },
          openings: [{
            id: "door", kind: "passage", between: { from: "hall", to: null }, offset: 0,
            edge: { from: { x: 0, z: 0 }, to: { x: 4, z: 0 } }, width: 1, height: 2,
          }],
        }],
      }),
    }],
    passages: [{ id: "span", passage: span(supply(["near"]), ["far"]) }, { id: "other", passage: span(["inlet"], ["outlet"]) }],
    openings: [AutoMovieEnvironmentSite.opening({
      path: ["house", "ground", "door"], use: plainDoor(), mount: "mount", controls: ["swing"], width: 1, height: 2,
    })],
  }) });
  using owner = new AutoMovieCompiler();
  const before = inspect(owner, make(sound));
  const other = (shot: Shot) => shot.links.filter(({ connectorId }) => connectorId.endsWith("/other"));
  const rest = (shot: Shot) => shot.placed.filter(({ path }) => path[0] !== "span" && path[0] !== "house");
  assert.equal(other(before).length, 2);
  for (const supply of missing) {
    using fresh = new AutoMovieCompiler();
    const bad = inspect(owner, make(supply));
    const end = ["space", "layout", "entries", "span", "content", "from"];
    assert.ok(bad.errors.some(([, segments]) => JSON.stringify(segments) === JSON.stringify(end)), JSON.stringify(bad.errors));
    assert.ok(!bad.placed.some(({ path }) => path[0] === "span"));
    assert.deepEqual(other(bad), other(before));
    assert.deepEqual(rest(bad), rest(before));
    assert.deepEqual(inspect(fresh, make(supply)), bad);
    assert.deepEqual(inspect(owner, make(sound)), before);
  }
});

test("unseeded plantings retain the neighbor and recover after supplying the seed", () => {
  const parcel = plantedParcel(4);
  const entries: IAutoMovieEnvironmentEntry[] = [neighbor, {
    type: "place", id: "parcel", content: AutoMovieEnvironmentFeature.terrain(parcel),
  }];
  using owner = new AutoMovieCompiler();
  using fresh = new AutoMovieCompiler();
  const before = inspect(owner, { entries, seed: 1 });
  assert.deepEqual(before.errors, []);
  assert.equal(before.plants.length, 4);
  const missingSeed = inspect(owner, { entries });
  assert.deepEqual(missingSeed.compileErrors.map(({ producer, kind, value }) => [producer, kind, value]), [
    ["environment.layout", "placement", parcel.plantings],
  ]);
  assert.deepEqual(missingSeed.errors.map(([, path, , reason]) => [path, reason]), [
    [["entries", "parcel", "content", "plantings"], "Plantings require an environment seed"],
  ]);
  assert.deepEqual(missingSeed.plants, []);
  const neighbors = (shot: Shot) => shot.placed.filter(({ path }) => path[0] === "neighbor");
  assert.equal(neighbors(before).length, 1);
  assert.deepEqual(neighbors(missingSeed), neighbors(before));
  assert.deepEqual(inspect(fresh, { entries }), missingSeed);
  assert.deepEqual(inspect(owner, { entries, seed: 1 }), before);
});

test("Feature.tree reports a missing model and plants the other species in its stead", () => {
  const make = (supply: Supply): ISubject => {
    const parcel = plantedParcel(12);
    const tree = (id: string, model: { readonly part: typeof box }) =>
      AutoMovieEnvironmentFeature.tree({ id, trunk: 0.2, model });
    const plant = plainBox([0.2, 2, 0.2], { mount: "base" });
    return { seed: 1, entries: [neighbor, { type: "place", id: "parcel", content: AutoMovieEnvironmentFeature.terrain({
      ...parcel, plantings: [{
        ...parcel.plantings![0]!, species: [tree("stem", supply({ part: plant })), tree("sapling", { part: plant })],
      }],
    }) }] };
  };
  using owner = new AutoMovieCompiler();
  const before = inspect(owner, make(sound));
  assert.deepEqual(before.errors, []);
  assert.equal(before.plants.length, 12);
  assert.deepEqual([...new Set(before.plants)].sort(), ["sapling", "stem"]);
  for (const supply of missing) {
    using fresh = new AutoMovieCompiler();
    const bad = inspect(owner, make(supply));
    assert.deepEqual(bad.errors,
      [noModel("entries", "parcel", "content", "plantings", "grove", "species", "stem")]);
    assert.deepEqual(bad.compileErrors.map(({ producer }) => producer), ["environment.model"]);
    assert.deepEqual(bad.plants, Array(12).fill("sapling"));
    assert.deepEqual(bad.placed, before.placed);
    assert.deepEqual(inspect(fresh, make(supply)), bad);
    assert.deepEqual(inspect(owner, make(sound)), before);
  }
});

for (const kind of ["Layout.lift", "Lift.lift", "Structure.lift", "Track.carrier"] as const)
  test(kind + " reports a missing landing door and keeps the other stops", () => {
    const entry = kind === "Structure.lift" ? "lift" : "unit";
    compare((supply) => {
      const doors = (model: { readonly part: ReturnType<typeof plainDoor> }) =>
        ({ type: "model", aperture: "way", model }) as const;
      const base = {
        car: { part: plainDoor() }, rest: { stop: "high", doors: "closed" }, unlocking: 0.35,
        entrances: {
          front: { site: "gate", doors: doors(supply({ part: plainDoor() })) },
          back: { site: "gate", doors: doors({ part: plainDoor() }) },
        },
        gap: 0.15, landingDepth: 1.5,
        build: { wall: 0.05, slab: 0.05, pit: 0.25, overhead: 0.5, shaft: finish, landing: finish },
      } as const;
      const stop = (entrance: string, height: number) => ({ type: "height", entrance, height }) as const;
      const lift = { ...base, stops: { low: stop("front", 0), middle: stop("back", 3), high: stop("back", 6) } };
      if (kind === "Structure.lift")
        return { entries: [neighbor], space: AutoMovieEnvironmentStructure.lift({
          id: "shaft", lift, children: [{ name: "annex", frame: at(12), space: AutoMovieEnvironmentSpace.compose({
            id: "store", places: [{ name: "crate", use: { part: box }, frame: at(0) }],
          }) }],
        }) };
      const content = kind === "Lift.lift" ? AutoMovieEnvironmentLift.lift({
        ...base, stops: {
          low: { entrance: "front", height: 0 }, middle: { entrance: "back", height: 3 },
          high: { entrance: "back", height: 6 },
        },
      }) : AutoMovieEnvironmentLayout.lift(lift);
      return { entries: [neighbor, {
        type: "place", id: entry, content: kind === "Track.carrier" ? AutoMovieEnvironmentTrack.carrier(content) : content,
      }] };
    }, {
      lost: (path) => path.includes("low") && path.includes("doors"),
      kept: (path) => path[0] === "neighbor" || path[0] === "annex" || path.at(-1) === "cab" ||
        (!path.includes("low") && (path.at(-1) === "doors" || path.at(-1) === "landing")),
    }, (bad) => {
      assert.deepEqual(bad.errors, [noModel(...(kind === "Structure.lift" ? ["space", "layout"] : []),
        "entries", entry, "content", "stops", "low", "doors", "fill")]);
      assert.deepEqual(bad.placed.filter(({ path }) => path.at(-1) === "doors").map(({ path }) => path),
        [[entry, "stops", "middle", "doors"], [entry, "stops", "high", "doors"]]);
    });
  });

/** A car boarded over the +X side of its top, and a deck whose edge meets it. */
const car = {
  ...plainBox([1, 1, 1]),
  sites: { door: {
    frame: { xyz: [0.4, 0.5, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "rectangle", width: 0.2, depth: 0.5 },
  } },
} as const;
const deck = {
  ...plainBox([2, 0.2, 3]),
  ports: { edge: {
    frame: { xyz: [-1, 0.1, 0], xyzw: [0, Math.SQRT1_2, 0, Math.SQRT1_2] }, accepts: "base",
  } },
} as const;
const path = { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 15 }] };
const rail = { gauge: 0.7, width: 0.1, height: 0.12 };

for (const which of ["lead", "tail"] as const)
  test("Ride.trackedRide reports the missing " + which + " car and keeps the other with its stop", () => {
    const own = which === "lead" ? "near" : "late";
    compare((supply) => {
      const model = (id: string) => id === which ? supply({ part: car }) : { part: car };
      return { entries: [neighbor, { type: "place", id: "unit", content: AutoMovieEnvironmentRide.trackedRide({
        path, rail, platform: { width: 1.5, length: 3, thickness: 0.18, gap: 0.1 },
        id: "lead", car: model("lead"), boarding: "door", rest: 3, stops: { near: 3 },
        train: [{ id: "tail", model: model("tail"), boarding: "door", rest: 9, stops: { late: 9 } }],
      }) }] };
    }, {
      lost: (path) => path.includes(which) || path.includes(own),
      kept: (path) => path[0] === "neighbor" ||
        path.includes(which === "lead" ? "tail" : "lead") || path.includes(which === "lead" ? "late" : "near"),
    }, (bad) => {
      assert.deepEqual(bad.errors, [noModel("entries", "unit", "content", "cars", which)]);
    });
  });

for (const kind of ["Track", "Ride"] as const)
  test(kind + ".trackedRideSpace withholds only the platform attached to a missing car", () => {
    const name = (id: string) => kind === "Ride" ? "stops/" + id : id;
    compare((supply) => {
      const lead = supply({ part: car });
      const berth = { car: "lead", boarding: "door", side: "+x", edge: "edge", gap: 0.1 } as const;
      return { space: kind === "Ride" ? AutoMovieEnvironmentRide.trackedRideSpace({
        id: "ride", path, rail, platform: { part: deck },
        cars: [{ id: "lead", part: lead, rest: 2 }, { id: "tail", part: car, rest: 9 }],
        stations: [{ id: "near", at: 4, ...berth }, { id: "dock", at: 9, frame: at(3, 9) }],
      }) : AutoMovieEnvironmentTrack.trackedRideSpace({
        id: "ride",
        ways: [{ id: "track", way: path, stops: [
          { id: "near", at: 4, place: "near" }, { id: "dock", at: 9, place: "dock" },
        ] }],
        cars: [
          { name: "lead", part: lead, way: "track", rest: 2 }, { name: "tail", part: car, way: "track", rest: 9 },
        ],
        platforms: [
          { name: "near", use: { part: deck }, atStop: { way: "track", stop: "near", ...berth } },
          { name: "dock", use: { part: deck }, frame: at(3, 9) },
        ],
      }) };
    }, {
      lost: ([first]) => first === "lead" || first === name("near"),
    }, (bad, before) => {
      const waiting = before.placed.find(({ path }) => path[0] === name("near"));
      // The door is 0.4 m from the way. The gap and half of the 2 m deck lie beyond it.
      assert.ok(waiting && Math.abs(waiting.frame.position.x - 1.5) < 5e-4, JSON.stringify(waiting));
      assert.ok(Math.abs(waiting.frame.position.z - 4) < 5e-4);
      assert.deepEqual(bad.errors, [
        noPart("places", 0),
        ["dependency", ["space", "ways", 0, "stops", 0, "place"], name("near"),
          "A stop needs an independent waiting platform.", ["reference"]],
      ]);
      for (const id of ["tail", name("dock")]) assert.ok(bad.placed.some(({ path }) => path[0] === id), id);
    });
  });

test("Fixture.piece preserves null and undefined sources and keeps the adjacent desk", () => {
  const make = (model: typeof box | null | undefined): ISubject => {
    const props = { id: "shelf", model: box, relation: { type: "at", at: { x: -2, z: 0 } } } as const;
    Reflect.set(props, "model", model);
    const shelf = AutoMovieEnvironmentFixture.piece(props);
    assert.ok(Object.hasOwn(shelf, "model"));
    if (model === null || model === undefined) assert.equal(shelf.model, model);
    else assert.deepEqual(shelf.model, { part: model });
    return { entries: [{ type: "place", id: "unit", content: {
      type: "furnishing", room: { type: "size", width: 10, depth: 6 },
      pieces: [
        AutoMovieEnvironmentFixture.piece({
          id: "desk", model: box, relation: { type: "at", at: { x: 2, z: 0 } },
        }),
        shelf,
      ],
    } }] };
  };
  using owner = new AutoMovieCompiler();
  const first = inspect(owner, make(box));
  assert.deepEqual(first.errors, []);
  assert.deepEqual(first.placed.map(({ path }) => path), [["unit", "desk"], ["unit", "shelf"]]);
  for (const source of [null, undefined]) {
    using fresh = new AutoMovieCompiler();
    const bad = inspect(owner, make(source));
    assert.deepEqual(bad.errors, [noModel("entries", "unit", "content", "pieces", "shelf")]);
    assert.deepEqual(bad.compileErrors.map(({ producer }) => producer), ["environment.model"]);
    assert.deepEqual(bad.placed, first.placed.slice(0, 1));
    assert.deepEqual(inspect(fresh, make(source)), bad);
    assert.deepEqual(inspect(owner, make(box)), first);
  }
});

test("Room.plannedRoom reports a null model and omits only the unfilled optional slot", () => {
  const make = (state: "sound" | "null" | "omitted"): ISubject => {
    const relation = (x: number) => ({ type: "at", at: { x, z: 0 } }) as const;
    const shelf = { optional: true, model: box, relation: relation(-2) } as const;
    if (state === "null") Reflect.set(shelf, "model", null);
    const content = AutoMovieEnvironmentRoom.plannedRoom({
      room: { type: "size", width: 10, depth: 6 },
      slots: {
        desk: { model: box, relation: relation(2) },
        shelf: state === "omitted" ? { optional: true, relation: relation(-2) } : shelf,
        lamp: { optional: true, relation: relation(0) },
      },
    });
    assert.deepEqual(content.absent, state === "omitted" ? ["shelf", "lamp"] : ["lamp"]);
    return { entries: [{ type: "place", id: "unit", content }] };
  };
  using owner = new AutoMovieCompiler();
  const before = inspect(owner, make("sound"));
  assert.deepEqual(before.errors, []);
  assert.deepEqual(before.placed.map(({ path }) => path), [["unit", "desk"], ["unit", "shelf"]]);
  for (const state of ["null", "omitted"] as const) {
    using fresh = new AutoMovieCompiler();
    const bad = inspect(owner, make(state));
    assert.deepEqual(bad.errors, state === "null" ? [noModel("entries", "unit", "content", "pieces", "shelf")] : []);
    assert.deepEqual(bad.placed, before.placed.slice(0, 1));
    assert.deepEqual(inspect(fresh, make(state)), bad);
    assert.deepEqual(inspect(owner, make("sound")), before);
  }
});
