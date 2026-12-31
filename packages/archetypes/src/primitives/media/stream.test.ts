import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutput,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeBlock } from "../shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeMatter } from "../physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeDraw, AutoMovieArchetypePart } from "../assembly";
import { AutoMovieArchetypeStream } from "./index";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

const LOOK = { color: "#8ecae6", roughness: 0.15 } as const;

function sceneOf(compiler: AutoMovieCompiler): IAutoMovieModel {
  return requireArchetypeFixture(compiler.model.product(
    { type: "reference", target: "part-model", id: "thing" } as const,
    { type: "scene" },
  ));
}

type StreamOutput = IAutoMovieModelOutput & {
  readonly to: Extract<IAutoMovieModelOutput["to"], { type: "stream" }>;
};

function streamOutputs(scene: IAutoMovieModel): readonly StreamOutput[] {
  return (scene.outputs ?? []).filter(
    (output): output is StreamOutput => output.to.type === "stream",
  );
}

test("stream gives its flow at 1 and none at 0 along +Y of base", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const stream = AutoMovieArchetypeStream.part({
      flow: 0.0001,
      speed: 1.5,
      falls: 0.4,
      look: LOOK,
    });
    const result = readPartProducts(compiler, stream);
    assert.deepEqual(result.errors, []);
    assert.equal(Object.keys(result.solids ?? {}).length, 0);
    const base = result.ports?.base;
    assert.ok(base);
    assert.deepEqual(base.xyz, [0, 0, 0]);
    const [x, y, z, w] = base.xyzw;
    assert.deepEqual(
      [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
      [0, 1, 0],
    );
    assert.deepEqual(result.controls, { pouring: 0 });
    const channels = result.rig?.channels ?? [];
    assert.deepEqual(
      channels.map(({ id, unit, range, rest }) => ({ id, unit, range, rest })),
      [{ id: "pouring", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
    );

    const scene = sceneOf(compiler);
    const outputs = streamOutputs(scene);
    assert.equal(outputs.length, 1);
    const output = outputs[0]!;
    assert.equal(output.channel, "pouring");
    assert.ok(Math.abs(output.factor - 0.0001) < 1e-15);
    assert.equal(output.to.speed, 1.5);
    assert.equal(output.to.falls, 0.4);
    const outlet = scene.parts.find(({ id }) => id === output.to.part);
    assert.ok(outlet, output.to.part);
    const transform = outlet.transform;
    assert.ok(transform === null || (
      transform.translation.x === 0 &&
      transform.translation.y === 0 &&
      transform.translation.z === 0 &&
      transform.rotation.x === 0 &&
      transform.rotation.y === 0 &&
      transform.rotation.z === 0 &&
      transform.rotation.w === 1
    ));
    assert.ok(Math.abs(output.factor * 1 - 0.0001) < 1e-15);
    assert.equal(output.factor * 0, 0);
  } finally {
    compiler.close();
  }
});

test("stream with a course of three places opens all outlets by one control and gives 0.0003", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const stream = AutoMovieArchetypeStream.part({
      flow: 0.0001,
      speed: 1.2,
      falls: 0.3,
      look: LOOK,
      course: {
        shape: { type: "line", along: "x", align: "min" },
        spacing: 0.05,
        count: 3,
      },
    });
    const result = readPartProducts(compiler, stream);
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.controls, { pouring: 0 });
    const channels = result.rig?.channels ?? [];
    assert.deepEqual(channels.map(({ id }) => id), ["pouring"]);
    assert.ok(result.ports?.base);
    assert.deepEqual(result.ports.base.xyz, [0, 0, 0]);

    const scene = sceneOf(compiler);
    const outputs = streamOutputs(scene);
    assert.equal(outputs.length, 3);
    assert.deepEqual([...new Set(outputs.map(({ channel }) => channel))], ["pouring"]);
    assert.equal(new Set(outputs.map(({ to }) => to.part)).size, 3);
    for (const output of outputs) {
      assert.ok(Math.abs(output.factor - 0.0001) < 1e-15);
      assert.equal(output.to.speed, 1.2);
      assert.equal(output.to.falls, 0.3);
    }
    const totalAtOne = outputs.reduce((sum, output) => sum + output.factor * 1, 0);
    const totalAtZero = outputs.reduce((sum, output) => sum + output.factor * 0, 0);
    assert.ok(Math.abs(totalAtOne - 0.0003) < 1e-15);
    assert.equal(totalAtZero, 0);
  } finally {
    compiler.close();
  }
});

test("stream composes under a block bracket with its pouring control forwarded", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const bracket = AutoMovieArchetypeBlock.part({
      matter: AutoMovieArchetypeMatter.weighed("steel"),
      width: 0.2,
      height: 0.02,
      depth: 0.2,
    });
    const jet = AutoMovieArchetypeStream.part({
      flow: 0.0002,
      speed: 2,
      falls: 0.5,
      look: LOOK,
    });
    const shower = AutoMovieArchetypePart.assemble({
      base: "bracket",
      uses: { bracket: AutoMovieArchetypePart.use(bracket), jet: AutoMovieArchetypePart.use(jet) },
      joins: { spout: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("bracket", "bottom"), AutoMovieArchetypePart.ref("jet", "base")) },
      controls: { pouring: AutoMovieArchetypePart.ref("jet", "pouring") },
      ports: { spray: AutoMovieArchetypePart.ref("jet", "base") },
    });
    const result = readPartProducts(compiler, shower);
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.controls, { pouring: 0 });
    assert.ok(result.ports?.spray);
    const scene = sceneOf(compiler);
    const outputs = streamOutputs(scene);
    assert.equal(outputs.length, 1);
    assert.ok(Math.abs(outputs[0]!.factor - 0.0002) < 1e-15);
  } finally {
    compiler.close();
  }
});

test("stream reports both independent faults in order and keeps an unaffected sibling", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const faulty = AutoMovieArchetypeStream.part({
      flow: 0.0001,
      speed: 1,
      falls: 0.2,
      look: { ...LOOK, opacity: -1, roughness: -0.5 },
    });
    const sound = AutoMovieArchetypeBlock.part({
      matter: AutoMovieArchetypeMatter.weighed("oak"),
      width: 0.1,
      height: 0.1,
      depth: 0.1,
    });
    const composition = AutoMovieArchetypePart.assemble({
      base: "block",
      uses: { stream: AutoMovieArchetypePart.use(faulty), block: AutoMovieArchetypePart.use(sound) },
      joins: { streamOnBlock: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("block", "top"), AutoMovieArchetypePart.ref("stream", "base")) },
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

test("stream binds symbolic flow, speed and falls expressions", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const flow: IAutoMovieModelDeclaration.IExpression<string> = { dimension: "flow" };
    const speed: IAutoMovieModelDeclaration.IExpression<string> = { dimension: "speed" };
    const falls: IAutoMovieModelDeclaration.IExpression<string> = { dimension: "falls" };
    const stream = AutoMovieArchetypeStream.part({ flow, speed, falls, look: LOOK });
    const result = readPartProducts(
      compiler,
      AutoMovieArchetypePart.use(stream, {
        draw: AutoMovieArchetypeDraw.draw<"flow" | "speed" | "falls">({
          family: "stream-symbolic",
          units: { flow: "m3", speed: "m/s", falls: "m" },
          fixed: { flow: 0.0001, speed: 1.5, falls: 0.4 },
        }),
      }),
    );
    assert.deepEqual(result.errors, []);
    const outputs = streamOutputs(sceneOf(compiler));
    assert.equal(outputs.length, 1);
    assert.ok(Math.abs(outputs[0]!.factor - 0.0001) < 1e-15);
    assert.equal(outputs[0]!.to.speed, 1.5);
    assert.equal(outputs[0]!.to.falls, 0.4);
  } finally {
    compiler.close();
  }
});

test("stream follows mirrored and rotated uses", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const stream = AutoMovieArchetypeStream.part({ flow: 0.0001, speed: 1.2, falls: 0.3, look: LOOK });
    const mirrored = readPartProducts(
      compiler,
      AutoMovieArchetypePart.assemble({
        base: "stream",
        uses: { stream: AutoMovieArchetypePart.use(stream, { mirror: "x" }) },
        joins: {},
        ports: { base: AutoMovieArchetypePart.ref("stream", "base") },
      }),
    );
    assert.deepEqual(mirrored.errors, []);
    assert.deepEqual(mirrored.ports?.base?.xyz, [0, 0, 0]);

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
          stream: AutoMovieArchetypePart.use(AutoMovieArchetypeStream.part({ flow: 0.0001, speed: 1.2, falls: 0.3, look: LOOK })),
        },
        joins: { stream: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "mount"), AutoMovieArchetypePart.ref("stream", "base")) },
        ports: { base: AutoMovieArchetypePart.ref("stream", "base") },
      }),
    );
    assert.deepEqual(rotated.errors, []);
    const frame = rotated.ports?.base;
    assert.ok(frame);
    assert.ok(Math.abs((frame.xyzw[2] ?? 0) - Math.SQRT1_2) < 1e-9);
    assert.ok(Math.abs((frame.xyzw[3] ?? 0) - Math.SQRT1_2) < 1e-9);
  } finally {
    compiler.close();
  }
});
