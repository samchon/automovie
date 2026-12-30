import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieModelReader,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieRigForm,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { publishPartModel } from "../environment-runtime/publishPartModel";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { PUBLISH_PART } from "../model-runtime/PUBLISH_PART";
import { modelReader } from "../model-runtime/modelReader";
import { SWEEP_GAP } from "../model-sweep/SWEEP_GAP";
import { prepareFormedSolids } from "./prepareFormedSolids";

const UP = [0, 0, 0, 1] as const;
/** Turns the axis of a port from +Y to +X. */
const ASIDE = [0, 0, -Math.SQRT1_2, Math.SQRT1_2] as const;

const port = (
  xyz: readonly [number, number, number],
  xyzw: readonly [number, number, number, number] = UP,
): IAutoMoviePartPort => ({ frame: { xyz, xyzw }, accepts: "both" });

const bar = (height: number) => ({
  type: "extrusion" as const,
  depth: 0.04,
  outer: [
    { x: -0.02, y: 0 },
    { x: 0.02, y: 0 },
    { x: 0.02, y: height },
    { x: -0.02, y: height },
  ],
});

/** A bar that burns down from 0.2 m to 0.05 m. */
const candle: IAutoMoviePartLeaf = {
  type: "leaf",
  element: {
    shape: bar(0.2),
    weight: { type: "measured", kg: 0.8 },
    color: "#f5efe0",
    roughness: 0.6,
  },
  ports: { bottom: port([0, 0, 0]) },
  form: {
    control: "burn",
    follows: { solid: true, ports: true, mass: "volume" },
    rows: [{ at: 0 }, { at: 1, shape: bar(0.05) }],
  },
};

const block: IAutoMoviePartLeaf = {
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
    weight: { type: "measured", kg: 1 },
    color: "#808080",
    roughness: 0.5,
  },
  ports: { side: port([0.1, 0, 0], ASIDE), top: port([0, 0.1, 0]) },
};

/** A post whose side carries the bar along +X on a hinge that rests at 30 degrees. */
const held = (): IAutoMoviePartAssembly => ({
  type: "assembly",
  base: "post",
  uses: {
    post: { part: block },
    candle: { part: candle },
    wall: { part: block, copies: [{ key: "0", frame: { xyz: [0.5, 0, 0], xyzw: UP } }] },
  },
  joins: {
    spin: {
      type: "hinge",
      from: { use: "post", name: "side" },
      to: { use: "candle", name: "bottom" },
      range: [0, 180],
      home: 30,
    },
  },
  controls: { burn: { use: "candle", name: "burn" }, spin: { joint: "spin" } },
});

function open(part: IAutoMoviePartUse["part"]) {
  const made = AutoMovieGeometryModel.assemblePart({ id: "stand", root: { part } });
  assert.ok(made.success, JSON.stringify(made));
  const compiled = made.value;
  let record: IModelRecord | undefined;
  publishPartModel({
    [PUBLISH_PART]: (given: IModelRecord) => {
      record = given;
      return {};
    },
  } as unknown as IAutoMovieCompilerModel, compiled);
  const poser = AutoMovieGeometryModel.preparePart(compiled, { ports: [], controls: [] });
  assert.ok(poser.success);
  const state = (values: Readonly<Record<string, number>>): IAutoMovieModelReader.IState =>
    Object.fromEntries(Object.entries(values).map(([name, value]) =>
      [compiled.controls[name]!.target, [value]]));
  return {
    part: compiled.forms![0]!.form.replace[0]!,
    reader: modelReader(record!, { tables: ["extent", "solids", "gap", "sweep"], sites: [] }),
    poser: poser.value,
    state,
  };
}

function wall(x: number): IAutoMoviePhysicalShapeBox {
  return {
    kind: "box", id: "obstacle", material: "wood", halfExtents: { x: 0.01, y: 0.1, z: 0.1 },
    transform: { position: { x: x + 0.01, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

test("every question of a posed model reads the solid at the value of its channel", () => {
  const { reader, part, state, poser } = open(held());
  const span = (values: Readonly<Record<string, number>>, along: readonly [number, number, number]) => {
    const read = reader.read({
      type: "extent", state: state(values), parts: [part], geometry: "solids",
      along: { x: along[0], y: along[1], z: along[2] },
    });
    assert.ok(read.success, JSON.stringify(read));
    return read.value;
  };
  for (const [burn, tip] of [[0, 0.3], [0.5, 0.225], [1, 0.15], [0.5, 0.225]] as const) {
    for (const spin of [30, 75]) {
      const along = span({ burn, spin }, [1, 0, 0]);
      assert.ok(nclose(along.min, 0.1, 1e-12) && nclose(along.max, tip, 1e-12), JSON.stringify(along));
      // The square section of the bar turns about its own length from the angle of rest.
      const across = span({ burn, spin }, [0, 1, 0]);
      assert.ok(nclose(across.max, spin === 30 ? 0.02 : 0.02 * Math.SQRT2, 1e-12), JSON.stringify(across));
    }
    const gap = reader.read({
      type: "gap", state: state({ burn }), from: [part],
      to: Object.values(reader.read({ type: "solids", state: {} }).value!.solids)
        .filter(({ transform }) => transform.position.x === 0.5).map(({ id }) => id),
    });
    assert.ok(gap.success && nclose(gap.value.metres, 0.4 - tip, 1e-12), JSON.stringify(gap));

    const solids = reader.read({ type: "solids", state: state({ burn, spin: 75 }), parts: [part] });
    const direct = poser.solids({ burn, spin: 75 });
    assert.ok(solids.success && direct.success);
    const own = direct.value.filter(({ id }) => id === part);
    assert.equal(own.length, 1);
    assert.equal(solids.value.solids.length, 1);
    // The two readers place the same shape through different links, so only rounding parts them.
    const [a, b] = [own[0]!, solids.value.solids[0]!];
    assert.ok(a.kind === "hull" && b.kind === "hull");
    assert.deepEqual(a.points, b.points);
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(nclose(a.transform.position[axis], b.transform.position[axis], 1e-12));
    for (const axis of ["x", "y", "z", "w"] as const)
      assert.ok(nclose(a.transform.rotation[axis], b.transform.rotation[axis], 1e-12));
  }
});

test("a sweep meets what the surface of a changing solid reaches", () => {
  const { reader, part, state } = open(held());
  const sweep = (
    start: Readonly<Record<string, number>>, end: Readonly<Record<string, number>>, x: number,
  ) => {
    const read = reader.read({ type: "sweep", start: state(start), end: state(end), obstacles: [wall(x)] });
    assert.ok(read.success, JSON.stringify(read));
    return read.value;
  };
  // The tip goes from 0.15 m to 0.3 m, with or without the turn about the same line.
  for (const spin of [30, 120]) {
    const met = sweep({ burn: 1, spin: 30 }, { burn: 0, spin }, 0.225);
    assert.equal(met.part, part);
    // Contact is told within a gap, which the tip crosses at 0.15 m per phase.
    assert.ok(met.phase! <= 0.5 + 1e-12 && met.phase! >= 0.5 - SWEEP_GAP / 0.15 - 1e-12, `${met.phase}`);
  }
  assert.equal(sweep({ burn: 1 }, { burn: 0 }, 0.301).phase, null);
  assert.equal(sweep({ burn: 0 }, { burn: 1 }, 0.29).phase, 0);
  // A value that stays still off rest keeps its own solid while the joint turns.
  assert.equal(sweep({ burn: 0.5, spin: 30 }, { burn: 0.5, spin: 120 }, 0.25).phase, null);
  assert.equal(sweep({ burn: 0, spin: 30 }, { burn: 0, spin: 120 }, 0.25).phase, 0);
});

test("a sweep follows the bend of a table that a channel drives", () => {
  const { reader, state } = open({
    type: "assembly",
    base: "candle",
    uses: {
      candle: { part: {
        ...candle,
        ports: { bottom: port([0, 0, 0]), top: port([0, 0.2, 0]) },
        form: {
          control: "burn",
          follows: { solid: true, ports: true, mass: "volume" },
          rows: [
            { at: 0 },
            { at: 0.25, shape: bar(0.1), ports: { top: [0, 0.1, 0] } },
            { at: 1, shape: bar(0.05), ports: { top: [0, 0.05, 0] } },
          ],
        },
      } },
      plate: { part: { ...block, ports: { under: port([0, -0.1, 0]) } } },
    },
    joins: {
      seat: { type: "fixed", from: { use: "candle", name: "top" }, to: { use: "plate", name: "under" } },
    },
    controls: { burn: { use: "candle", name: "burn" } },
  });
  // Its upper face lies at 0.1 m beside the candle, where the plate comes down at the bend.
  const stop: IAutoMoviePhysicalShapeBox = {
    kind: "box", id: "stop", material: "wood", halfExtents: { x: 0.01, y: 0.01, z: 0.01 },
    transform: { position: { x: 0.06, y: 0.09, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const read = reader.read({ type: "sweep", start: state({ burn: 0 }), end: state({ burn: 1 }), obstacles: [stop] });
  assert.ok(read.success, JSON.stringify(read));
  // The plate comes down at 0.4 m per phase before the bend.
  const { phase } = read.value;
  assert.ok(phase !== null && phase <= 0.25 + 1e-12 && phase >= 0.25 - SWEEP_GAP / 0.4 - 1e-12, `${phase}`);
});

test("a changing solid of the root and of a mirrored use stands where its rest solid does", () => {
  const root = open(candle);
  const mirrored = open({
    type: "assembly",
    base: "post",
    uses: { post: { part: block }, candle: { part: candle, mirror: "x" } },
    joins: {
      seat: { type: "fixed", from: { use: "post", name: "top" }, to: { use: "candle", name: "bottom" } },
    },
    controls: { burn: { use: "candle", name: "burn" } },
  });
  for (const [{ reader, part, state }, base] of [[root, 0], [mirrored, 0.1]] as const)
    for (const [burn, height] of [[0, 0.2], [0.5, 0.125], [1, 0.05]] as const) {
      const read = reader.read({
        type: "extent", state: state({ burn }), parts: [part], geometry: "solids", along: { x: 0, y: 1, z: 0 },
      });
      assert.ok(read.success, JSON.stringify(read));
      assert.ok(nclose(read.value.min, base, 1e-12) && nclose(read.value.max, base + height, 1e-12),
        JSON.stringify(read.value));
    }
});

test("a shape that cannot be built between its rows is told to every question and equal values share one array", () => {
  const square = (half: number) => ({
    type: "extrusion" as const,
    depth: 1,
    outer: [{ x: -half, y: -half }, { x: half, y: -half }, { x: half, y: half }, { x: -half, y: half }],
  });
  let builds: number = 0;
  const end = square(-1);
  const form: IAutoMovieRigForm = {
    channel: "turn", replace: ["a"], solidId: "a", material: "wood", mass: "kept", restMass: null, restVolume: 1,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    // Halfway between the two squares every corner lies in one point.
    rows: [
      { at: 0, shape: square(1), travel: 3 },
      { at: 1, get shape() { ++builds; return end; }, travel: 0 },
    ],
  };
  const stored = [wall(0)];
  const still = [wall(1)];
  const read = prepareFormedSolids({ a: stored, b: still }, [{ link: "root", form }], {
    link: () => null, channel: () => 0,
  });
  assert.equal(read("a", () => 0), stored);
  assert.equal(read("b", () => 1), still);
  assert.deepEqual(read("missing", () => 1), []);
  assert.equal(builds, 0);
  const quarter = read("a", () => 0.25);
  assert.equal(quarter.length, 1);
  assert.equal(quarter[0]!.id, "a");
  assert.equal(read("a", () => 0.25), quarter);
  assert.equal(builds, 1);

  for (let question: number = 0; question < 2; ++question) {
    const issues: ModelIssues = new ModelIssues();
    assert.deepEqual(read("a", () => 0.5, issues), []);
    const told: number = issues.errors.length;
    assert.ok(told > 0);
    assert.deepEqual(issues.errors[0]!.segments.slice(0, 3), ["part", "a", "form"]);
    read("a", () => 0.5, issues);
    assert.equal(issues.errors.length, told);
  }
  assert.throws(() => read("a", () => 0.5), RangeError);
  assert.equal(builds, 2);
  const initial = new ModelIssues();
  read("a", () => 0.5, initial);
  assert.equal(read("a", () => 2), read("a", () => 1));
  assert.equal(builds, 3);
  // Fill all 64 entries, then retain the quarter turn while evicting the failed half turn.
  for (let i: number = 1; i <= 61; ++i) read("a", () => i / 256);
  assert.equal(builds, 64);
  assert.equal(read("a", () => 0.25), quarter);
  read("a", () => 0.75);
  const after = new ModelIssues();
  assert.deepEqual(read("a", () => 0.5, after), []);
  assert.deepEqual(after.errors, initial.errors);
  assert.deepEqual(after.warnings, initial.warnings);
  assert.equal(builds, 66);
  assert.equal(read("a", () => 0.25), quarter);
  read.clear();
  const undo = read("a", () => 0.25);
  assert.notEqual(undo, quarter);
  assert.deepEqual(undo, quarter);
  const fresh = new ModelIssues();
  assert.deepEqual(read("a", () => 0.5, fresh), []);
  assert.deepEqual(fresh.errors, initial.errors);
  assert.deepEqual(fresh.warnings, initial.warnings);
  assert.equal(builds, 68);
});
