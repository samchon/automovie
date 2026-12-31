import { nclose, qclose, throwsError, vclose } from "@automovie/config";
import type {
  IAutoMovieCompiledPopulation,
  IAutoMoviePopulationDesign,
  IAutoMoviePopulationLayoutPath,
  IAutoMoviePopulationMembers,
  IAutoMoviePopulationSlot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  IAutoMovieWorldSurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createSourceOracle } from "../internal/population-runtime/createSourceOracle";
import { selectInstancePrototype } from "../internal/population-runtime/selectInstancePrototype";
import { INSTANCE_SLOT_TEST_ROAD } from "../internal/test/population/INSTANCE_SLOT_TEST_ROAD";
import { createInstanceVariationPlacement } from "../internal/test/population/createInstanceVariationPlacement";
import { instanceSlotTestExplicit } from "../internal/test/population/instanceSlotTestExplicit";
import { instanceSlotTestLattice } from "../internal/test/population/instanceSlotTestLattice";
import { instanceSlotTestOnRoad } from "../internal/test/population/instanceSlotTestOnRoad";
import { instanceSlotTestPlacement } from "../internal/test/population/instanceSlotTestPlacement";
import { instanceSlotTestScatter } from "../internal/test/population/instanceSlotTestScatter";
import { sampleInstanceVariationSlots } from "../internal/test/population/sampleInstanceVariationSlots";
import { AutoMovieGeometryQuaternion } from "../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryWorld } from "../space/AutoMovieGeometryWorld";
import { AutoMovieGeometryPopulationChunkSize } from "./AutoMovieGeometryPopulationChunkSize";
import { AutoMovieGeometryPopulationRuntime } from "./AutoMovieGeometryPopulationRuntime";

const { materializeCompiledPopulation, preparePopulationSlot } =
  AutoMovieGeometryPopulationRuntime;

/** Rounding of a few products of lengths up to some tens of metres. */
const EPSILON: number = 1e-12;

const PROTOTYPES: IAutoMoviePopulationMembers["prototypes"] = [
  { id: "default", model: "body", weight: 1 },
  { id: "tall", model: "tall-body", weight: 2 },
  { id: "short", model: "short-body", weight: 1 },
];

/** A share `p` of `n` independent draws has the standard error √(p(1 − p) / n). */
function assertShare(share: number, p: number, n: number): void {
  assert.ok(
    Math.abs(share - p) <= 5 * Math.sqrt((p * (1 - p)) / n),
    `${share} of ${n} draws, expected ${p}`,
  );
}

function shareOf(
  members: readonly Pick<IAutoMoviePopulationSlot, "prototype">[],
  id: string,
): number {
  return (
    members.filter(({ prototype }): boolean => prototype === id).length /
    members.length
  );
}

function design(
  overrides: Partial<IAutoMoviePopulationDesign> = {},
): IAutoMoviePopulationDesign {
  return {
    id: "unit",
    model: "member",
    count: 6,
    layout: { kind: "grid", rows: 2, columns: 3, spacing: { x: 2, z: 3 } },
    anchor: { x: 10, y: 1, z: -5 },
    facingDeg: 90,
    seed: 5,
    ...overrides,
  };
}

const RADII: ReadonlyMap<string, number> = new Map([["member", 0.5]]);

describe("AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation", () => {
  test("keeps the heroes in slot order at the places of their slots", () => {
    const compiled: IAutoMovieCompiledPopulation = materializeCompiledPopulation({
      population: design({
        heroes: [
          { slot: 4, actor: "rear" },
          { slot: 0, actor: "front" },
        ],
      }),
      projectionRadii: RADII,
    });
    assert.deepEqual(
      compiled.heroes.map(({ slot, actor }) => [slot, actor]),
      [
        [0, "front"],
        [4, "rear"],
      ],
    );
    // A heading of a quarter turn carries local +Z to world +X and local +X to world -Z.
    assert.ok(vclose(compiled.heroes[0]!.transform.translation, { x: 10, y: 1, z: -3 }, EPSILON));
    assert.ok(vclose(compiled.heroes[1]!.transform.translation, { x: 13, y: 1, z: -5 }, EPSILON));
    assert.ok(vclose(compiled.bounds.min, { x: 10, y: 1, z: -7 }, EPSILON));
    assert.ok(vclose(compiled.bounds.max, { x: 13, y: 1, z: -3 }, EPSILON));
    assert.deepEqual([compiled.count, compiled.anonymousCount], [6, 4]);
    assert.equal(compiled.projectionRadius, 0.5);
    const member = preparePopulationSlot(compiled);
    assert.deepEqual([member(0).node, member(0).actor], ["front", "front"]);
    assert.deepEqual([member(1).node, member(1).actor], ["population:unit:slot:000001", null]);
  });

  test("heads the table of models with the model of the population", () => {
    const compiled: IAutoMovieCompiledPopulation = materializeCompiledPopulation({
      population: design({ prototypes: [{ id: "tall", model: "tall", weight: 2 }] }),
      projectionRadii: new Map([
        ["member", 0.5],
        ["tall", 0.75],
      ]),
    });
    assert.deepEqual(
      compiled.prototypes.map(({ id, model, weight }) => [id, model, weight]),
      [
        ["default", "member", 1],
        ["tall", "tall", 2],
      ],
    );
    assert.equal(compiled.projectionRadius, 0.75);
  });

  test("cuts the members into chunks that count their own anonymous ones", () => {
    const size: number = AutoMovieGeometryPopulationChunkSize;
    const { chunks } = materializeCompiledPopulation({
      population: design({
        count: size + 2,
        layout: { kind: "grid", rows: 1, columns: size + 2, spacing: { x: 1, z: 1 } },
        heroes: [{ slot: size, actor: "last" }],
      }),
      projectionRadii: RADII,
    });
    assert.deepEqual(
      chunks.map(({ start, count, anonymousCount }) => [start, count, anonymousCount]),
      [
        [0, size, size],
        [size, 2, 1],
      ],
    );
  });

  test("carries the ground under it where it is grounded, and no other", () => {
    const patch = (id: string, x: number): IAutoMovieWorldSurface => ({
      id,
      polygon: [
        { x: x - 20, z: -20 },
        { x: x + 20, z: -20 },
        { x: x + 20, z: 20 },
        { x: x - 20, z: 20 },
      ],
      height: { kind: "constant", value: 0 },
      walkable: true,
    });
    const world = { surfaces: [patch("near", 0), patch("far", 100)] };
    const compile = (grounded: boolean): string[] =>
      materializeCompiledPopulation({
        population: design({ grounded }),
        projectionRadii: RADII,
        world,
      }).ground.map(({ id }) => id);
    assert.deepEqual(compile(true), ["near"]);
    assert.deepEqual(compile(false), []);
  });

  test("has one digest for one design, another for another, and shares nothing with it", () => {
    const population: IAutoMoviePopulationDesign = design();
    const compile = (input: IAutoMoviePopulationDesign): IAutoMovieCompiledPopulation =>
      materializeCompiledPopulation({ population: input, projectionRadii: RADII });
    const compiled: IAutoMovieCompiledPopulation = compile(population);
    assert.deepEqual(compile(structuredClone(population)), compiled);
    assert.notEqual(compile(design({ seed: 6 })).digest, compiled.digest);
    population.layout = { kind: "scatter", over: { radius: 1 } };
    population.anchor.x = 0;
    assert.equal(compiled.layout.kind, "grid");
    assert.equal(compiled.anchor.x, 10);
  });
});

describe("AutoMovieGeometryPopulationRuntime.preparePopulationSlot", () => {
  test("lays a grid in the frame of the population, turned about the anchor and raised by layers", () => {
    const at = preparePopulationSlot(instanceSlotTestPlacement());
    assert.ok(vclose(at(0).position, { x: 10, y: 1, z: -3 }, EPSILON));
    assert.ok(vclose(at(4).position, { x: 13, y: 1, z: -5 }, EPSILON));
    assert.deepEqual([at(4).slot, at(4).node], [4, "population:trees:slot:000004"]);
    const layered = preparePopulationSlot(instanceSlotTestLattice());
    assert.deepEqual(layered(0).position, { x: -0.5, y: 0, z: 0 });
    assert.deepEqual(layered(7).position, { x: 0.5, y: 2, z: 3 });
  });

  test("turns a scatter about its anchor inside its disk", () => {
    const level: IAutoMovieVector3[] = sampleInstanceVariationSlots(instanceSlotTestScatter(0)).map(({ position }) => position);
    const turned: IAutoMovieVector3[] = sampleInstanceVariationSlots(instanceSlotTestScatter(90)).map(({ position }) => position);
    level.forEach((point, slot): void => {
      assert.ok(Math.hypot(point.x - 3, point.z - 4) <= 5 + EPSILON);
      assert.ok(
        vclose(turned[slot]!, { x: 3 + (point.z - 4), y: 0, z: 4 - (point.x - 3) }, EPSILON),
      );
    });
  });

  test("takes what an explicit member states and the population's own for the rest", () => {
    const quarterAboutX: IAutoMovieQuaternion = {
      x: Math.SQRT1_2,
      y: 0,
      z: 0,
      w: Math.SQRT1_2,
    };
    const at = preparePopulationSlot(instanceSlotTestExplicit(quarterAboutX));
    const oak: IAutoMoviePopulationSlot = at(0);
    assert.equal(oak.node, "population:trees:oak");
    assert.deepEqual(oak.position, { x: 11, y: 2, z: 3 });
    assert.ok(qclose(oak.rotation, quarterAboutX, EPSILON));
    assert.deepEqual(oak.scale3, { x: 2, y: 3, z: 4 });
    assert.deepEqual(
      [oak.palette, oak.traits.height, oak.visible, oak.prototype],
      ["#aa0000", 9, false, "default"],
    );
    const elm: IAutoMoviePopulationSlot = at(1);
    assert.deepEqual([elm.palette, elm.visible], ["#336633", true]);
    assert.ok(elm.traits.height! >= 1 && elm.traits.height! <= 2);
    assert.ok(qclose(elm.rotation, { x: 0, y: 0, z: 0, w: 1 }, EPSILON));
    assert.ok(throwsError(() => at(2), "slot 2 has no place in its layout"));
  });

  test("spaces the members of a route by its length, whatever the heading, and jitters them across it", () => {
    // Thirty metres of road: four members at 3.75, 11.25, 18.75 and 26.25 m.
    const places: readonly IAutoMovieVector3[] = [
      { x: 3.75, y: 2, z: 0 },
      { x: 10, y: 2, z: 1.25 },
      { x: 10, y: 2, z: 8.75 },
      { x: 3.75, y: 2, z: 10 },
    ];
    for (const facingDeg of [0, 45])
      sampleInstanceVariationSlots(instanceSlotTestOnRoad({ facingDeg })).forEach(({ position }, slot): void =>
        assert.ok(vclose(position, places[slot]!, EPSILON), `slot ${slot} at ${facingDeg}`),
      );
    const jittered = preparePopulationSlot(
      instanceSlotTestOnRoad({ layout: { kind: "path", along: { route: "road" }, lateralJitter: 1 } }),
    );
    const first: IAutoMovieVector3 = jittered(0).position;
    assert.ok(nclose(first.x, 3.75, EPSILON) && Math.abs(first.z) <= 1 + EPSILON);
    const second: IAutoMovieVector3 = jittered(1).position;
    assert.ok(nclose(second.z, 1.25, EPSILON) && Math.abs(second.x - 10) <= 1 + EPSILON);
  });

  test("faces the members of a path by its direction, on top of the heading of the population", () => {
    const facing = (layout: Partial<IAutoMoviePopulationLayoutPath>, facingDeg: number): IAutoMovieVector3[] =>
      sampleInstanceVariationSlots(
        instanceSlotTestOnRoad({ facingDeg, layout: { kind: "path", along: { route: "road" }, ...layout } }),
      ).map(({ rotation }) =>
        AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 }),
      );
    // The road runs along +X, then +Z, then back along -X.
    const ways: readonly IAutoMovieVector3[] = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 0, y: 0, z: 1 },
      { x: -1, y: 0, z: 0 },
    ];
    for (const facingDeg of [0, 45])
      facing({ facing: 0 }, facingDeg).forEach((way, slot) =>
        assert.ok(vclose(way, ways[slot]!, EPSILON), `slot ${slot} at ${facingDeg}`),
      );
    // The left of +X is -Z, and without `facing` all keep the heading of the unit.
    assert.ok(vclose(facing({ facing: 90 }, 0)[0]!, { x: 0, y: 0, z: -1 }, EPSILON));
    for (const way of facing({}, 90)) assert.ok(vclose(way, { x: 1, y: 0, z: 0 }, EPSILON));
  });

  test("refuses a slot without a place and stands on the point of a route without length", () => {
    const at = preparePopulationSlot(instanceSlotTestPlacement());
    assert.equal(at(5).slot, 5);
    assert.ok(throwsError(() => at(6), "slot 6 is outside 0..5"));
    assert.ok(throwsError(() => at(-1), "slot -1 is outside 0..5"));
    for (const routes of [[], [{ ...INSTANCE_SLOT_TEST_ROAD, id: "lane" }]])
      assert.ok(
        throwsError(
          () => preparePopulationSlot(instanceSlotTestOnRoad({ routes }))(0),
          "slot 0 has no place in its layout",
        ),
      );
    const point = { x: 1, z: 1 };
    for (const waypoints of [[point], [point, point]]) {
      const routes = [{ ...INSTANCE_SLOT_TEST_ROAD, waypoints }];
      assert.ok(
        vclose(
          preparePopulationSlot(instanceSlotTestOnRoad({ routes }))(0).position,
          { x: 1, y: 2, z: 1 },
          EPSILON,
        ),
      );
      assert.equal(
        AutoMovieGeometryPopulationRuntime.populationRoom(instanceSlotTestOnRoad().layout, routes),
        1,
      );
    }
  });

  test("needs a swatch from the palette or from the member", () => {
    const variation = { scale: { min: 1, max: 1 }, palette: [], traits: [] };
    assert.ok(
      throwsError(() => preparePopulationSlot(instanceSlotTestPlacement({ variation }))(0), "has an empty palette"),
    );
    const only = {
      id: "only",
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
      palette: "#123456",
    };
    assert.equal(
      preparePopulationSlot(
        instanceSlotTestPlacement({ count: 1, variation, layout: { kind: "explicit", transforms: [only] } }),
      )(0).palette,
      "#123456",
    );
  });

  test("draws every value inside its range, by the seed and in any order", () => {
    const population: IAutoMoviePopulationMembers = createInstanceVariationPlacement();
    const members: IAutoMoviePopulationSlot[] = sampleInstanceVariationSlots(population);
    for (const { scale, scale3, traits, motionPhase, prototype, visible } of members) {
      assert.ok(scale >= 0.5 && scale <= 1.5);
      assert.deepEqual(scale3, { x: scale, y: scale, z: scale });
      assert.ok(traits.lean! >= -1 && traits.lean! <= 1);
      assert.ok(motionPhase >= 0 && motionPhase < 1);
      assert.deepEqual([prototype, visible], ["default", true]);
    }
    assert.equal(new Set(members.map(({ palette }) => palette)).size, 3);
    const read = preparePopulationSlot(population);
    for (let slot: number = population.count - 1; slot >= 0; --slot)
      assert.deepEqual(read(slot), members[slot]);
    const reseeded: IAutoMoviePopulationSlot[] = sampleInstanceVariationSlots(createInstanceVariationPlacement({ seed: 54_321 }));
    assert.ok(
      members.filter(({ scale }, slot) => scale !== reseeded[slot]!.scale).length >
        members.length * 0.9,
    );
  });

  test("states a value of zero width exactly and shares the phase that a variation asks", () => {
    const fixed: IAutoMoviePopulationSlot[] = sampleInstanceVariationSlots(
      createInstanceVariationPlacement({
        count: 64,
        variation: {
          scale: { min: 1.2, max: 1.2 },
          palette: ["#111111"],
          traits: [{ name: "lean", min: 0.25, max: 0.25 }],
          phase: 0,
        },
      }),
    );
    for (const { scale, traits, motionPhase } of fixed)
      assert.deepEqual([scale, traits.lean, motionPhase], [1.2, 0.25, 0]);
  });

  test("applies the heading before the offset of a member", () => {
    const half: number = Math.SQRT1_2;
    const sin15: number = Math.sin(Math.PI / 12);
    const cos15: number = Math.cos(Math.PI / 12);
    const still = { min: 0, max: 0 };
    for (const { rotation } of sampleInstanceVariationSlots(createInstanceVariationPlacement({ count: 16, facingDeg: 90 })))
      assert.ok(qclose(rotation, { x: 0, y: half, z: 0, w: half }, EPSILON));
    const variation = {
      ...createInstanceVariationPlacement().variation,
      rotationDeg: { x: { min: 30, max: 30 }, y: still, z: still },
    };
    for (const { rotation } of sampleInstanceVariationSlots(createInstanceVariationPlacement({ count: 16, facingDeg: 90, variation })))
      assert.ok(
        qclose(
          rotation,
          { x: half * sin15, y: half * cos15, z: -half * sin15, w: half * cos15 },
          EPSILON,
        ),
      );
  });

  test("draws the scale of each axis on its own", () => {
    const min: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    const members: IAutoMoviePopulationSlot[] = sampleInstanceVariationSlots(
      createInstanceVariationPlacement({
        variation: {
          ...createInstanceVariationPlacement().variation,
          scale3: { min, max: { x: 1.5, y: 2.5, z: 3.5 } },
        },
      }),
    );
    for (const { scale3 } of members)
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(scale3[axis] >= min[axis] && scale3[axis] <= min[axis] + 0.5);
    assert.ok(
      members.filter(({ scale3 }) => scale3.x - 1 !== scale3.y - 2).length >
        members.length * 0.9,
    );
  });

  test("shows the share of the members that the visibility asks", () => {
    const shown = (visibleProbability: number): number => {
      const members: IAutoMoviePopulationSlot[] = sampleInstanceVariationSlots(
        createInstanceVariationPlacement({ variation: { ...createInstanceVariationPlacement().variation, visibleProbability } }),
      );
      return members.filter(({ visible }) => visible).length / members.length;
    };
    assert.equal(shown(0), 0);
    assert.equal(shown(1), 1);
    assertShare(shown(0.3), 0.3, 2_000);
  });

  test("draws the models by weight, before and after compilation", () => {
    const direct: IAutoMoviePopulationSlot[] = sampleInstanceVariationSlots(createInstanceVariationPlacement({ prototypes: PROTOTYPES }));
    const { id, model, count, layout, anchor, facingDeg, seed, variation } = {
      ...createInstanceVariationPlacement(),
      model: "body",
    };
    const compiled: IAutoMoviePopulationSlot[] = sampleInstanceVariationSlots(
      materializeCompiledPopulation({
        population: {
          id,
          model,
          count,
          layout,
          anchor,
          facingDeg,
          seed,
          variation,
          prototypes: PROTOTYPES.slice(1),
        },
        projectionRadii: new Map(PROTOTYPES.map(({ model }) => [model, 0.5])),
      }),
    );
    for (const members of [direct, compiled]) {
      assertShare(shareOf(members, "default"), 0.25, 2_000);
      assertShare(shareOf(members, "tall"), 0.5, 2_000);
      assertShare(shareOf(members, "short"), 0.25, 2_000);
      for (const { prototype, model } of members)
        assert.equal(model, PROTOTYPES.find((entry) => entry.id === prototype)!.model);
    }
  });

  test("gives a member the prototype that it names and refuses a missing one", () => {
    const named = (prototype: string): IAutoMoviePopulationMembers =>
      createInstanceVariationPlacement({
        count: 1,
        prototypes: PROTOTYPES,
        layout: {
          kind: "explicit",
          transforms: [
            {
              id: "named",
              translation: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
              prototype,
            },
          ],
        },
      });
    assert.equal(preparePopulationSlot(named("short"))(0).model, "short-body");
    assert.ok(
      throwsError(
        () => preparePopulationSlot(named("ghost"))(0),
        'Population "crowd" slot 0 references missing prototype "ghost"',
      ),
    );
  });
});

describe("selectInstancePrototype", () => {
  const COUNT: number = 2_000;

  /** The ids that the slots of a population of the given weights draw. */
  function draw(weights: Readonly<Record<string, number>>, seed: number = 31): string[] {
    const prototypes = Object.entries(weights).map(([id, weight]) => ({
      id,
      model: `${id}-model`,
      weight,
    }));
    return Array.from(
      { length: COUNT },
      (_, slot): string =>
        selectInstancePrototype({ id: "grove", seed, prototypes }, slot, undefined).id,
    );
  }
  function share(drawn: readonly string[], id: string): number {
    return drawn.filter((value) => value === id).length / drawn.length;
  }

  test("draws by the shares of the weights and never one without a share", () => {
    const weighted: string[] = draw({ a: 1, b: 2, c: 1 });
    assertShare(share(weighted, "a"), 1 / 4, COUNT);
    assertShare(share(weighted, "b"), 1 / 2, COUNT);
    assertShare(share(weighted, "c"), 1 / 4, COUNT);
    assertShare(share(draw({ a: 1, z: 1, c: 1 }), "z"), 1 / 3, COUNT);
    assert.equal(share(draw({ a: 1, z: 0, c: 1 }), "z"), 0);
    assert.equal(share(draw({ z: 0, b: 1 }), "z"), 0);
    assert.equal(share(draw({ lone: 3 }), "lone"), 1);
    // The weights have no unit, and a factor of a power of two rounds nothing.
    assert.deepEqual(draw({ a: 4, b: 8, c: 4 }), weighted);
  });

  test("draws the same by one seed and differently by another", () => {
    const table = { a: 1, b: 2, c: 1 };
    const drawn: string[] = draw(table);
    assert.deepEqual(draw(table), drawn);
    // Two independent draws differ in 1 - (1/16 + 1/4 + 1/16) of the slots.
    const other: string[] = draw(table, 32);
    assertShare(
      drawn.filter((id, slot) => id !== other[slot]).length / COUNT,
      5 / 8,
      COUNT,
    );
  });
});

describe("the source oracle", () => {
  test("answers the distance, the ground and the members of a compiled population", () => {
    // It rises from 1 m at z = 0 to 5 m at z = 10.
    const slope: IAutoMovieWorldSurface = AutoMovieGeometryWorld.ramp({
      id: "slope",
      from: { x: 0, z: 0 },
      to: { x: 0, z: 10 },
      width: 10,
      baseHeight: 1,
      rise: 4,
      walkable: true,
    });
    const unit: IAutoMovieCompiledPopulation = materializeCompiledPopulation({
      population: design({
        count: 12,
        layout: { kind: "grid", rows: 3, columns: 4, spacing: { x: 1, z: 1 } },
        anchor: { x: 0, y: 1, z: 1 },
        facingDeg: 0,
        grounded: true,
        heroes: [{ slot: 2, actor: "leader" }],
      }),
      projectionRadii: RADII,
      world: { surfaces: [slope] },
    });
    const oracle = createSourceOracle({
      world: { surfaces: [slope] },
      populations: { unit },
    });
    assert.equal(oracle.distance({ x: 1, y: 2, z: 3 }, { x: 4, y: 6, z: 15 }), 13);
    assert.ok(nclose(oracle.groundHeight({ x: 0, z: 5 }), 3, EPSILON));
    assert.equal(oracle.groundHeight({ x: 100, z: 100 }), 0);
    const member = oracle.populationSlot("unit");
    assert.deepEqual(
      Array.from({ length: unit.count }, (_, slot) => member(slot)),
      sampleInstanceVariationSlots(unit),
    );
    assert.equal(member(2).node, "leader");
    // The third row stands two metres up a slope of 0.4.
    assert.ok(nclose(member(8).position.y, 1.8, EPSILON));
    assert.throws(() => member(12), RangeError);
  });
});
