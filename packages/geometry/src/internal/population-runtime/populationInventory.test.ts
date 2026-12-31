import { qclose } from "@automovie/config";
import type {
  IAutoMovieModel,
  IAutoMoviePopulationDesign,
  IAutoMovieWorldSurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryPopulationRuntime } from "../../populationRuntime/AutoMovieGeometryPopulationRuntime";
import { createModel } from "../test/engine/createModel";
import { watchPlaces } from "../test/population/watchPlaces";
import { modelRootRadius } from "./modelRootRadius";
import { prepareFootprintReach } from "./prepareFootprintReach";

const { populationInventory, preparePopulationSlot, selectInstancePrototype } =
  AutoMovieGeometryPopulationRuntime;

function unit(
  id: string,
  overrides: Partial<IAutoMoviePopulationDesign> = {},
): IAutoMoviePopulationDesign {
  return {
    id,
    model: "member",
    count: 2,
    layout: { kind: "grid", rows: 1, columns: 2, spacing: { x: 1, z: 1 } },
    anchor: { x: 0, y: 0, z: 0 },
    facingDeg: 0,
    seed: 1,
    ...overrides,
  };
}

const projectionRadii: ReadonlyMap<string, number> = new Map([["member", 0.5]]);

describe("an inventory of populations beside what is wrong with it", () => {
  test("keeps the heroes that can stand and every member", () => {
    const answer = populationInventory({
      projectionRadii,
      populations: [
        unit("guard", {
          count: 3,
          heroes: [
            { slot: 5, actor: "far" },
            { slot: 1, actor: "a" },
            { slot: 1, actor: "b" },
            { slot: 0, actor: "a" },
          ],
        }),
      ],
    });
    assert.ok(!answer.success);
    const { count, anonymousCount, heroes, bounds } = answer.value.guard!;
    assert.deepEqual(heroes.map(({ slot, actor }) => [slot, actor]), [[1, "a"]]);
    assert.deepEqual([count, anonymousCount], [3, 2]);
    // The third member stands in a second row, one metre deeper.
    assert.equal(bounds.max.z, 1);
    assert.deepEqual(
      answer.errors.map(({ path }) => path),
      [
        "$input.populations[0].count",
        "$input.populations[0].heroes[0].slot",
        "$input.populations[0].heroes[2].slot",
        "$input.populations[0].heroes[3].actor",
      ],
    );
  });

  test("keeps the member behind a hero that stands for a time", () => {
    const { value } = populationInventory({
      projectionRadii,
      populations: [
        unit("guard", {
          count: 4,
          layout: { kind: "grid", rows: 1, columns: 4, spacing: { x: 1, z: 1 } },
          heroes: [{ slot: 2, actor: "late", from: 5 }, { slot: 1, actor: "guest", from: 1, to: 3 }, { slot: 0, actor: "lead" }],
        }),
      ],
    });
    const record = value.guard!;
    assert.deepEqual(record.heroes.map(({ transform: _, ...hero }) => hero), [
      { slot: 0, actor: "lead" }, { slot: 1, actor: "guest", from: 1, to: 3 }, { slot: 2, actor: "late", from: 5 },
    ]);
    // The hero without a time alone takes its slot out of the crowd.
    assert.deepEqual([record.count, record.anonymousCount], [4, 3]);
    assert.deepEqual(record.chunks.map(({ anonymousCount }) => anonymousCount), [3]);
    const member = preparePopulationSlot(record);
    assert.deepEqual([0, 1, 2].map((slot) => [member(slot).actor, member(slot).node]), [
      ["lead", "lead"], [null, "population:guard:slot:000001"], [null, "population:guard:slot:000002"],
    ]);
    // The hero stands where the member does.
    assert.deepEqual(record.heroes[1]!.transform.translation, member(1).position);
  });

  test("tells a model of unknown size once and gives it the size zero", () => {
    const answer = populationInventory({ populations: [unit("b"), unit("a")] });
    assert.ok(!answer.success);
    assert.deepEqual(Object.keys(answer.value), ["a", "b"]);
    assert.equal(answer.value.a!.projectionRadius, 0);
    assert.deepEqual(
      answer.errors.map(({ path }) => path),
      ['$input.projectionRadii["member"]'],
    );
  });

  test("leaves out a population without a place, and the others stand and can be read", () => {
    const answer = populationInventory({
      projectionRadii,
      world: { routes: [{ id: "point", waypoints: [{ x: 4, z: 7 }], width: 1 }] },
      populations: [
        unit("lost", { layout: { kind: "path", along: { route: "nowhere" } } }),
        unit("post", { layout: { kind: "path", along: { route: "point" }, lateralJitter: 1 } }),
        unit("field", { layout: { kind: "scatter", over: { radius: 3 } } }),
      ],
    });
    assert.ok(!answer.success);
    assert.deepEqual(Object.keys(answer.value), ["field", "post"]);
    assert.deepEqual(preparePopulationSlot(answer.value.post!)(0).position, {
      x: 4,
      y: 0,
      z: 7,
    });
    assert.deepEqual(
      answer.errors.map(({ path }) => path),
      [
        "$input.populations[0].layout.along.route",
        "$input.populations[0]",
        "$input.populations[1].layout.along.route",
      ],
    );
  });

  test("keeps the last of two populations of one id, and answers an empty list", () => {
    const answer = populationInventory({
      projectionRadii,
      populations: [unit("a"), unit("a", { count: 1 })],
    });
    assert.ok(!answer.success);
    assert.equal(answer.value.a!.count, 1);
    assert.deepEqual(answer.errors.map(({ path }) => path), ["$input.populations[1].id"]);
    assert.deepEqual(populationInventory({ populations: [] }), { success: true, value: {} });
  });

  test("chooses a model from a broken table, and none from an empty one", () => {
    const elm = { id: "elm", model: "elm", weight: 0 };
    const drawn = selectInstancePrototype(
      { id: "grove", seed: 1, prototypes: [elm] },
      0,
      "ghost",
    );
    assert.ok(!drawn.success);
    assert.equal(drawn.value, elm);
    assert.deepEqual(
      drawn.errors.map(({ path }) => path),
      ["$input.explicit", "$input.prototypes"],
    );
    assert.equal(
      selectInstancePrototype({ id: "grove", seed: 1, prototypes: [] }, 0).value,
      null,
    );
  });

  test("measures each model once, however many populations and prototypes show it", () => {
    let reads: number = 0;
    const watch = (id: string, half: number): IAutoMovieModel => {
      const { parts, ...model } = createModel();
      const [part] = parts;
      const cube: IAutoMovieModel["parts"] = [{
        ...part!, geometry: { type: "primitive", shape: { type: "box", width: 2 * half, height: 2 * half, depth: 2 * half } },
      }];
      return {
        ...model,
        id,
        get parts(): IAutoMovieModel["parts"] {
          ++reads;
          return cube;
        },
      };
    };
    const models: ReadonlyMap<string, IAutoMovieModel> = new Map([["small", watch("small", 1)], ["great", watch("great", 2)]]);
    for (const model of models.values()) modelRootRadius(model);
    const once: number = reads;
    assert.ok(once > 0);
    for (const count of [4, 8]) {
      reads = 0;
      const { value } = populationInventory({
        models,
        // A model whose digest is known is read for its size alone.
        modelDigests: new Map([["small", "sha256:small"], ["great", "sha256:great"]]),
        populations: Array.from({ length: count }, (_, i) =>
          unit(`u${i}`, { model: "small", ...(i % 2 === 0 && { prototypes: [{ id: "g", model: "great", weight: 1 }] }) })),
      });
      assert.equal(reads, once);
      // The corner of a cube lies √3 half edges from its middle.
      for (let i: number = 0; i < count; ++i)
        assert.ok(Math.abs(value[`u${i}`]!.projectionRadius - (i % 2 === 0 ? 2 : 1) * Math.sqrt(3)) <= 1e-12);
      // Measured at each occurrence, the models are read more often.
      reads = 0;
      for (let i: number = 0; i < count; ++i)
        for (const id of i % 2 === 0 ? ["small", "great"] : ["small"]) modelRootRadius(models.get(id)!);
      assert.ok(reads > once);
    }
  });

  test("measures no model whose size and digest are known, through an edit of its colours and the undo", () => {
    let reads: number = 0;
    const { parts, ...rest } = createModel();
    const models: ReadonlyMap<string, IAutoMovieModel> = new Map([["member", {
      ...rest,
      get parts(): IAutoMovieModel["parts"] {
        ++reads;
        return parts;
      },
    }]]);
    const known = { projectionRadii, modelDigests: new Map([["member", "sha256:member"]]) };
    const compile = (colour: string) => populationInventory({
      ...known,
      models,
      populations: [unit("a", { variation: { scale: { min: 1, max: 1 }, palette: [colour], traits: [] } })],
    }).value.a!;
    const [red, blue, undone] = ["#ff0000", "#0000ff", "#ff0000"].map(compile);
    assert.equal(reads, 0);
    assert.deepEqual(undone, red);
    assert.notEqual(blue!.digest, red!.digest);
    // The colour moves nobody and changes no size.
    assert.deepEqual([blue!.bounds, blue!.projectionRadius], [red!.bounds, red!.projectionRadius]);
    // A model of unknown size is measured.
    populationInventory({ models, modelDigests: known.modelDigests, populations: [unit("a")] });
    assert.ok(reads > 0);
  });

  test("measures the reach of each surface once, however many units it does not carry", () => {
    const square = (id: string, at: number): IAutoMovieWorldSurface => ({
      id, walkable: true, height: { kind: "constant", value: 1 },
      polygon: [{ x: at - 2, z: -2 }, { x: at + 2, z: -2 }, { x: at + 2, z: 2 }, { x: at - 2, z: 2 }],
    });
    let reads: number = 0;
    const distant: IAutoMovieWorldSurface = {
      ...square("distant", 0),
      polygon: square("distant", 900).polygon.map(({ x, z }) => ({ get x() { ++reads; return x; }, z })),
    };
    prepareFootprintReach(distant.polygon);
    const once: number = reads;
    assert.ok(once > 0);
    for (const count of [1, 4, 8]) {
      reads = 0;
      const { value } = populationInventory({
        projectionRadii,
        world: { surfaces: [distant, ...Array.from({ length: count }, (_, i) => square(`s${i}`, 10 * i))] },
        populations: Array.from({ length: count }, (_, i) => unit(`u${i}`, { grounded: true, anchor: { x: 10 * i, y: 0, z: 0 } })),
      });
      // Each unit stands on its own surface alone.
      for (let i: number = 0; i < count; ++i)
        assert.deepEqual(value[`u${i}`]!.ground.map(({ id }) => id), [`s${i}`]);
      assert.equal(reads, once);
    }
    // Measured for each unit, the distant surface is read as often as there are units.
    reads = 0;
    for (let i: number = 0; i < 8; ++i) prepareFootprintReach(distant.polygon);
    assert.equal(reads, 8 * once);
  });

  test("places each member once in every layout that a cue sends a grounded unit to", () => {
    const far: IAutoMovieWorldSurface = {
      id: "far", walkable: true, height: { kind: "constant", value: 1 },
      polygon: [{ x: 90, z: -5 }, { x: 110, z: -5 }, { x: 110, z: 5 }, { x: 90, z: 5 }],
    };
    const near: IAutoMovieWorldSurface = {
      ...far, id: "near", polygon: far.polygon.map(({ x, z }) => ({ x: x - 100, z })),
    };
    for (const count of [8, 16]) {
      const reads: number[] = [0, 0];
      const layouts = reads.map((_, at) =>
        watchPlaces(
          Array.from({ length: count }, (_, i) => ({ x: 100 * at + i / count, y: 0, z: 0 })),
          (): void => void ++reads[at],
        ));
      const compile = (grounded: boolean) => populationInventory({
        projectionRadii,
        world: { surfaces: [near, far] },
        // Two cues of one layout lay it out once, and the cue of another unit does not count.
        motions: [
          ...layouts.map((layout) => ({ formation: "guard", layout })),
          { formation: "guard", layout: layouts[0]! }, { formation: "other", layout: layouts[1]! },
        ],
        populations: [unit("guard", { count, grounded, layout: { kind: "grid", rows: 1, columns: count, spacing: { x: 0.1, z: 1 } } })],
      }).value.guard!;
      // The second layout reaches the far surface.
      assert.deepEqual(compile(true).ground.map(({ id }) => id), ["near", "far"]);
      assert.deepEqual(reads, [count, count]);
      reads.fill(0);
      assert.deepEqual(compile(false).ground, []);
      assert.deepEqual(reads, [0, 0]);
    }
  });

  test("stands on its place where no surface of the world reaches it, through an edit and the undo", () => {
    const slope = (id: string, at: number, slopeX: number): IAutoMovieWorldSurface => ({
      id, walkable: true, height: { kind: "plane", originHeight: 3, slopeX, slopeZ: 0 },
      polygon: [{ x: at - 5, z: -5 }, { x: at + 5, z: -5 }, { x: at + 5, z: 5 }, { x: at - 5, z: 5 }],
    });
    const compile = (worldAt: number, slopeX: number, cued: boolean = false) => populationInventory({
      projectionRadii,
      world: { surfaces: [slope("world", worldAt, 0)] },
      place: { surfaces: [slope("place", 0, slopeX)] },
      ...(cued && {
        motions: [{
          formation: "guard",
          layout: watchPlaces([100, 101].map((x) => ({ x, y: 0, z: 0 })), (): void => {}),
        }],
      }),
      populations: [unit("guard", { grounded: true, lean: 1, heroes: [{ slot: 1, actor: "guest", from: 1 }] })],
    }).value.guard!;
    const heights = (record: ReturnType<typeof compile>): readonly number[] =>
      [0, 1].map((slot) => preparePopulationSlot(record)(slot).position.y);
    const first = compile(100, 1);
    assert.deepEqual(first.ground.map(({ id }) => id), ["place"]);
    // The members stand half a metre to either side of the anchor, whose height they keep.
    assert.deepEqual(heights(first), [-0.5, 0.5]);
    const [hero] = first.heroes;
    const member = preparePopulationSlot(first)(1);
    assert.deepEqual(hero!.transform.translation, member.position);
    assert.ok(qclose(hero!.transform.rotation, member.rotation, 1e-12));
    // A cue to a surface of the world does not take the floor from under the resting members.
    assert.deepEqual(compile(100, 1, true).ground, first.ground);
    const edited = compile(100, 2);
    assert.deepEqual(heights(edited), [-1, 1]);
    assert.notEqual(edited.digest, first.digest);
    assert.deepEqual(compile(100, 1), first);
    // A surface of the world that reaches them comes before the place.
    const world = compile(0, 1);
    assert.deepEqual(world.ground.map(({ id }) => id), ["world"]);
    assert.deepEqual(heights(world), [0, 0]);
  });
});
