import type {
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartSpace,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { saloonSpace } from "../test/part-model/saloonSpace";
import type { ILaidPartSpace } from "./ILaidPartSpace";
import { layPartSpace } from "./layPartSpace";
import { resolvePartSpace } from "./resolvePartSpace";

const FINISH = { color: "#ffffff" };
const CUT = [
  { x: -0.45, y: 0 },
  { x: 0.45, y: 0 },
  { x: 0.45, y: 2 },
  { x: -0.45, y: 2 },
];

function lay(options: Parameters<typeof saloonSpace>[1]): ILaidPartSpace {
  const { layout, openings } = saloonSpace("plan", options);
  return layPartSpace(layout as IAutoMovieEnvironmentDeclaration, openings!, new Map([[0, CUT]]));
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} against ${expected}`);
}

describe("layPartSpace", () => {
  it("reads an opening's frame through the lean of its wall and the place of its building", () => {
    const half: number = Math.SQRT1_2;
    const laid = lay({
      opening: { sill: 0.5 },
      level: { walls: [{ from: "hall", to: "bar", thickness: 0.3, lean: 10 }] },
      place: {
        on: ["plinth"],
        offset: { x: 10, y: 0, z: 0 },
        turn: { x: 0, y: half, z: 0, w: half },
      },
      entries: [
        {
          type: "place",
          id: "plinth",
          place: { offset: { x: 0, y: 1, z: 0 } },
          content: {
            type: "mass",
            height: 1,
            outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 },
            finish: FINISH,
          },
        },
      ],
    });
    assert.deepEqual(laid.faults, []);
    const { frame, wallThickness, endpoints } = laid.openings.get(0)!;
    // In the building the foot lies half a metre up the leaning face, over (4, 2) of the plan.
    // A quarter turn about +Y takes (x, z) to (z, -x), and the place adds (10, 1, 0).
    const lean: number = (10 * Math.PI) / 180;
    near(frame.translation.x, 12);
    near(frame.translation.y, 1 + 0.5 * Math.cos(lean));
    near(frame.translation.z, -(4 + 0.5 * Math.sin(lean)));
    const ahead = rotateVector(frame.rotation, { x: 0, y: 0, z: 1 });
    near(ahead.x, 0);
    near(ahead.y, -Math.sin(lean));
    near(ahead.z, -Math.cos(lean));
    assert.equal(wallThickness, 0.3);
    assert.deepEqual(endpoints, [
      ["wing", "ground", "hall"],
      ["wing", "ground", "bar"],
    ]);
  });

  it("puts the installed cut in place of the hole, and of a model that fills it", () => {
    const holeOf = ({ layout }: ILaidPartSpace) => {
      const [wing] = layout.entries;
      assert.ok(wing?.type === "place" && wing.content.type === "building");
      return wing.content.levels[0]!.openings![0]!;
    };
    const bare = lay({ opening: { fill: { type: "void", width: 3, height: 1 } } });
    assert.deepEqual(bare.faults, []);
    assert.deepEqual(holeOf(bare).outline, CUT);

    const filled = lay({
      opening: {
        fill: {
          type: "model",
          model: { type: "reference", target: "model", id: "door" },
          aperture: "way",
        },
      },
    });
    assert.deepEqual(
      filled.faults.map(({ kind, segments }) => [kind, segments]),
      [["conflict", ["openings", 0, "path"]]],
    );
    assert.deepEqual(holeOf(filled).fill, { type: "void", width: 0.9, height: 2 });
    assert.equal(filled.openings.size, 1);
  });

  it("tells of an opening, a room and a wall that the layout does not have", () => {
    const room = (id: string, x: number) =>
      ({ id, outline: { type: "rectangle", x, z: 0, width: 4, depth: 4 } }) as const;
    const kinds = (options: Parameters<typeof saloonSpace>[1]): readonly string[] => {
      const { faults, openings } = lay(options);
      assert.equal(openings.size, 0);
      return faults.map(({ kind }) => kind);
    };
    assert.deepEqual(kinds({ opening: { id: "gate" } }), ["reference"]);
    assert.deepEqual(kinds({ opening: { wall: { from: "hall", to: "cellar" } } }), [
      "reference",
    ]);
    assert.deepEqual(kinds({ level: { rooms: [room("hall", 0), room("bar", 8)] } }), [
      "conflict",
    ]);
  });

  it("lays out only the entries that an installed opening stands on", () => {
    let reads: number = 0;
    const annex: IAutoMovieEnvironmentBuilding = {
      type: "building",
      wallThickness: 0.2,
      slabThickness: 0.1,
      finish: FINISH,
      get levels() {
        ++reads;
        return [
          {
            id: "low",
            height: 3,
            rooms: [
              { id: "store", outline: { type: "rectangle", x: 0, z: 0, width: 2, depth: 2 } },
            ],
          },
        ] as const;
      },
    };
    const entries = [{ type: "place", id: "annex", content: annex }] as const;
    assert.equal(lay({ entries }).openings.size, 1);
    assert.equal(reads, 0);
    // The same building is laid out once the opening's own stands on it.
    assert.equal(lay({ entries, place: { on: ["annex"] } }).openings.size, 1);
    assert.ok(reads > 0);
  });

  it("skips environment layout when no cuts or no matching walls exist", () => {
    let choiceReads: number = 0;
    const { layout, openings } = saloonSpace("plan");
    const countedLayout: IAutoMovieEnvironmentDeclaration = {
      ...(layout as IAutoMovieEnvironmentDeclaration),
      get choices() {
        ++choiceReads;
        return {};
      },
    };
    const empty = layPartSpace(countedLayout, [], new Map());
    assert.equal(empty.layout, countedLayout);
    assert.equal(empty.openings.size, 0);
    assert.deepEqual(empty.faults, []);
    assert.equal(choiceReads, 0);

    // A named installation with no usable cut must close its void, even if all cuts failed.
    const rejected = layPartSpace(countedLayout, openings!, new Map());
    const wing = rejected.layout.entries[0]!;
    assert.ok(wing.type === "place" && wing.content.type === "building");
    assert.deepEqual(wing.content.levels[0]!.openings, []);
    assert.equal(rejected.openings.size, 0);

    // A cut whose opening does not exist reports its reference fault without calling environmentLayout.
    let seedReads: number = 0;
    const missing = saloonSpace("plan", { opening: { id: "gate" } });
    const watched: IAutoMovieEnvironmentDeclaration = {
      ...(missing.layout as IAutoMovieEnvironmentDeclaration),
      get seed() {
        ++seedReads;
        return missing.layout!.seed;
      },
    };
    const missed = layPartSpace(watched, missing.openings!, new Map([[0, CUT]]));
    assert.equal(missed.layout, watched);
    assert.equal(missed.openings.size, 0);
    assert.deepEqual(missed.faults.map(({ kind }) => kind), ["reference"]);
    assert.equal(seedReads, 0);

    // Control: when an opening matches, environmentLayout runs and reads layout.seed once.
    const matched = saloonSpace("plan");
    let matchedSeedReads: number = 0;
    const watchedMatched: IAutoMovieEnvironmentDeclaration = {
      ...(matched.layout as IAutoMovieEnvironmentDeclaration),
      get seed() {
        ++matchedSeedReads;
        return matched.layout!.seed;
      },
    };
    const laid = layPartSpace(watchedMatched, matched.openings!, new Map([[0, CUT]]));
    assert.equal(laid.openings.size, 1);
    assert.ok(matchedSeedReads > 0);
  });

  it("repeats a child space by key along a relation", () => {
    const unitCube = (id: string, lenX: number): IAutoMoviePartSpace => ({
      type: "space",
      id,
      places: [{
        name: "body",
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        use: {
          part: {
            type: "leaf",
            element: {
              shape: { type: "box", width: lenX, height: 1, depth: 1 },
              weight: { type: "measured", kg: 5 },
              material: "wood",
            },
            ports: {
              front: { frame: { xyz: [-lenX / 2, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" },
              rear: { frame: { xyz: [lenX / 2, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "support" },
            },
          },
        },
      }],
      ports: {
        front: { anchor: ["body", "front"], accepts: "base" },
        rear: { anchor: ["body", "rear"], accepts: "support" },
      },
    });

    // 1. Ring of 60 chords on radius 30 m: total length = 120 * 30 * sin(3 deg) = 188.4094 m; 61 closes; open reports gap.
    const segment = unitCube("seg", 1);
    const runRing = (count: number, stepAngle?: number) =>
      resolvePartSpace({
        space: {
          type: "space",
          id: `ring-${count}`,
          places: [],
          children: [{
            name: "ring",
            space: segment,
            repeat: {
              count,
              keyPrefix: "s",
              relation: { type: "ring", radius: 30, ...(stepAngle !== undefined ? { stepAngle } : {}) },
            },
          }],
        },
      });

    const ring60 = runRing(60);
    assert.equal(ring60.success, true);
    assert.equal(ring60.value.occurrences.length, 60);
    let perimeter60 = 0;
    for (let i = 0; i < 60; ++i) {
      const a = ring60.value.occurrences[i]!.worldFrame.translation;
      const b = ring60.value.occurrences[(i + 1) % 60]!.worldFrame.translation;
      perimeter60 += hypotBinary64(b.x - a.x, b.z - a.z);
    }
    const exact60 = 120 * 30 * sinBinary64((3 * Math.PI) / 180);
    assert.ok(Math.abs(perimeter60 - exact60) < 1e-9);
    assert.ok(Math.abs(perimeter60 - 188.4094) < 1e-4);

    const ring61 = runRing(61);
    assert.equal(ring61.success, true);
    assert.equal(ring61.value.occurrences.length, 61);

    const openRing = runRing(59, 6);
    assert.equal(openRing.success, false);
    assert.equal(openRing.value?.occurrences.length, 59);
    assert.equal(openRing.errors.length, 1);
    assert.match(openRing.errors[0]!.reason, /does not close/i);
    assert.ok(Math.abs((openRing.errors[0]!.value as number) - 2 * 30 * sinBinary64((3 * Math.PI) / 180)) < 1e-6);

    // 2. Six heterogeneous cars chained via `$prev`: removing c2 couples c3 directly to c1 without shifting names.
    const carLengths: Record<string, number> = { c1: 4, c2: 7, c3: 5, c4: 6, c5: 3, c6: 8 };
    const carSpaces: Record<string, { readonly space: IAutoMoviePartSpace }> = {};
    for (const [k, len] of Object.entries(carLengths)) {
      carSpaces[k] = { space: unitCube(`car-${k}`, len) };
    }
    const runTrain = (keys: readonly string[]) =>
      resolvePartSpace({
        space: {
          type: "space",
          id: "train",
          places: [],
          children: [{
            name: "cars",
            space: unitCube("car-default", 4),
            repeat: {
              keys,
              relation: {
                type: "chain",
                first: { xyz: [2, 0, 0], xyzw: [0, 0, 0, 1] },
                step: { on: ["$prev", "rear"], by: ["front"] },
              },
              byKey: carSpaces,
            },
          }],
        },
      });

    const fullTrain = runTrain(["c1", "c2", "c3", "c4", "c5", "c6"]);
    assert.equal(fullTrain.success, true);
    // Centers: c1=2 (ends 4), c2=4+3.5=7.5 (ends 11), c3=11+2.5=13.5 (ends 16), c4=19 (22), c5=23.5 (25), c6=29 (33).
    assert.deepEqual(
      fullTrain.value.occurrences.map((o) => [o.path[1], Number(o.worldFrame.translation.x.toFixed(6))]),
      [["c1", 2], ["c2", 7.5], ["c3", 13.5], ["c4", 19], ["c5", 23.5], ["c6", 29]],
    );

    const droppedC2 = runTrain(["c1", "c3", "c4", "c5", "c6"]);
    assert.equal(droppedC2.success, true);
    // With c2 gone, c3 couples directly to c1's rear at x=4 -> c3 center = 4 + 2.5 = 6.5 (not 13.5).
    assert.deepEqual(
      droppedC2.value.occurrences.map((o) => [o.path[1], Number(o.worldFrame.translation.x.toFixed(6))]),
      [["c1", 2], ["c3", 6.5], ["c4", 12], ["c5", 16.5], ["c6", 22]],
    );

    for (const failed of ["c6", "c3"]) {
      const prior = carSpaces[failed]!;
      carSpaces[failed] = { space: { ...prior.space, ports: {
        ...prior.space.ports, front: { anchor: ["body", "front"], accepts: "support" },
      } } };
      const partial = runTrain(Object.keys(carLengths));
      assert.ok(!partial.success && partial.value);
      assert.deepEqual(partial.value.occurrences.map((o) => [o.path[1], o.worldFrame.translation.x]),
        [["c1", 2], ["c2", 7.5], ["c3", 13.5], ["c4", 19], ["c5", 23.5]].slice(0, failed === "c6" ? 5 : 2));
      assert.equal(partial.errors[0]!.kind, "conflict");
      assert.match(partial.errors[0]!.reason, /front/);
      if (failed === "c3") assert.match(partial.errors[1]!.reason, /c4.*c6/);
      carSpaces[failed] = prior;
      assert.deepEqual(runTrain(Object.keys(carLengths)), fullTrain);
    }

    // 3. Length + spacing span floors to fitting members, and zero members produce zero findings.
    const spanned = resolvePartSpace({
      space: {
        type: "space",
        id: "bay",
        places: [],
        children: [{
          name: "posts",
          space: segment,
          repeat: {
            span: { length: 10.7, spacing: 2.5 },
            keyPrefix: "p",
            relation: { type: "grid", columns: 4, stepX: 2.5, stepZ: 2.5 },
          },
        }],
      },
    });
    assert.equal(spanned.success, true);
    assert.equal(spanned.value.occurrences.length, 4);
    assert.deepEqual(
      spanned.value.occurrences.map((o) => o.path),
      [["posts", "p0", "body"], ["posts", "p1", "body"], ["posts", "p2", "body"], ["posts", "p3", "body"]],
    );

    const zeroSpan = resolvePartSpace({
      space: {
        type: "space",
        id: "empty",
        places: [],
        children: [
          { name: "a", space: segment, repeat: { keys: [], relation: { type: "grid", columns: 2, stepX: 2, stepZ: 2 } } },
          { name: "b", space: segment, repeat: { count: 0, relation: { type: "grid", columns: 2, stepX: 2, stepZ: 2 } } },
          { name: "c", space: segment, repeat: { span: { length: 1, spacing: 2.5 }, relation: { type: "grid", columns: 2, stepX: 2, stepZ: 2 } } },
        ],
      },
    });
    assert.equal(zeroSpan.success, true);
    assert.equal(zeroSpan.value.occurrences.length, 0);

    // 4. F24 rule: invalid authored count (-2 or 2.5) builds no member, keeps siblings standing, and emits 1 finding at count.
    for (const badCount of [-2, 2.5]) {
      const broken = resolvePartSpace({
        space: {
          type: "space",
          id: "invalid-count",
          places: [],
          children: [
            { name: "bad", space: segment, repeat: { count: badCount, relation: { type: "grid", columns: 2, stepX: 2, stepZ: 2 } } },
            { name: "sibling", space: segment, frame: { xyz: [10, 0, 0], xyzw: [0, 0, 0, 1] } },
          ],
        },
      });
      assert.equal(broken.success, false);
      assert.equal(broken.errors.length, 1);
      assert.deepEqual(broken.errors[0]!.segments, ["children", 0, "repeat", "count"]);
      assert.deepEqual(broken.value?.occurrences.map((o) => o.path), [["sibling", "body"]]);
    }

    // 5. Key-seeded B8 draw variation: removing one key preserves exact name and drawn frame of all other keys.
    const drawnHouse: IAutoMoviePartSpace = {
      type: "space",
      id: "house-draw",
      draw: {
        family: "house",
        units: { shiftX: "m" },
        bands: {
          shiftX: {
            minimum: 0.2,
            maximum: 1.8,
            unit: "m",
            source: { type: "estimate", reason: "chimney shift range" },
          },
        },
      },
      places: [{
        name: "chimney",
        frame: { xyz: [{ dimension: "shiftX" }, 0, 0], xyzw: [0, 0, 0, 1] },
        use: {
          part: {
            type: "leaf",
            element: {
              shape: { type: "box", width: 0.4, height: 1, depth: 0.4 },
              weight: { type: "measured", kg: 5 },
              material: "brick",
            },
            ports: {},
          },
        },
      }],
    };
    const drawStreet = (keys: readonly string[]) =>
      resolvePartSpace({
        space: {
          type: "space",
          id: "street-draw",
          seed: 4242,
          places: [],
          children: [{
            name: "houses",
            space: drawnHouse,
            repeat: {
              keys,
              relation: {
                type: "path",
                path: {
                  points: [{ x: 0, y: 0, z: 0 }, { x: 20, y: 0, z: 0 }],
                  join: "straight",
                },
                spacing: 5,
              },
            },
          }],
        },
      });
    const street3 = drawStreet(["h1", "h2", "h3"]);
    const street2 = drawStreet(["h1", "h3"]);
    assert.equal(street3.success, true);
    assert.equal(street2.success, true);
    const localDrawX = (res: typeof street3, key: string, idx: number) =>
      res.value!.occurrences.find((o) => o.path[1] === key)!.worldFrame.translation.x - idx * 5;
    // h1 and h3 keep identical drawn shiftX even after h2 is removed (independent of array index).
    near(localDrawX(street2, "h1", 0), localDrawX(street3, "h1", 0));
    near(localDrawX(street2, "h3", 1), localDrawX(street3, "h3", 2));
    assert.notEqual(localDrawX(street3, "h1", 0), localDrawX(street3, "h3", 2));

    // 6. Work proof: 40 and 80 equal members prepare 1 definition; 1-key edit with `previous` prepares only 1 member.
    const makeCountedHouse = (id: string, counter: { layouts: number }): IAutoMoviePartSpace => {
      const base = saloonSpace(id);
      const rawLayout = base.layout!;
      const watchedLayout = {
        ...rawLayout,
        get seed() {
          ++counter.layouts;
          return rawLayout.seed;
        },
      } as IAutoMoviePartSpace["layout"];
      return { ...base, layout: watchedLayout };
    };

    let singleDefReads: number = 0;
    for (const n of [40, 80]) {
      const counter = { layouts: 0 };
      const sharedHouse = makeCountedHouse(`house-${n}`, counter);
      const street = resolvePartSpace({
        space: {
          type: "space",
          id: `street-${n}`,
          places: [],
          children: [{
            name: "houses",
            space: sharedHouse,
            repeat: {
              count: n,
              keyPrefix: "h",
              relation: { type: "grid", columns: 10, stepX: 12, stepZ: 12 },
            },
          }],
        },
      });
      assert.equal(street.success, true);
      assert.equal(street.value.layouts.length, n);
      // 1 definition prepared for both N=40 and 2N=80 equal members (identical constant read count)!
      if (n === 40) {
        assert.ok(counter.layouts > 0 && counter.layouts <= 2);
        singleDefReads = counter.layouts;
      } else {
        assert.equal(counter.layouts, singleDefReads);
      }

      if (n === 40) {
        // Edit 1 key (`h5`) with `previous`: ONLY that 1 edited member prepares its definition!
        const editedHouse = makeCountedHouse("house-h5-edited", counter);
        counter.layouts = 0;
        const edited = resolvePartSpace({
          previous: street.value,
          space: {
            type: "space",
            id: "street-40",
            places: [],
            children: [{
              name: "houses",
              space: sharedHouse,
              repeat: {
                count: 40,
                keyPrefix: "h",
                relation: { type: "grid", columns: 10, stepX: 12, stepZ: 12 },
                byKey: { h5: { space: editedHouse } },
              },
            }],
          },
        });
        assert.equal(edited.success, true);
        assert.equal(edited.value.layouts.length, 40);
        assert.equal(counter.layouts, singleDefReads);
      }
    }

    // Control: 40 distinct house definitions exceed the O(1) bound (40x single definition preparations).
    const controlCounter = { layouts: 0 };
    const distinctByKey: Record<string, { readonly space: IAutoMoviePartSpace }> = {};
    const keys40 = Array.from({ length: 40 }, (_, i) => `k${i}`);
    for (const k of keys40) distinctByKey[k] = { space: makeCountedHouse(`house-${k}`, controlCounter) };
    const controlRes = resolvePartSpace({
      space: {
        type: "space",
        id: "street-control",
        places: [],
        children: [{
          name: "houses",
          space: makeCountedHouse("unused-base", { layouts: 0 }),
          repeat: {
            keys: keys40,
            relation: { type: "grid", columns: 10, stepX: 12, stepZ: 12 },
            byKey: distinctByKey,
          },
        }],
      },
    });
    assert.equal(controlRes.success, true);
    assert.equal(controlCounter.layouts, 40 * singleDefReads);
  });
});
