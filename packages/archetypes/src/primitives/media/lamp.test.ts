import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMoviePartFrame,
  IAutoMoviePartLeaf,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeBar } from "../shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBlock } from "../shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeMatter } from "../physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeDraw, AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypeLamp } from "./index";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

function port(xyz: readonly [number, number, number]): {
  frame: IAutoMoviePartFrame;
  accepts: "both";
} {
  return { frame: { xyz, xyzw: [0, 0, 0, 1] }, accepts: "both" };
}

function bodyLeaf(overrides: {
  readonly opacity?: number;
  readonly roughness?: number;
} = {}): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.05, depth: 0.1 },
      weight: { type: "measured", kg: 0.2 },
      color: "#806040",
      roughness: 0.4,
      emissive: { r: 1, g: 0.8, b: 0.5, a: null, hex: null },
      ...overrides,
    },
    ports: {
      base: port([0, -0.025, 0]),
      top: port([0, 0.025, 0]),
    },
  });
}

const LIGHT: NonNullable<AutoMovieArchetypeLamp.IInput["light"]> = {
  type: "point",
  color: { r: 1, g: 0.9, b: 0.8, a: null, hex: null },
  intensity: 20,
  range: 4,
  at: "top",
};

function sceneOf(compiler: AutoMovieCompiler): IAutoMovieModel {
  return requireArchetypeFixture(compiler.model.product(
    { type: "reference", target: "part-model", id: "thing" } as const,
    { type: "scene" },
  ));
}

function emissionOutputs(scene: IAutoMovieModel): readonly {
  readonly channel: string;
  readonly factor: number;
  readonly rest: number;
  readonly type: string;
}[] {
  return (scene.outputs ?? []).flatMap((output) => {
    if (output.to.type !== "material" && output.to.type !== "light") return [];
    if (output.to.property !== "emission") return [];
    return [{
      channel: output.channel,
      factor: output.factor,
      rest: output.rest ?? 1,
      type: output.to.type,
    }];
  });
}

test("lamp scales its glow and light together with one channel at 0, 0.5 and 1", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const lamp = AutoMovieArchetypeLamp.part({ body: bodyLeaf(), light: LIGHT });
    const result = readPartProducts(compiler, lamp);
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.ports?.base?.xyz, [0, -0.025, 0]);
    assert.deepEqual(result.ports?.top?.xyz, [0, 0.025, 0]);
    assert.deepEqual(result.controls, { lit: 0 });
    const channels = result.rig?.channels ?? [];
    assert.deepEqual(channels.map(({ id, unit, range, rest }) => ({ id, unit, range, rest })), [
      { id: "lit", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
    ]);

    const scene = sceneOf(compiler);
    assert.equal(scene.lights?.length, 1);
    const outputs = emissionOutputs(scene);
    assert.deepEqual(outputs.map(({ type }) => type).sort(), ["light", "material"]);
    for (const output of outputs) {
      assert.equal(output.channel, "lit");
      assert.equal(output.factor, 1);
      assert.equal(output.rest, 0);
      assert.deepEqual([0, 0.5, 1].map((value) => output.rest + output.factor * value), [
        0, 0.5, 1,
      ]);
    }
  } finally {
    compiler.close();
  }
});

test("lamp without light has no light and the same glow", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const withLight = AutoMovieArchetypeLamp.part({ body: bodyLeaf(), light: LIGHT });
    const first = readPartProducts(compiler, withLight);
    assert.deepEqual(first.errors, []);
    const litOutputs = emissionOutputs(sceneOf(compiler));

    const withoutLight = AutoMovieArchetypeLamp.part({ body: bodyLeaf() });
    const second = readPartProducts(compiler, withoutLight);
    assert.deepEqual(second.errors, []);
    assert.deepEqual(second.controls, { lit: 0 });
    const scene = sceneOf(compiler);
    assert.equal(scene.lights, undefined);
    const plainOutputs = emissionOutputs(scene);
    assert.equal(plainOutputs.length, 1);
    assert.equal(plainOutputs[0]?.type, "material");
    assert.deepEqual(
      { channel: plainOutputs[0]?.channel, factor: plainOutputs[0]?.factor, rest: plainOutputs[0]?.rest },
      { channel: "lit", factor: 1, rest: 0 },
    );
    assert.deepEqual(
      litOutputs.filter(({ type }) => type === "material"),
      plainOutputs,
    );
  } finally {
    compiler.close();
  }
});

test("lamp shares one lens across tail and brake channels without a lit control", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const lamp = AutoMovieArchetypeLamp.part({
      body: bodyLeaf(),
      light: LIGHT,
      channels: { tail: 0.2, brake: 0.8 },
    });
    const result = readPartProducts(compiler, lamp);
    assert.deepEqual(result.errors, []);
    assert.deepEqual(Object.keys(result.controls ?? {}).sort(), ["brake", "tail"]);
    assert.equal(Object.hasOwn(result.controls ?? {}, "lit"), false);
    const channels = result.rig?.channels ?? [];
    assert.deepEqual(
      channels.map(({ id, range, rest }) => ({ id, range, rest })).sort((a, b) =>
        a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
      [
        { id: "brake", range: { least: 0, most: 1 }, rest: 0 },
        { id: "tail", range: { least: 0, most: 1 }, rest: 0 },
      ],
    );

    const outputs = emissionOutputs(sceneOf(compiler));
    assert.equal(outputs.length, 4);
    for (const type of ["material", "light"]) {
      const ofType = outputs.filter((output) => output.type === type);
      assert.deepEqual(
        ofType.map(({ channel, factor, rest }) => ({ channel, factor, rest })).sort((a, b) =>
          a.channel < b.channel ? -1 : a.channel > b.channel ? 1 : 0),
        [
          { channel: "brake", factor: 0.8, rest: 0 },
          { channel: "tail", factor: 0.2, rest: 0 },
        ],
      );
      const tail = ofType.find(({ channel }) => channel === "tail")!;
      const brake = ofType.find(({ channel }) => channel === "brake")!;
      assert.ok(Math.abs(tail.factor - 0.2) < 1e-12);
      assert.ok(Math.abs(brake.factor - 0.8) < 1e-12);
      assert.ok(Math.abs(tail.factor + brake.factor - 1) < 1e-12);
    }
  } finally {
    compiler.close();
  }
});

test("lamp composes on a bar post as a signal from public names", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const post = AutoMovieArchetypeBar.straight({
      matter: AutoMovieArchetypeMatter.weighed("steel"),
      length: 0.6,
      radius: 0.02,
    });
    const lamp = AutoMovieArchetypeLamp.part({ body: bodyLeaf(), light: LIGHT });
    const signal = AutoMovieArchetypePart.assemble({
      base: "post",
      uses: { post: AutoMovieArchetypePart.use(post), lamp: AutoMovieArchetypePart.use(lamp) },
      joins: { head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("post", "top"), AutoMovieArchetypePart.ref("lamp", "base")) },
      ports: { lampTop: AutoMovieArchetypePart.ref("lamp", "top") },
    });
    const result = readPartProducts(compiler, signal);
    assert.deepEqual(result.errors, []);
    const top = result.ports?.lampTop;
    assert.ok(top);
    assert.ok(Math.abs(top.xyz[1] - 0.65) < 1e-12);
    const scene = sceneOf(compiler);
    assert.equal(scene.lights?.length, 1);
    assert.equal(emissionOutputs(scene).length, 2);
  } finally {
    compiler.close();
  }
});

test("lamp reports its two faults in order and keeps an unaffected sibling", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const faulty = AutoMovieArchetypeLamp.part({
      body: bodyLeaf({ opacity: -1, roughness: -0.5 }),
      light: LIGHT,
    });
    const sound = AutoMovieArchetypeBlock.part({
      matter: AutoMovieArchetypeMatter.weighed("oak"),
      width: 0.1,
      height: 0.1,
      depth: 0.1,
    });
    const composition = AutoMovieArchetypePart.assemble({
      base: "block",
      uses: { block: AutoMovieArchetypePart.use(sound), lamp: AutoMovieArchetypePart.use(faulty) },
      joins: { lampOnBlock: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("block", "top"), AutoMovieArchetypePart.ref("lamp", "base")) },
    });
    const result = readPartProducts(compiler, composition);
    const faults = result.errors
      .filter(({ path }) => path.endsWith("element.opacity") || path.endsWith("element.roughness"))
      .map(({ kind, path, value }) => ({
        kind,
        field: path.endsWith("element.opacity") ? "opacity" : "roughness",
        value,
      }));
    assert.deepEqual(faults, [
      { kind: "range", field: "opacity", value: -1 },
      { kind: "range", field: "roughness", value: -0.5 },
    ]);
    assert.ok(Object.entries(result.masses ?? {}).some(([id, mass]) =>
      id.includes("block") && Math.abs(mass - 0.75) < 1e-12));
  } finally {
    compiler.close();
  }
});

test("lamp binds symbolic channel strengths and follows mirrored and rotated uses", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const strength: IAutoMovieModelDeclaration.IExpression<string> = { dimension: "strength" };
    const lamp = AutoMovieArchetypeLamp.part({ body: bodyLeaf(), light: LIGHT, channels: { glow: strength } });
    const symbolic = readPartProducts(
      compiler,
      AutoMovieArchetypePart.use(lamp, {
        draw: AutoMovieArchetypeDraw.draw<"strength">({
          family: "lamp-symbolic",
          units: { strength: "" },
          fixed: { strength: 0.7 },
        }),
      }),
    );
    assert.deepEqual(symbolic.errors, []);
    const outputs = emissionOutputs(sceneOf(compiler));
    assert.equal(outputs.length, 2);
    for (const output of outputs) {
      assert.equal(output.channel, "glow");
      assert.ok(Math.abs(output.factor - 0.7) < 1e-12);
    }

    const mirrored = readPartProducts(
      compiler,
      AutoMovieArchetypePart.assemble({
        base: "lamp",
        uses: { lamp: AutoMovieArchetypePart.use(AutoMovieArchetypeLamp.part({ body: bodyLeaf(), light: LIGHT }), { mirror: "y" }) },
        joins: {},
        ports: { top: AutoMovieArchetypePart.ref("lamp", "top") },
      }),
    );
    assert.deepEqual(mirrored.errors, []);
    assert.deepEqual(mirrored.ports?.top?.xyz, [0, -0.025, 0]);

    const rotated = readPartProducts(
      compiler,
      AutoMovieArchetypePart.assemble({
        base: "root",
        uses: {
          root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
            mount: {
              frame: { type: "turns", xyz: [0, 0, 0], turns: [{ axis: "z", degrees: 90 }] },
              accepts: "both",
            },
          })),
          lamp: AutoMovieArchetypePart.use(AutoMovieArchetypeLamp.part({ body: bodyLeaf(), light: LIGHT })),
        },
        joins: { lamp: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "mount"), AutoMovieArchetypePart.ref("lamp", "base")) },
        ports: { top: AutoMovieArchetypePart.ref("lamp", "top") },
      }),
    );
    assert.deepEqual(rotated.errors, []);
    const top = rotated.ports?.top?.xyz;
    assert.ok(top !== undefined);
    for (const [i, expected] of ([-0.05, 0, 0] as const).entries())
      assert.ok(Math.abs(top[i]! - expected) < 1e-12, `rotated top[${i}]`);
  } finally {
    compiler.close();
  }
});
