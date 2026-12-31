import assert from "node:assert/strict";

import { AutoMovieCompiler, type IAutoMovieCompilerGenerator } from "@automovie/compiler";
import type { IAutoMovieDressing, IAutoMovieModelProducts } from "@automovie/interface";
import { afterAll, beforeAll, describe, test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";

test("a body of a generator of the caller is dressed on the surface that this generator gives", () => {
  const surface: IAutoMovieModelProducts["wearer"] = {
    positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]),
    indices: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3], joints: {},
  };
  // Its input would stand in `IAutoMovieGeneratorInputs`, which this package must not widen for itself.
  const generator: IAutoMovieCompilerGenerator = {
    products: { mannequin: ["wearer"] } as IAutoMovieCompilerGenerator["products"],
    install: () => () => ({ product: (() => ({ success: true, value: surface })) as never }),
  };
  const dressing = {
    type: "dressing", id: "fit", layers: [], wearer: { type: "mannequin", id: "stand" },
  } as unknown as IAutoMovieDressing;
  const compiler = new AutoMovieCompiler({ generators: [generator] });
  try {
    const worn = compiler.model.product(dressing, { type: "dressed" });
    if (!worn.success) assert.fail(JSON.stringify(worn.errors));
    assert.deepEqual(worn.value.body[0]!.positions, Array.from(surface.positions));
    const leaning = { ...dressing, stance: [{ joint: "hip", channel: "flexion", value: 0.1 }] } as unknown as IAutoMovieDressing;
    const plain = compiler.model.product(dressing, { type: "wearer" });
    assert.ok(plain.success);
    assert.deepEqual(plain.warnings ?? [], []);
    const turned = compiler.model.product(leaning, { type: "wearer" });
    assert.ok(turned.success);
    assert.deepEqual(turned.value.positions, surface.positions);
    assert.deepEqual(turned.warnings?.map(({ segments }) => segments.at(-1)), ["stance"]);
    assert.deepEqual(compiler.model.product({ ...leaning }, { type: "wearer" }), turned);
    assert.deepEqual(compiler.model.product(dressing, { type: "wearer" }), plain);
    const fresh = new AutoMovieCompiler({ generators: [generator] });
    try {
      assert.deepEqual(fresh.model.product(leaning, { type: "wearer" }), turned);
      assert.deepEqual(fresh.model.product(dressing, { type: "wearer" }), plain);
    } finally {
      fresh.close();
    }
  } finally {
    compiler.close();
  }
});

describe("inline Human wearer surface and moving-skin reduction share one lifecycle-owned store", () => {
  let shared: ReturnType<typeof AutoMovieCompiler.createSharedStore>;
  beforeAll((): void => {
    shared = AutoMovieCompiler.createSharedStore({ version: "registered-wearer-v1" });
  });
  afterAll((): void => { shared.close(); });

  // A filtered scene or reduction does not need the measurements fixture.
  describe("cold preparation", (): void => {
    let coldExecutions: string[];
    let coldEvictions: string[];
    let coldNeutral: IAutoMovieModelProducts["wearer"];
    let coldLayerCount: number;

    beforeAll(() => {
      coldExecutions = [];
      coldEvictions = [];
      const compiler = new AutoMovieCompiler({
        shared,
        observe: (event) => {
          if (event.type === "execute" || event.type === "service") coldExecutions.push(event.name);
          if (event.type === "evict") coldEvictions.push(event.name);
        },
      });
      const dressing = {
        type: "dressing", id: "fit", layers: [],
        wearer: { type: "human", id: "body", parameters: HUMAN_TEST_PEOPLE.averageMan.params },
      } satisfies IAutoMovieDressing;
      try {
        const taken = compiler.model.product(dressing, { type: "garmentMeasurements" });
        if (!taken.success) assert.fail(JSON.stringify(taken.errors));
        const neutral = compiler.model.product(dressing, { type: "wearer" });
        if (!neutral.success) assert.fail(JSON.stringify(neutral.errors));
        const result = compiler.model.product(dressing, { type: "dressed" });
        if (!result.success) assert.fail(JSON.stringify(result.errors));
        coldNeutral = neutral.value;
        coldLayerCount = result.value.layers.length;
      } finally {
        compiler.close();
      }
    }, 120_000);

    test("an inline Human draws a fresh neutral surface without rigging for each request", () => {
      assert.ok(coldNeutral.indices.length > 0);
      assert.ok(coldNeutral.joints.leftUpperLeg && coldNeutral.joints.rightUpperLeg);
      assert.equal(coldLayerCount, 0);
      const work = JSON.stringify({ executions: coldExecutions, evictions: coldEvictions });
      assert.equal(coldExecutions.filter((name) => name === "human.boundSkin").length, 0, work);
      assert.equal(coldExecutions.filter((name) => name === "human.skinArchive").length, 0, work);
      assert.equal(coldExecutions.filter((name) => name === "human.skinSurface").length, 3, work);
      assert.equal(coldExecutions.filter((name) => name === "human.skinWearer").length, 3, work);
    });
  });

  test("one fitted dressing draws and binds the same inline wearer once", () => {
    const work: string[] = [];
    const compiler = new AutoMovieCompiler({
      shared,
      observe(event) {
        if (event.type === "execute" || event.type === "service") work.push(event.name);
      },
    });
    try {
      const product = compiler.model.product({
        type: "dressing", id: "fit", layers: [],
        wearer: { type: "human", id: "body", parameters: HUMAN_TEST_PEOPLE.averageMan.params },
      } satisfies IAutoMovieDressing, { type: "fittedLayers" });
      if (!product.success) assert.fail(JSON.stringify(product.errors));
      const { scene, fit, layers } = product.value;
      assert.equal(layers.length, 0);
      assert.equal(fit.wearer?.skin, "body");
      const body = scene.parts.find(({ id }) => id === fit.wearer?.skin)?.geometry;
      assert.ok(body?.type === "mesh" && body.mesh.skin && scene.rig);
      const links = new Set(scene.rig.rig.links.map(({ id }) => id));
      assert.ok(body.mesh.skin.joints.length > 0);
      assert.deepEqual(body.mesh.skin.joints.filter((id) => !links.has(id)), []);
      for (const service of ["human.skinSurface", "human.skinWearer", "human.boundSkin"])
        assert.equal(work.filter((name) => name === service).length, 1, JSON.stringify(work));
    } finally {
      compiler.close();
    }
  });

  test("a dressed person is drawn as a model that moves, with the skin and the rig of the person", () => {
    const compiler = new AutoMovieCompiler({ shared });
    try {
      const scene = compiler.model.product({
        type: "dressing", id: "fit", layers: [],
        wearer: { type: "human", id: "body", parameters: HUMAN_TEST_PEOPLE.averageMan.params },
      } satisfies IAutoMovieDressing, { type: "scene" });
      if (!scene.success) assert.fail(JSON.stringify(scene.errors));
      assert.equal(scene.value.id, "fit");
      const links = new Set(scene.value.rig?.rig.links.map(({ id }) => id));
      const body = scene.value.parts.find(({ id }) => id === "body")?.geometry;
      assert.ok(body?.type === "mesh" && body.mesh.skin);
      assert.deepEqual(body.mesh.skin.joints.filter((joint) => !links.has(joint)), []);
    } finally {
      compiler.close();
    }
  });

  test("the skin that bears cloth on a moving person leaves the drawn one as far as the dressing states", () => {
    // Reduce independently, including when this is the first request in the store.
    const compiler = new AutoMovieCompiler({ shared });
    try {
      function read(deviation?: number) {
        const product = compiler.model.product({
          type: "dressing", id: "fit", layers: [], ...(deviation !== undefined && { deviation }),
          wearer: { type: "human", id: "body", parameters: HUMAN_TEST_PEOPLE.averageMan.params },
        } satisfies IAutoMovieDressing, { type: "wearerSkin" });
        if (!product.success) assert.fail(JSON.stringify(product.errors));
        return {
          deviation: product.value.deviation, vertices: product.value.vertices.length,
          told: (product.warnings ?? []).filter(({ segments }) => segments.at(-1) === "deviation").map(({ severity }) => severity),
        };
      }
      const usual = read();
      const wide = read(0.005);
      assert.deepEqual([usual.told, wide.told, wide.deviation], [[], [], 0.005]);
      assert.ok(wide.vertices < usual.vertices, `${wide.vertices} is not below ${usual.vertices}`);
      assert.deepEqual(read(-0.001), { ...usual, told: ["warning"] });
    } finally {
      compiler.close();
    }
  });
});
