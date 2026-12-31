import { nclose } from "@automovie/config";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieEnvironment,
  IAutoMovieModelProducts,
  IAutoMoviePartSpace,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { report } from "../../diagnostics/report";
import { createDatabase } from "../../records/createDatabase";
import { emptyForest } from "../../records/inputs/emptyForest";
import { read } from "../../test/read";
import { SALOON, cubeModel, saloonModel, saloonRooms } from "../../test/saloonRooms";
import { DECLARATION_KINDS } from "../../test/DECLARATION_KINDS";
import { registerPartModelQueries } from "./registerPartModelQueries";
import { toRelativePartFinding } from "./toRelativePartFinding";

const AT: readonly string[] = ["r1", ...SALOON];

/** Signed area of all rings: holes run with the clock and count below zero. */
function area(rings: readonly (readonly (readonly [number, number])[])[]): number {
  return rings.reduce(
    (sum, ring) =>
      ring.reduce((own, [x, y], i) => {
        const [nextX, nextY] = ring[(i + 1) % ring.length]!;
        return own + (x * nextY - nextX * y) / 2;
      }, sum),
    0,
  );
}

function crateAt(x: number): IAutoMoviePartSpace["places"] {
  return [
    {
      name: "crate",
      frame: { xyz: [x, 1, 2], xyzw: [0, 0, 0, 1] },
      use: { part: { type: "reference", target: "part-model", id: "crate" } },
    },
  ];
}

/** Inspect the actual query answer before the public environment finishes its masses. */
function checkPlacements(space: IAutoMoviePartSpace, crates: ReturnType<typeof cubeModel>[], boxes: number): void {
  const db = createDatabase();
  try {
    assert.ok(db.submit("", [saloonModel(), ...crates]).success);
    const queries = registerPartModelQueries(db);
    const inspect = db.register<string, number, never>({
      name: "test.placedParts",
      execute(context) {
        const result = queries.space(context, { space, replaced: [] });
        assert.ok(result.success);
        const { occurrences, openings } = result.value;
        assert.equal(occurrences.length, boxes);
        assert.equal(openings.length, 2);
        const local = new Set<unknown>();
        for (const record of db.store.records.values()) {
          if (record.query.name !== "partModel.assembleUse") continue;
          const value = record.answer?.value;
          assert.ok(value && typeof value === "object" && "linkFrames" in value);
          local.add(value.linkFrames);
        }
        let shared = 0;
        for (const { path, compiled } of [...occurrences, ...openings]) {
          assert.equal(compiled.id, path.join("/"));
          assert.ok(compiled.deferredMass?.length, compiled.id);
          assert.equal(compiled.scene.body, null, compiled.id);
          assert.deepEqual(Object.keys(compiled.masses), []);
          if (local.has(compiled.linkFrames)) ++shared;
        }
        return { success: true, value: shared };
      },
    });
    const shared = read(db, (context) => inspect(context, { input: "placements" }));
    assert.equal(shared.value, crates.length ? 2 * crates.length : boxes + 2);
  } finally {
    db.close();
  }
}

describe("parts.passage AC26", () => {
  test("moves a room port with the installed cut", () => {
    const street = saloonRooms();
    const plan = street.children![0]!.space;
    const wing = plan.layout!.entries[0]!;
    assert.ok(wing.type === "place" && wing.content.type === "building");
    const building = wing.content;
    const level = building.levels[0]!;
    const bare = level.openings![0]!;
    const marker: IAutoMoviePartSpace = {
      type: "space", id: "marker",
      places: [{
        name: "pin", use: cubeModel("pin", 0.05).root,
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
      }],
    };
    const room = (width: number, align: "start" | "end"): IAutoMoviePartSpace => ({
      ...plan,
      layout: {
        ...plan.layout!,
        entries: [{
          ...wing,
          content: {
            ...building,
            levels: [{
              ...level,
              openings: [{
                ...bare, along: { align, offset: align === "start" ? 1 : -1 },
                fill: { type: "void", width: 0.6, height: 2 },
              }],
            }],
          },
        }],
      },
      openings: [{ ...plan.openings![0]!, cut: { type: "rectangle", width, height: 2 } }],
      ports: { door: { anchor: SALOON, accepts: "support" } },
      children: [{ name: "marker", space: marker, place: { on: SALOON } }],
    });
    using live = new AutoMovieCompiler();
    for (const align of ["start", "end"] as const) {
      for (const width of [0.9, 1, 0.9]) {
        const space: IAutoMoviePartSpace = {
          ...street,
          children: [width, 0.9].map((size, i) => ({
            name: "r" + i, frame: { xyz: [12 * i, 0, 0], xyzw: [0, 0, 0, 1] },
            space: room(size, align),
          })),
        };
        const yard = { type: "environment", id: "yard", entries: [], space } as const;
        using fresh = new AutoMovieCompiler();
        for (const compiler of [live, fresh]) {
          assert.ok(compiler.replace([saloonModel(), yard]).success);
          const result = compiler.environment.compile("yard");
          assert.ok(result.success, JSON.stringify(result.success || result.errors));
          for (const [i, size] of [width, 0.9].entries()) {
            const along = 1 + size / 2;
            const z = align === "start" ? 4 - along : along;
            for (const suffix of [SALOON, ["marker", "pin"]]) {
              const path = ["r" + i, ...suffix];
              const placed: IAutoMovieEnvironment.IPlacement | undefined =
                result.value.placements.find(({ id }) => id === "yard/" + path.join("/"));
              assert.ok(placed, JSON.stringify(path));
              assert.deepEqual(placed.path, path);
              assert.ok(nclose(placed.frame.position.x, 4 + 12 * i, 1e-9));
              assert.ok(nclose(placed.frame.position.z, z, 1e-9), JSON.stringify(placed.frame));
            }
          }
        }
      }
    }
  });

  test.each([8, 16])("passage through %i placed models leaves mass to a physical reader", (n) => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) { if (type === "execute") runs.push(name); },
    });
    const crates = Array.from({ length: n }, (_, i) => cubeModel("crate" + i, 0.2));
    const space = saloonRooms({
      places: crates.flatMap(({ id, root }, i) => [
        {
          ...crateAt(1 + i * 0.1)[0]!, name: id,
          use: { part: { type: "reference" as const, target: "part-model" as const, id } },
        },
        { ...crateAt(1 + i * 0.1)[0]!, name: "bare" + i, use: root },
      ]),
    });
    const yard = { type: "environment", id: "store", entries: [], space } as const;
    assert.ok(compiler.replace([saloonModel(), ...crates, yard]).success);
    checkPlacements(space, crates, 4 * n);
    const state = { left: 90, right: -90 };
    const first = compiler.parts.passage(space, AT, state);
    assert.ok(first.success, JSON.stringify(first.success || first.errors));
    assert.ok(nclose(area(first.value), 0.86 * 1.2, 1e-9));
    assert.deepEqual(compiler.parts.passage(space, AT, state), first);
    assert.equal(runs.filter((name) => name === "partModel.mass").length, 0);
    assert.equal(runs.filter((name) => name === "partModel.assembleUse").length, 1);
    const built = compiler.environment.compile("store");
    assert.ok(built.success);
    const named = built.value.placements.filter(({ path }) => path?.at(-1) === "crate0");
    assert.ok(named.length > 0);
    for (const { model } of named) {
      assert.ok(model);
      const physical = compiler.model.product(model, { type: "masses" });
      assert.ok(physical.success);
      assert.deepEqual(Object.values(physical.value), [2]);
      const scene = compiler.model.product(model, { type: "scene" });
      assert.ok(scene.success);
      assert.equal(scene.value.body?.mass, 2);
    }
    assert.equal(runs.filter((name) => name === "partModel.space").length, 1);
  });

  test.each([2, 4])("one environment admits %i occurrences of the same plan and publishes each opening", (count) => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) { if (type === "execute") runs.push(name); },
    });
    const street = saloonRooms();
    const plan = street.children![0]!.space;
    const space: IAutoMoviePartSpace = {
      ...street,
      children: Array.from({ length: count }, (_, i) => ({
        name: "r" + i, frame: { xyz: [12 * i, 0, 0], xyzw: [0, 0, 0, 1] }, space: plan,
      })),
    };
    const yard = { type: "environment", id: "yard", entries: [], space } as const;
    const added = compiler.replace([saloonModel(), yard]);
    assert.ok(added.success, JSON.stringify(added.success ? [] : added.errors));
    const built = compiler.environment.compile("yard");
    assert.ok(built.success, JSON.stringify(built.success ? [] : built.errors));
    for (let i = 0; i < count; ++i) {
      const path: readonly string[] = ["r" + i, ...SALOON];
      const door: IAutoMovieEnvironment.IPlacement | undefined =
        built.value.placements.find(({ id }) => id === "yard/" + path.join("/"));
      assert.ok(door?.model);
      assert.deepEqual(door.path, path);
      assert.equal(door.frame.position.x, 12 * i + 4);
      const joints: IAutoMovieResult<IAutoMovieModelProducts["joints"], IAutoMovieCompilerFinding,
        IAutoMovieModelProducts["joints"] | null> = compiler.model.product(door.model, { type: "joints" });
      assert.ok(joints.success);
      assert.equal(joints.value.length, 2);
    }
    assert.ok(compiler.parts.passage(space, AT, { left: 90, right: -90 }).success);
    assert.equal(runs.filter((name) => name === "partModel.space").length, 1);
    // Only the first occurrence moves. The second still owns the same opening.
    const moved: IAutoMoviePartSpace = {
      ...space,
      children: space.children!.map((child, i) => i ? child : {
        name: child.name,
        space: child.space,
        frame: { xyz: [-1, 0, 0], xyzw: [0, 0, 0, 1] },
      }),
    };
    runs.length = 0;
    assert.ok(compiler.update({ ...yard, space: moved }).success);
    const after = compiler.environment.compile("yard");
    assert.ok(after.success);
    assert.notEqual(after.value.key, built.value.key);
    assert.deepEqual(after.value.placements.filter(({ model }) => model).map(({ frame }) => frame.position.x),
      Array.from({ length: count }, (_, i) => i ? 12 * i + 4 : 3));
    assert.equal(runs.filter((name) => name === "environment.source").length, 1);
    assert.equal(runs.filter((name) => name === "partModel.space").length, 1);
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(fresh.replace([saloonModel(), { ...yard, space: moved }]).success);
    assert.deepEqual(after, fresh.environment.compile("yard"));
  });

  test("a slash in a placement name keeps its own dimensions beside the nested placement", () => {
    using compiler = new AutoMovieCompiler();
    const crate = cubeModel("crate", 0.2);
    assert.ok(crate.root.part.type === "leaf");
    assert.ok(compiler.parts.replace([saloonModel(), {
      ...crate,
      root: {
        draw: { family: "crate", units: { side: "m" } },
        part: {
          ...crate.root.part,
          element: {
            ...crate.root.part.element,
            shape: { type: "box", width: 0.2, height: 0.2, depth: { dimension: "side" } },
          },
        },
      },
    }]).success);
    const box = (name: string, x: number, side: number) => ({
      ...crateAt(x)[0]!, name, use: { ...crateAt(x)[0]!.use, values: { side } },
    });
    for (const side of [0.2, 0.3]) {
      const space = {
        ...saloonRooms({ places: [box("crate", 1, 0.1)] }),
        places: [box("r1/crate", 16, side)],
      };
      const result = compiler.parts.passage(space, AT, { left: 90, right: -90 });
      assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
      assert.ok(nclose(area(result.value), 0.86 * 1.2 - 0.2 * side, 1e-9));
    }
  });

  test.each([2, 4])("shares inline geometry across frame edits for %i boxes and two doors", (count) => {
    const runs: string[] = [];
    const uses: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
        if (name === "partModel.assembleUse" && (type === "execute" || type === "reuse")) uses.push(type);
      },
    });
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    const counts: number[] = [];
    for (const [x, size] of [[1, 0.2], [4, 0.2], [4, 0.3]] as const) {
      const places: IAutoMoviePartSpace["places"] = Array.from({ length: count }, (_, i) => ({
        name: `box${i}`,
        frame: { xyz: [i === 0 ? x : 1, 1, i === 0 ? 2 : i * 0.4], xyzw: [0, 0, 0, 1] },
        use: cubeModel("box", i === 0 ? size : 0.2).root,
      }));
      const space = saloonRooms({ places, use: saloonModel().root });
      const direct = AutoMovieGeometryModel.resolvePartSpace({ space });
      assert.ok(direct.success);
      // The public session locates and orders findings before publishing them.
      const published = report(emptyForest(DECLARATION_KINDS, 1), {}, {
        success: true, value: null, warnings: direct.warnings?.map(toRelativePartFinding),
      });
      checkPlacements(space, [], 2 * count);
      for (const room of ["r1", "r0"]) {
        const path = [room, ...SALOON];
        const before = uses.length;
        const state = { left: 90, right: -90 };
        const result = compiler.parts.passage(space, path, state);
        assert.equal(uses.length - before, room === "r1" ? 2 * (count + 1) : 0, JSON.stringify(result.warnings));
        assert.deepEqual(result.warnings, published.warnings);
        assert.deepEqual(result, fresh.parts.passage(space, path, state));
        assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
        assert.ok(nclose(area(result.value), 0.86 * 1.2 - (x === 4 ? size * size : 0), 1e-9));
      }
      counts.push(runs.filter((name) => name === "partModel.assembleUse").length);
    }
    assert.deepEqual(counts, [2, 2, 3]);
  });

  test("follows the leaves of the named opening and what stands in the wall", () => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.parts.replace([saloonModel(), cubeModel("crate", 0.2)]).success);
      const free = (places: IAutoMoviePartSpace["places"], state: Record<string, number>): number => {
        const passed = compiler.parts.passage(saloonRooms({ places }), AT, state);
        assert.ok(passed.success, JSON.stringify(passed.success ? null : passed.errors));
        return area(passed.value);
      };
      // An open leaf covers half its thickness, 20 mm, of the passage of 0.9 m by 1.2 m.
      for (const [state, width] of [
        [{}, 0],
        [{ left: 90 }, 0.43],
        [{ left: -90 }, 0.43],
        [{ left: 90, right: -90 }, 0.86],
      ] as const)
        assert.ok(nclose(free([], state), width * 1.2, 1e-9), JSON.stringify(state));
      const open = { left: 90, right: -90 };
      // The crate shows 0.2 m by 0.2 m where it stands in the wall and nothing where it stands in the room.
      assert.ok(nclose(free(crateAt(4), open), 0.86 * 1.2 - 0.04, 1e-9));
      assert.ok(nclose(free(crateAt(1), open), 0.86 * 1.2, 1e-9));
    } finally {
      compiler.close();
    }
  });

  test("tells of an unknown opening, control, model and installation", () => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.parts.replace([saloonModel()]).success);
      const told = (
        space: IAutoMoviePartSpace,
        path: readonly string[],
        state: Record<string, number> = {},
      ) => {
        const passed = compiler.parts.passage(space, path, state);
        assert.ok(!passed.success);
        assert.equal(passed.value, null);
        return passed.errors;
      };
      const [unknown] = told(saloonRooms(), ["r2", ...SALOON]);
      assert.equal(unknown!.kind, "reference");
      assert.deepEqual(unknown!.feasible, {
        kind: "alternatives",
        values: ["r0/wing/ground/saloon", "r1/wing/ground/saloon"],
      });
      assert.deepEqual(told(saloonRooms(), AT, { lid: 1 }).map(({ kind }) => kind), ["reference"]);
      assert.ok(
        told(saloonRooms({ mount: "none" }), AT).every(({ kind }) => kind === "reference"),
      );
      // An unrelated missing occurrence retains uncertified passage polygons for the valid opening alongside the located error.
      const partialSpace = compiler.parts.passage(saloonRooms({ places: crateAt(1) }), AT, { left: 90, right: -90 });
      assert.equal(partialSpace.success, false);
      assert.ok(partialSpace.value !== null && nclose(area(partialSpace.value), 0.86 * 1.2, 1e-9));
      assert.ok(partialSpace.errors.some(({ reason }) => reason.includes("crate")));
    } finally {
      compiler.close();
    }
  });

  test("compiles the model of two openings once and keeps the space through other states", () => {
    const executed: string[] = [];
    const compiler: AutoMovieCompiler = new AutoMovieCompiler({
      observe: (event) => {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    const count = (name: string): number => executed.filter((one) => one === name).length;
    try {
      assert.ok(compiler.parts.replace([saloonModel(), cubeModel("crate", 0.2)]).success);
      const pass = (places: IAutoMoviePartSpace["places"], left: number): unknown => {
        executed.length = 0;
        const passed = compiler.parts.passage(saloonRooms({ places }), AT, { left });
        assert.ok(passed.success);
        return passed.value;
      };
      pass(crateAt(1), 0);
      assert.equal(count("partModel.space"), 1);
      assert.equal(count("partModel.compile"), 2);
      pass(crateAt(1), 90);
      assert.equal(count("partModel.space"), 0);
      assert.equal(count("partModel.compile"), 0);
      // A moved crate lays the space out again and compiles no model.
      const moved = pass(crateAt(4), 90);
      assert.equal(count("partModel.space"), 1);
      assert.equal(count("partModel.compile"), 0);
      // An edit of the leaves reaches the passage, which then equals that of a new session.
      assert.ok(compiler.parts.update({ ...cubeModel("crate", 0.3) }).success);
      const larger = pass(crateAt(4), 90);
      assert.equal(count("partModel.compile"), 1);
      assert.notDeepEqual(larger, moved);
      const fresh: AutoMovieCompiler = new AutoMovieCompiler({ capacity: 0 });
      try {
        assert.ok(fresh.parts.replace([saloonModel(), cubeModel("crate", 0.3)]).success);
        const again = fresh.parts.passage(saloonRooms({ places: crateAt(4) }), AT, { left: 90 });
        assert.ok(again.success);
        assert.deepEqual(larger, again.value);
      } finally {
        fresh.close();
      }
    } finally {
      compiler.close();
    }
  });

  test("two openings share the bounds of a space and keep one passage reader apiece across states", () => {
    const executed: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") executed.push(name);
      },
    });
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    const counts = () => ["spaceSolids", "openingBounds", "openingBlockers", "openingPassage"]
      .map((item) => executed.filter((name) => name === `partModel.${item}`).length);
    const space = saloonRooms({ places: crateAt(4) });
    const measured: number[][] = [];
    for (const side of [0.2, 0.3]) {
      for (const session of [compiler, fresh])
        assert.ok(session.parts.replace([saloonModel(), cubeModel("crate", side)]).success);
      for (const room of ["r0", "r1"]) {
        const path = [room, ...SALOON];
        for (const state of [{ left: 90, right: -90 }, { left: 0, right: 0 }, { left: 90, right: -90 }]) {
          const result = compiler.parts.passage(space, path, state);
          assert.deepEqual(result, fresh.parts.passage(space, path, state));
          assert.ok(result.success);
          const expected = state.left === 0 ? 0 : 0.86 * 1.2 - side * side;
          assert.ok(nclose(area(result.value), expected, 1e-9));
        }
        measured.push(counts());
      }
    }
    assert.deepEqual(measured, [[1, 1, 1, 1], [1, 1, 2, 2], [2, 2, 3, 3], [2, 2, 4, 4]]);
  });

  test("places space solids and filters opening blockers once across states while keeping grazing spheres (C-H)", () => {
    const executed: string[] = [];
    const compiler: AutoMovieCompiler = new AutoMovieCompiler({
      observe: (event) => {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    const fresh: AutoMovieCompiler = new AutoMovieCompiler({ capacity: 0 });
    const count = (name: string): number => executed.filter((one) => one === name).length;
    const sphereModel = {
      type: "part-model" as const,
      id: "ball",
      root: {
        part: {
          type: "leaf" as const,
          element: {
            shape: { type: "sphere" as const, radius: 0.2 },
            material: "wood",
            weight: { type: "measured" as const, kg: 1 },
          },
          ports: { middle: { frame: { xyz: [0, 0, 0] as const, xyzw: [0, 0, 0, 1] as const }, accepts: "both" as const } },
        },
      },
    };
    // Place a far crate out of XY reach plus a sphere grazing the passage edge within the 24-gon circumscription margin.
    const places: IAutoMoviePartSpace["places"] = [
      ...crateAt(1),
      {
        name: "far-crate",
        frame: { xyz: [4, 1, 0.2], xyzw: [0, 0, 0, 1] },
        use: { part: { type: "reference", target: "part-model", id: "crate" } },
      },
      {
        name: "grazing-ball",
        frame: { xyz: [4, 1, 1.351], xyzw: [0, 0, 0, 1] },
        use: { part: { type: "reference", target: "part-model", id: "ball" } },
      },
    ];
    try {
      for (const session of [compiler, fresh])
        assert.ok(session.parts.replace([saloonModel(), cubeModel("crate", 0.2), sphereModel]).success);
      const space: IAutoMoviePartSpace = saloonRooms({ places });
      for (const [index, left] of [0, 30, 60, 90].entries()) {
        executed.length = 0;
        const cached = compiler.parts.passage(space, AT, { left, right: -90 });
        const cold = fresh.parts.passage(space, AT, { left, right: -90 });
        assert.ok(cached.success && cold.success);
        assert.deepEqual(cached.value, cold.value);
        assert.equal(count("partModel.spaceSolids"), index === 0 ? 1 : 0);
        assert.equal(count("partModel.openingBlockers"), index === 0 ? 1 : 0);
      }
      // Positive control: moving the crate invalidates spaceSolids and openingBlockers once.
      executed.length = 0;
      const movedSpace: IAutoMoviePartSpace = saloonRooms({ places: crateAt(4) });
      const moved = compiler.parts.passage(movedSpace, AT, { left: 90, right: -90 });
      const movedCold = fresh.parts.passage(movedSpace, AT, { left: 90, right: -90 });
      assert.ok(moved.success && movedCold.success);
      assert.deepEqual(moved.value, movedCold.value);
      assert.equal(count("partModel.spaceSolids"), 1);
      assert.equal(count("partModel.openingBlockers"), 1);
    } finally {
      compiler.close();
      fresh.close();
    }
  });

  test.each([8, 16])("versions caller space once per parts.passage call across %i placements while detecting in-place edits", (n) => {
    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.parts.replace([saloonModel(), cubeModel("crate", 0.2)]).success);
    let frameReads = 0;
    let firstX = 1;
    const places: IAutoMoviePartSpace["places"] = Array.from({ length: n }, (_, i) => ({
      name: `crate${i}`,
      get frame() {
        ++frameReads;
        return { xyz: [i === 0 ? firstX : 1, 1, 2] as const, xyzw: [0, 0, 0, 1] as const };
      },
      use: { part: { type: "reference", target: "part-model", id: "crate" } },
    }));
    const space = saloonRooms({ places });
    const state = { left: 90, right: -90 };

    // Cold call walks each room's placements through `spaceQuery` once for key encoding + once for resolve.
    frameReads = 0;
    const cold = compiler.parts.passage(space, AT, state);
    assert.ok(cold.success);
    assert.ok(nclose(area(cold.value), 0.86 * 1.2, 1e-9));
    assert.equal(frameReads, 2 * n);

    // Warm call with the same plain space walks it exactly once (n reads for key encoding, 0 for openingBlockers).
    frameReads = 0;
    const warm = compiler.parts.passage(space, AT, state);
    assert.deepEqual(warm, cold);
    assert.equal(frameReads, n);

    // Mutating the caller's object in place is detected and produces the blocked free area.
    firstX = 4;
    frameReads = 0;
    const edited = compiler.parts.passage(space, AT, state);
    assert.ok(edited.success);
    assert.ok(nclose(area(edited.value), 0.86 * 1.2 - 0.04, 1e-9));
    assert.equal(frameReads, 2 * n);
  });

  test.each([2, 4])("AST-UT-08 stops passage blocker work at an absent opening across %i rooms and requires real blockers on a hit", (rooms) => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    assert.ok(compiler.parts.replace([saloonModel(), cubeModel("crate", 0.2)]).success);
    const makeSpace = (crateX: number): IAutoMoviePartSpace => {
      const base = saloonRooms({ places: crateAt(crateX) });
      const plan = base.children![0]!.space;
      return {
        ...base,
        children: Array.from({ length: rooms }, (_, i) => ({
          name: `r${i}`,
          frame: { xyz: [12 * i, 0, 0], xyzw: [0, 0, 0, 1] },
          space: plan,
        })),
      };
    };
    const space = makeSpace(4);
    const state = { left: 90, right: -90 };

    // Absent opening: returns null + ordered alternatives and performs zero passage blocker/bounds/passage work.
    runs.length = 0;
    const missed = compiler.parts.passage(space, [`r${rooms}`, ...SALOON], state);
    assert.equal(missed.success, false);
    assert.equal(missed.value, null);
    assert.equal(missed.errors[0]!.kind, "reference");
    assert.deepEqual(missed.errors[0]!.feasible, {
      kind: "alternatives",
      values: Array.from({ length: rooms }, (_, i) => `r${i}/wing/ground/saloon`),
    });
    assert.deepEqual(
      runs.filter((n) => ["partModel.spaceSolids", "partModel.openingBounds", "partModel.openingBlockers", "partModel.openingPassage"].includes(n)),
      [],
    );

    // Valid hit: computes exact blocked area 0.992 m² with positive blocker work, zero on warm replay.
    runs.length = 0;
    const hit = compiler.parts.passage(space, ["r0", ...SALOON], state);
    assert.ok(hit.success);
    assert.ok(nclose(area(hit.value), 0.86 * 1.2 - 0.04, 1e-9));
    assert.deepEqual(
      ["partModel.spaceSolids", "partModel.openingBounds", "partModel.openingBlockers", "partModel.openingPassage"]
        .map((n) => runs.filter((r) => r === n).length),
      [1, 1, 1, 1],
    );

    runs.length = 0;
    assert.deepEqual(compiler.parts.passage(space, ["r0", ...SALOON], state), hit);
    assert.deepEqual(runs, []);

    // Positive control: moving the crate out of the opening restores full 1.032 m² free area.
    const clear = compiler.parts.passage(makeSpace(1), ["r0", ...SALOON], state);
    assert.ok(clear.success);
    assert.ok(nclose(area(clear.value), 0.86 * 1.2, 1e-9));
  });
});
