import type {
  IAutoMovieModelReader,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartPort,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieRigForm,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "./index";

/** One micrometre under the public model sweep contract. */
const SWEEP_GAP: number = 1e-6;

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

function open(assembly: IAutoMoviePartAssembly) {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const source: IAutoMoviePartModel = { type: "part-model", id: "stand", root: { part: assembly } };
    const forms = compiler.model.product(source, { type: "forms" });
    assert.ok(forms.success, JSON.stringify(forms));
    const form: IAutoMovieRigForm = forms.value[0]!.form;
    const prepared = compiler.model.prepare(source, { tables: ["sweep"], sites: [] });
    assert.ok(prepared.success, JSON.stringify(prepared.success ? null : prepared.errors));
    const state = (values: Readonly<Record<string, number>>): IAutoMovieModelReader.IState =>
      Object.fromEntries(Object.entries(values).map(([name, value]) =>
        [name === "burn" ? form.channel : name, [value]]));
    return { reader: prepared.value, part: form.replace[0]!, state };
  } finally {
    compiler.close();
  }
}

function wall(x: number): IAutoMoviePhysicalShapeBox {
  return {
    kind: "box", id: "obstacle", material: "wood", halfExtents: { x: 0.01, y: 0.1, z: 0.1 },
    transform: { position: { x: x + 0.01, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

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
