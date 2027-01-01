import { AutoMovieEnvironmentDefaults, AutoMovieEnvironmentFeature } from "@automovie/environments";
import { compileEnvironment } from "./compileEnvironment";
import { environmentCompiler } from "./environmentCompiler";
import { environmentAnchor } from "./environmentAnchor";
import { walkablePatches } from "./walkablePatches";
import assert from "node:assert/strict";
import {
  nclose,
  qclose,
  vclose,
} from "@automovie/config";

import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentTerrain,
  IAutoMovieError,
  IAutoMovieExplicitInstanceTransform,
  IAutoMovieEnvironmentPad,
  IAutoMovieEnvironmentPlanting,
  IAutoMovieEnvironmentRegion,
  IAutoMovieEnvironmentSpecies,
} from "@automovie/interface";
import {
  afterAll,
  describe,
  test,
} from "vitest";

afterAll(() => environmentCompiler.close());

import { requireFixture } from "./requireFixture";
import { AutoMovieArchetypePart, AutoMovieArchetypeTree } from "@automovie/archetypes";
import { requireDrawnFaults } from "./requireDrawnFaults";

function box(
  x: number,
  z: number,
  width: number,
  depth: number,
): readonly { x: number; z: number }[] {
  return [
    { x, z },
    { x: x + width, z },
    { x: x + width, z: z + depth },
    { x, z: z + depth },
  ];
}

/** What the public call takes. */
type Input = Omit<IAutoMovieEnvironmentTerrain, "type">;

/** A polygonal footprint. */
function polygon(
  ...bounds: Parameters<typeof box>
): IAutoMovieEnvironmentRegion["outline"] {
  return { type: "polygon", vertices: box(...bounds) };
}

/** An oak and a fir in equal share, drawn from the seed. */
const TREE_BANDS = {
  whiteOak: { height: { minimum: 24, maximum: 30 }, dbh: { minimum: 0.91, maximum: 1.22 } },
  douglasFir: { height: { minimum: 50.8, maximum: 61.6 }, dbh: { minimum: 0.871, maximum: 1.535 } },
};

function trees(seed: number, varied: boolean = true): IAutoMovieEnvironmentSpecies[] {
  return (["whiteOak", "douglasFir"] as const).map((kind) => {
    const { height, dbh } = TREE_BANDS[kind];
    return AutoMovieEnvironmentFeature.tree({
      id: kind,
      model: AutoMovieArchetypePart.use(AutoMovieArchetypeTree.part({ kind }), { seed }),
      trunk: { dimension: "dbh" },
      ...(varied && {
        varied: {
          stature: { dimension: "height" },
          heights: { least: height.minimum, most: height.maximum },
          trunks: { least: dbh.minimum, most: dbh.maximum },
        },
      }),
    });
  });
}

/** A level 40 by 30 m parcel with a lawn, a pond, a lane across it and a bench. */
function parcel(rest: Partial<Input> = {}): Input {
  return {
    width: 40,
    depth: 30,
    tolerance: 0.01,
    finish: { color: "#85846a" },
    relief: { type: "plane" },
    regions: [{ id: "lawn", outline: polygon(2, 2, 4, 4), finish: { color: "#89cb89" } }],
    water: [{
      id: "pond", outline: polygon(30, 20, 4, 4), height: -0.5,
      finish: { color: "#618ca2" }, grade: { margin: 0.5, cut: 0.5, fill: 0.5 },
    }],
    paths: [
      {
        id: "lane",
        points: [
          { type: "local", x: 5, z: 15 },
          { type: "local", x: 35, z: 15 },
        ],
        width: 2,
        grade: { margin: 0.5, cut: 0.5, fill: 0.5 },
      },
    ],
    amenities: [{ id: "bench", at: { x: 20, z: 5 } }],
    ...rest,
  };
}

function terrainHeight(
  environment: IAutoMovieCompiledEnvironment,
): (x: number, z: number) => number | null {
  const space = environment.spaces.find(({ surfaces }) =>
    surfaces.includes("yard/land/ground"),
  );
  assert.ok(space);
  return (x: number, z: number): number | null => {
    const point = requireFixture(environmentCompiler.environment.ground({
      environment,
      spaceId: space.id,
      x,
      z,
    }));
    return point === null ? null : point.height;
  };
}
function compile(input: Input, seed: number = 5): IAutoMovieCompiledEnvironment {
  const result = compileEnvironment({
    id: "yard",
    entries: [{ id: "land", type: "place", content: AutoMovieEnvironmentFeature.terrain(input) }],
    ...(seed === undefined ? {} : { seed }),
  });
  if (!result.success)
    assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  return result.value;
}

function faultsOf(input: Input): readonly IAutoMovieError[] {
  const result = compileEnvironment({
    id: "yard", seed: 5,
    entries: [{ id: "land", type: "place", content: AutoMovieEnvironmentFeature.terrain(input) }],
  });
  return requireDrawnFaults(result);
}

describe("a terrain parcel declared by the public call", (): void => {
  test("walks the ground and its paths but not its water", (): void => {
    const place = compile(parcel());
    const walkable = walkablePatches(place).map(({ surfaceId }) => surfaceId);
    assert.ok(walkable.includes("yard/land/ground"));
    assert.ok(!walkable.includes("yard/land/water/pond"));
    const heightAt = terrainHeight(place);
    assert.ok(nclose(heightAt(10, 10)!, 0, 1e-6), "level ground stands at the relief");
  });

  test("gives a path one route of its width, both ends on the ground", (): void => {
    const place = compile(parcel());
    const graph = requireFixture(environmentCompiler.environment.routeGraph(place));
    const lane = graph.links.find(({ sections }) => sections[0]?.points[0].x === 5);
    assert.ok(lane);
    assert.equal(lane.sections.length, 1);
    assert.equal(lane.sections[0]!.width, 2);
    assert.deepEqual(lane.sections[0]!.points.map(({ x, z }) => ({ x, z })), [
      { x: 5, z: 15 },
      { x: 35, z: 15 },
    ]);
    const heightAt = terrainHeight(place);
    for (const [name, x] of [["start", 5], ["end", 35]] as const) {
      const anchor = environmentAnchor(place, "land", "paths", "lane", name).position;
      assert.ok(nclose(anchor.x, x, 1e-6), name);
      assert.ok(nclose(anchor.z, 15, 1e-6), name);
      assert.ok(nclose(anchor.y, heightAt(anchor.x, anchor.z)!, 1e-6), name);
    }
  });

  test("rests a point on the ground at its plan place", (): void => {
    const place = compile(parcel());
    const bench = environmentAnchor(place, "land", "amenities", "bench").position;
    const heightAt = terrainHeight(place);
    assert.ok(nclose(bench.x, 20, 1e-6));
    assert.ok(nclose(bench.z, 5, 1e-6));
    assert.ok(nclose(bench.y, heightAt(20, 5)!, 1e-6));
  });

  test("reports a point on water by naming it", (): void => {
    const errors = faultsOf(parcel({ amenities: [{ id: "dock", at: { x: 32, z: 22 } }] }));
    assert.ok(
      errors.some(({ path, reason }) => `${path} ${reason}`.includes("dock")),
      JSON.stringify(errors),
    );
  });
});

describe("the ground of a terrain parcel", (): void => {
  test("stands a plane relief at its height plus its rise along X and Z", (): void => {
    const place = compile({
      width: 40,
      depth: 30,
      tolerance: 0.01,
      finish: { color: "#85846a" },
      relief: { type: "plane", height: 1, risePerX: 0.05, risePerZ: -0.02 },
    });
    const heightAt = terrainHeight(place);
    for (const [x, z] of [
      [5, 5],
      [20, 12],
      [35, 25],
    ] as const)
      assert.ok(
        // A plane is linear, so any triangulation of it interpolates it exactly.
        nclose(heightAt(x, z)!, 1 + 0.05 * x - 0.02 * z, 1e-9),
        `${x}, ${z}: ${heightAt(x, z)}`,
      );
  });

  test("supports nothing inside a hole or an open pad and the ground around both", (): void => {
    const place = compile({
      width: 40,
      depth: 30,
      tolerance: 0.01,
      finish: { color: "#85846a" },
      relief: { type: "plane" },
      holes: [{ id: "shaft", outline: polygon(5, 5, 4, 4) }],
      pads: [{
        id: "slab", area: { type: "outline", outline: polygon(25, 10, 6, 6) },
        height: { type: "local", height: 0 }, grade: { margin: 0.5, cut: 0.5, fill: 0.5 }, open: true,
      }],
    });
    const heightAt = terrainHeight(place);
    assert.equal(heightAt(7, 7), null, "the hole holds no ground");
    assert.equal(heightAt(28, 13), null, "the open pad holds no ground");
    for (const [x, z] of [
      [2, 2],
      [15, 20],
      [35, 25],
    ] as const)
      assert.ok(nclose(heightAt(x, z)!, 0, 1e-6), `${x}, ${z}`);
  });
});

describe("a disk of trees on a terrain parcel", (): void => {
  const disk = (count: number, seed: number = 5): Input => ({
    width: 40,
    depth: 40,
    tolerance: 0.01,
    finish: { color: "#85846a" },
    relief: { type: "plane" },
    plantings: [
      {
        id: "grove",
        area: { type: "disk", center: { x: 20, z: 20 }, radius: 8 },
        count,
        species: trees(seed, false).slice(0, 1),
        variation: 0,
      },
    ],
  });
  function plants(place: IAutoMovieCompiledEnvironment): readonly IAutoMovieExplicitInstanceTransform[] {
    const set = requireFixture(environmentCompiler.environment.instances(place)).find(({ path }) => path[0] === "land" && path[2] === "grove");
    assert.ok(set !== undefined);
    return set.transforms;
  }

  test("stands the stated count inside the disk, on the ground, alike and unturned", (): void => {
    const place = compile(disk(6, 2), 2);
    const grove = plants(place);
    assert.equal(grove.length, 6);
    const heightAt = terrainHeight(place);
    for (const { translation: { x, y, z }, rotation, scale } of grove) {
      assert.ok(Math.hypot(x - 20, z - 20) <= 8 + 1e-9, "inside the disk");
      assert.ok(nclose(heightAt(x, z)!, y, 1e-6), "on the ground");
      assert.ok(qclose(rotation, { x: 0, y: 0, z: 0, w: 1 }, 1e-9), "unturned");
      assert.ok(vclose(scale, { x: 1, y: 1, z: 1 }, 1e-9), "unscaled");
    }
  });

  test("reports more trees than the disk holds with the number that fits, and that number stands", (): void => {
    const errors = faultsOf(disk(100000));
    assert.deepEqual(
      errors.map(({ path }) => path),
      ["$.entries.land.content.plantings.grove.count"],
    );
    const [error] = errors;
    assert.ok(error !== undefined && "feasible" in error, JSON.stringify(error));
    const feasible = error.feasible;
    assert.ok(feasible?.kind === "range", JSON.stringify(feasible));
    const fits: number = feasible.maximum!;
    assert.ok(fits >= 1 && fits < 100000, `${fits}`);
    assert.equal(plants(compile(disk(fits))).length, fits);
  });
});

describe("a plant that states where it can stand", (): void => {
  /** One grove of oaks of these ranges in the middle of a parcel. */
  const grove = (footing: NonNullable<IAutoMovieEnvironmentSpecies["footing"]>, rest: Partial<Input>): Input => ({
    width: 40, depth: 40, tolerance: 0.01, finish: { color: "#85846a" }, relief: { type: "plane" }, ...rest,
    plantings: [{ id: "grove", area: { type: "disk", center: { x: 20, z: 20 }, radius: 8 },
      species: trees(5, false).slice(0, 1).map((tree) => ({ ...tree, footing })) }],
  });
  const told = (input: Input): string[] => faultsOf(input).map(({ path, reason }) => `${path}: ${reason}`);
  const heights = (input: Input): number[] =>
    requireFixture(environmentCompiler.environment.instances(compile(input)))[0]!.transforms.map(({ translation }) => translation.y);
  const pond = (depth?: number): Partial<Input> => ({ water: [{ id: "pond", outline: polygon(5, 5, 30, 30), height: 0,
    finish: { color: "#618ca2" }, grade: { cut: 0.5, fill: 0.5 }, ...(depth === undefined ? {} : { depth }) }] });

  test("is left out of a slope past its range, with both numbers", (): void => {
    const hill: Partial<Input> = { relief: { type: "plane", risePerX: Math.tan(Math.PI / 6) } };
    const [reason, ...others] = told(grove({ slope: { least: 0, most: 20 } }, hill));
    assert.deepEqual(others, []);
    assert.ok(reason!.includes("footing.slope") && reason!.includes("0 to 20 degrees of slope, not 30"), reason);
    assert.ok(heights(grove({ slope: { least: 0, most: 31 } }, hill)).length > 0);
  });

  test("stands on the bed of water of its depth, and in no other", (): void => {
    const mangrove = { depth: { least: 0.1, most: 0.6 } };
    const roots = heights(grove(mangrove, pond(0.4)));
    assert.ok(roots.length > 0 && roots.every((y) => nclose(y, -0.4, 1e-9)), `${roots}`);
    const [deep] = told(grove(mangrove, pond(1)));
    assert.ok(deep!.includes("footing.depth") && deep!.includes("0.1 to 0.6 m of water, not 1"), deep);
    assert.ok(told(grove(mangrove, pond()))[0]!.includes("pond.depth"));
  });
});

describe("a sloping terrain parcel", (): void => {
  test("reports a lane and a pond that ask for different heights, naming both", (): void => {
    const errors = faultsOf(
      parcel({
        relief: { type: "plane", risePerX: 0.05 },
      }),
    );
    const text: string = errors.map(({ path, reason }) => `${path} ${reason}`).join("\n");
    assert.ok(errors.length > 0, "it reports");
    assert.ok(/lane/.test(text) && /pond/.test(text), text);
  });

  test("reports a way steeper than its own limit, naming it", (): void => {
    const errors = faultsOf(
      parcel({
        water: [],
        relief: { type: "plane", risePerX: 0.4 },
        paths: [
          {
            id: "lane",
            points: [
              { type: "local", x: 5, z: 15 },
              { type: "local", x: 15, z: 15 },
            ],
            width: 2,
            grade: { margin: 0.5, cut: 0.5, fill: 0.5 },
            maximumSlope: 0.1,
          },
        ],
      }),
    );
    assert.ok(
      errors.some(({ path, reason }) => `${path} ${reason}`.includes("lane")),
      JSON.stringify(errors),
    );
  });
});

describe("a wood of real trees on a terrain parcel", (): void => {
  const content = (count?: number): Input =>
    parcel({
      plantings: [
        {
          id: "wood",
          area: { type: "polygon", vertices: box(8, 3, 24, 24) },
          spacing: 3,
          ...(count === undefined ? {} : { count }),
          species: trees(5),
          variation: 1,
        },
      ],
    });
  function plants(
    place: IAutoMovieCompiledEnvironment,
  ): readonly IAutoMovieExplicitInstanceTransform[] {
    const [set] = requireFixture(environmentCompiler.environment.instances(place));
    assert.ok(set !== undefined);
    return set.transforms;
  }

  test("stands every tree in its outline, apart, on the ground and clear of the lane", (): void => {
    const place = compile(content());
    const wood = plants(place);
    assert.ok(wood.length > 1, "a wood has trees");
    const heightAt = terrainHeight(place);
    wood.forEach(({ translation: { x, y, z } }, i): void => {
      assert.ok(x >= 8 && x <= 32 && z >= 3 && z <= 27, "inside the wood's outline");
      assert.ok(nclose(heightAt(x, z)!, y, 1e-6), "on the ground");
      assert.ok(Math.abs(z - 15) > 1, "clear of half the lane");
      for (const { translation } of wood.slice(i + 1))
        assert.ok(
          Math.hypot(translation.x - x, translation.z - z) >= 3,
          "at least the spacing apart",
        );
    });
  });

  test("plants both species of the wood", (): void => {
    const kinds = new Set(plants(compile(content())).map(({ prototype }) => prototype));
    assert.deepEqual([...kinds].sort(), ["douglasFir", "whiteOak"]);
  });

  test("grows the same wood from the same declaration", (): void => {
    assert.deepEqual(plants(compile(content())), plants(compile(content())));
  });

  test("keeps the first of a smaller count and reports one that does not fit by the number that does", (): void => {
    const all = plants(compile(content()));
    assert.deepEqual(plants(compile(content(3))), all.slice(0, 3));
    const [error] = faultsOf(content(all.length + 1));
    assert.ok(error !== undefined && "feasible" in error);
    assert.deepEqual(error.feasible, { kind: "range", minimum: 1, maximum: all.length, whole: true, unit: "" });
  });
});

describe("the trees of a wood, each its own", (): void => {
  /** A level 120 m square holding a wood of over a hundred oaks and firs. */
  const stand = (wood: Partial<IAutoMovieEnvironmentPlanting> = {}, seed: number = 5): Input => ({
    width: 120,
    depth: 120,
    tolerance: 0.01,
    finish: { color: "#85846a" },
    relief: { type: "plane" },
    plantings: [
      {
        id: "wood",
        area: { type: "polygon", vertices: box(5, 5, 110, 110) },
        spacing: 8,
        species: trees(seed),
        variation: 1,
        ...wood,
      },
    ],
  });
  function plants(place: IAutoMovieCompiledEnvironment): readonly IAutoMovieExplicitInstanceTransform[] {
    const [set] = requireFixture(environmentCompiler.environment.instances(place));
    assert.ok(set !== undefined);
    return set.transforms;
  }
  /** Each species' model height and trunk, as the declaration drew them. */
  function models(input: Input): ReadonlyMap<string, { height: number; dbh: number }> {
    const [planting] = input.plantings ?? [];
    assert.ok(planting !== undefined);
    return new Map(
      planting.species.map(({ id, model }) => {
        assert.ok("part" in model);
        const { height, dbh } = requireFixture(
          environmentCompiler.model.product(
            AutoMovieArchetypePart.model(id, model),
            { type: "dimensions" },
          ),
        );
        assert.ok(Number.isFinite(height) && Number.isFinite(dbh), id);
        return [id, { height: height!, dbh: dbh! }];
      }),
    );
  }
  const alike = plants(compile(stand({ variation: 0, species: trees(5, false) })));
  const varied = plants(compile(stand()));

  test.each(["whiteOak", "douglasFir"] as const)("keeps %s branch sites scoped through replacement and undo", (kind) => {
    for (const branches of [0, 2, 0]) {
      const model = AutoMovieArchetypePart.model(kind, AutoMovieArchetypePart.use(
        AutoMovieArchetypeTree.part({ kind, branches }), { seed: 5 },
      ));
      const sites = requireFixture(environmentCompiler.model.product(model, { type: "affordances" }));
      const actual = sites.filter(({ id }) => /^(?:branch|seat)[0-9]+$/.test(id)).map(({ id }) => id);
      assert.equal(actual.length, 2 * branches);
      assert.ok(!sites.some(({ id }) => /^branch[0-9]+Tip$/.test(id)));
      requireFixture(environmentCompiler.parts.replace([model]));
      const tips = Array.from({ length: branches }, (_, i) => `branch${i}Tip`);
      const reader = requireFixture(environmentCompiler.parts.prepare(kind, { ports: ["base", ...tips], controls: [] }));
      try {
        const pose = requireFixture(reader.pose({}));
        for (let i = 0; i < branches; ++i) {
          assert.ok(actual.includes("branch" + i));
          assert.ok(actual.includes("seat" + i));
          const tip = pose.ports[tips[i]!];
          assert.ok(tip && tip.xyz.every(Number.isFinite));
        }
      } finally {
        reader.close();
      }
    }
  });

  test("plants every tree alike and unturned at no variation", (): void => {
    for (const { rotation, scale } of alike) {
      assert.deepEqual(rotation, { x: 0, y: 0, z: 0, w: 1 });
      assert.deepEqual(scale, { x: 1, y: 1, z: 1 });
    }
  });

  test("keeps every place, species and order of the alike wood", (): void => {
    assert.ok(alike.length >= 100, `${alike.length} trees`);
    assert.deepEqual(
      varied.map(({ id, translation, prototype }) => ({ id, translation, prototype })),
      alike.map(({ id, translation, prototype }) => ({ id, translation, prototype })),
    );
  });

  test("turns the trees to every quarter of the circle", (): void => {
    const quarters = new Set(
      varied.map(({ rotation: { y, w } }): number => {
        const yaw: number = (2 * Math.atan2(y, w) + 2 * Math.PI) % (2 * Math.PI);
        return Math.floor(yaw / (Math.PI / 2));
      }),
    );
    assert.deepEqual([...quarters].sort((a, b) => a - b), [0, 1, 2, 3]);
  });

  test("keeps every tree's height and trunk in its kind's bands, apart from its height and trunk", (): void => {
    const own = models(stand());
    const heights = new Set<number>();
    for (const { prototype, scale } of varied) {
      const kind = prototype as AutoMovieArchetypeTree.Kind;
      const { height, dbh } = own.get(kind)!;
      const band = TREE_BANDS[kind];
      assert.ok(scale.x === scale.z, "the crown widens evenly");
      assert.ok(height * scale.y >= band.height.minimum - 1e-9 && height * scale.y <= band.height.maximum + 1e-9, kind);
      assert.ok(dbh * scale.x >= band.dbh.minimum - 1e-9 && dbh * scale.x <= band.dbh.maximum + 1e-9, kind);
      heights.add(scale.y);
    }
    assert.equal(heights.size, varied.length, "no two trees share a height");
    assert.ok(varied.some(({ scale }) => scale.x !== scale.y), "height and width differ");
  });

  test("grows the same wood from the same seed and another from another", (): void => {
    assert.deepEqual(plants(compile(stand({}, 7), 7)), plants(compile(stand({}, 7), 7)));
    assert.notDeepEqual(plants(compile(stand({}, 8), 8)), plants(compile(stand({}, 7), 7)));
    assert.deepEqual(stand({}, 7).plantings, stand({}, 7).plantings);
  });

  test("keeps every widest trunk off the lane and inside the parcel", (): void => {
    const input: Input = parcel({
      plantings: [{
        id: "wood", area: { type: "polygon", vertices: box(8, 3, 24, 24) }, spacing: 3, species: trees(5), variation: 1,
      }],
    });
    const own = models(input);
    for (const { prototype, translation: { x, z }, scale } of plants(compile(input, 1))) {
      const radius: number = (own.get(prototype!)!.dbh * scale.x) / 2;
      assert.ok(Math.abs(z - 15) - radius >= 1 - 1e-9, `z ${z}: clear of half the lane`);
      assert.ok(x - radius >= 0 && x + radius <= 40 && z - radius >= 0 && z + radius <= 30, `${x}, ${z}`);
    }
  });

  test("leans the wood's trees toward one heading, within the stated angle", (): void => {
    const leaning = plants(compile(stand({ lean: { toward: 90, most: 4, spread: 0 } })));
    for (const { rotation } of leaning) {
      // The model's up turned by the plant's rotation.
      const { x, y, z, w } = rotation;
      const up = { x: 2 * (x * y - w * z), y: 1 - 2 * (x * x + z * z), z: 2 * (y * z + w * x) };
      const tilt: number = (Math.acos(Math.min(1, up.y)) * 180) / Math.PI;
      assert.ok(tilt <= 4 + 1e-9, `${tilt} degrees`);
      if (tilt > 1e-6) assert.ok(up.x > 0 && Math.abs(up.z) < 1e-9, "toward +X");
    }
  });
});

describe("one terrain name shared by a path, a planting and an amenity", (): void => {
  test("publishes each feature under its own kind with one shared name", (): void => {
    const place = compile({
      width: 40,
      depth: 40,
      tolerance: 0.01,
      finish: { color: "#85846a" },
      relief: { type: "plane" },
      paths: [
        {
          id: "copse",
          points: [
            { type: "local", x: 2, z: 34 },
            { type: "local", x: 38, z: 34 },
          ],
          width: 2,
          grade: { margin: 0.5, cut: 0.5, fill: 0.5 },
        },
      ],
      plantings: [
        {
          id: "copse",
          area: { type: "polygon", vertices: box(2, 2, 12, 12) },
          spacing: 3,
          species: trees(3).slice(0, 1),
          variation: 1,
        },
      ],
      amenities: [{ id: "copse", at: { x: 26, z: 26 } }],
    }, 3);
    environmentAnchor(place, "land", "paths", "copse", "start");
    environmentAnchor(place, "land", "paths", "copse", "end");
    environmentAnchor(place, "land", "amenities", "copse");
    assert.deepEqual(
      requireFixture(environmentCompiler.environment.instances(place)).map(({ path }) => path),
      [["land", "plantings", "copse"]],
    );
  });

  /** A level 40 m square with one 4 m pad in its middle, graded as stated. */
  const heightAt = (grade: IAutoMovieEnvironmentPad["grade"], x: number): number =>
    terrainHeight(
      compile({
        width: 40,
        depth: 40,
        tolerance: 0.01,
        finish: { color: "#85846a" },
        relief: { type: "plane" },
        pads: [{
          id: "yard", area: { type: "outline", outline: polygon(18, 18, 4, 4) },
          height: { type: "local", height: 0.5 }, grade,
        }],
      }),
    )(x, 20)!;

  test("grades a pad at its height, with its margin and slope changing the falloff", (): void => {
    const narrow = { margin: 0.5, cut: 0.5, fill: 0.5 };
    assert.ok(nclose(heightAt(narrow, 20), 0.5, 1e-6), "pad centre at its height");
    assert.ok(
      heightAt({ margin: 2, cut: 4, fill: 4 }, 23.5) > heightAt(narrow, 23.5),
      "a wider margin carries the grade farther out",
    );
  });

  test("returns the ground at the stated slope past the stated margin", (): void => {
    // The pad's +X edge stands at x = 22.
    const slope: number = AutoMovieEnvironmentDefaults.GRADED_SLOPE;
    const plain = { margin: 0.5, cut: slope, fill: slope };
    assert.ok(nclose(heightAt(plain, 22.5), 0.5, 1e-6), "level for 0.5 m");
    assert.ok(nclose(heightAt(plain, 23), 0.25, 1e-6), "0.5 m on at one in two");
    const stated = { margin: 1.5, cut: 1.5, fill: 1.5 };
    assert.ok(nclose(heightAt(stated, 23.5), 0.5, 1e-6), "level for 1.5 m");
    assert.ok(nclose(heightAt(stated, 23.7), 0.2, 1e-6), "0.2 m on at 1.5 in 1");
  });
});
