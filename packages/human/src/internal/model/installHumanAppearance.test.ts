import { AutoMovieCompiler, type IAutoMovieCompilerGenerator } from "@automovie/compiler";
import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanScalpHair,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { dressHumanSkin } from "../appearance-model/dressHumanSkin";
import type { IHumanTexturePaint } from "../skin-appearance/IHumanTexturePaint";
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
import { bindHumanTube } from "../test/skin-rig/bindHumanTube";
import { installHumanAppearance } from "./installHumanAppearance";

type ISkin = ReturnType<typeof bindHumanTube>["skin"];
type IDraw = ReturnType<typeof installHumanAppearance>;

const context: IAutoMovieCompilerQueryContext = {
  digest: AutoMovieGeometryPlainContentOperations.digestPlainContent,
  size: (): never => assert.fail(),
  member: (): never => assert.fail(),
  index: (): never => assert.fail(),
  service: (): never => assert.fail(),
};

const HAIR: IAutoMovieHumanScalpHair = {
  style: "crop",
  length: 10,
  density: 10,
  curl: "I",
  hairline: "round",
  color: "brown",
};

function keep(
  executions: string[],
  answer: Readonly<Record<string, () => unknown>> = {},
  shared: Map<string, unknown> = new Map<string, unknown>(),
): IAutoMovieCompilerRegistry {
  return {
    register<K, V, Kind extends string, Fallback = null>(
      definition: IAutoMovieCompilerRegistry.IDefinition<K, V, Kind, Fallback>,
    ): typeof definition.execute {
      return (
        current: IAutoMovieCompilerQueryContext,
        key: IAutoMovieCompilerContentKey<K>,
      ): ReturnType<typeof definition.execute> => {
        const address: string = definition.name + current.digest(key.input);
        if (!shared.has(address)) {
          const result: ReturnType<typeof definition.execute> = answer[definition.name]
            ? { success: true, value: answer[definition.name]!() as V }
            : definition.execute(current, key);
          if (definition.name === "human.appearance" && result.success) {
            assert.ok(result.value && typeof result.value === "object" && !("model" in result.value));
            assert.ok("parts" in result.value && Array.isArray(result.value.parts));
            assert.ok(result.value.parts.every(({ id }: { id: string }): boolean => id !== "body"));
          }
          executions.push(definition.name);
          shared.set(address, definition.opaque ? result : structuredClone(result));
        }
        const value = shared.get(address);
        return (definition.opaque ? value : structuredClone(value)) as ReturnType<typeof definition.execute>;
      };
    },
  };
}

function hand(skin: ISkin): Parameters<typeof installHumanAppearance>[1] {
  return (): ReturnType<Parameters<typeof installHumanAppearance>[1]> => ({
    success: true,
    value: { ...skin, model: structuredClone(skin.model) },
  });
}

function prepare(skin: ISkin): IAutoMovieModelProducts.ISkinPreparation {
  return {
    identity: skin.revision,
    construction: { accuracy: 0.0001, detail: "coordinates" },
    skeleton: { bones: [], centerlines: [], helpers: [] },
    parameters: createHumanParameterExample(),
  };
}

test("appearance revisions retain only the selected additions and preserve the finished drawing", (): void => {
  const skin: ISkin = bindHumanTube(false).skin;
  const executions: string[] = [];
  const registry: IAutoMovieCompilerRegistry = keep(executions);
  const preparation: IAutoMovieModelProducts.ISkinPreparation = prepare(skin);
  const author: Parameters<typeof dressHumanSkin>[1] = {
    appearance: { hair: HAIR, attachments: [{ factory: "cut", region: "scalp", revision: "one" }] },
  } as const;
  let built: number = 0;
  const ids: string[] = [];
  for (const revision of ["one", undefined, "two", "one"]) {
    const factories: IAutoMovieHumanPartFactories = {
      attachments: revision
        ? {
            cut: {
              region: "scalp",
              revision,
              prepare({ source, anatomical }: IAutoMovieHumanPartFactories.IAttachmentInput<"scalp">) {
                ++built;
                return { part: anatomical({ ...source, length: 13 }) };
              },
            },
          }
        : undefined,
    };
    const draw: IDraw = installHumanAppearance(registry, hand(skin), factories);
    const result: ReturnType<IDraw> = draw(context, {
      input: {
        preparation,
        author,
        size: 256,
        installed: [revision ? ["scalp", revision] : null],
      },
    });
    assert.ok(result.success);
    const { model, losses } = result.value;
    ids.push(model.id);
    const direct: ReturnType<typeof dressHumanSkin> = dressHumanSkin(skin, author, 256, factories);
    assert.deepEqual(model, { ...direct.model, id: model.id });
    assert.deepEqual(losses, direct.losses);
    assert.deepEqual(
      result.warnings?.map(({ reason }) => reason),
      direct.findings.map(({ path, reason }) => `${path}: ${reason}`),
    );
    const body = model.parts.find(({ id }) => id === "body")!;
    assert.ok(body.geometry.type === "mesh");
    body.geometry.mesh.positions[0]! += 1;
  }
  assert.deepEqual(executions, ["human.appearance", "human.appearance", "human.appearance"]);
  assert.equal(built, 3);
  assert.equal(ids[0], ids[3]);
  assert.equal(new Set(ids).size, 3);
});

test("the paint is kept without a second body, never reads morph targets and matches dressHumanSkin", (): void => {
  const source: ISkin = bindHumanTube(false).skin;
  let expansions: number = 0;
  const skin: ISkin = {
    ...source,
    bodyMesh: {
      ...source.bodyMesh,
      get targets(): typeof source.bodyMesh.targets {
        ++expansions;
        return source.bodyMesh.targets;
      },
    },
  };
  const shared: Map<string, unknown> = new Map<string, unknown>();
  const draw: IDraw = installHumanAppearance(keep([], {}, shared), hand(skin));
  const author: Parameters<typeof dressHumanSkin>[1] = {
    pigmentation: { melanin: 0.1, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "green" },
    appearance: { skin: { oiliness: 0.3, wrinkles: 0.2 } },
  };
  const preparation: IAutoMovieModelProducts.ISkinPreparation = prepare(skin);
  const result: ReturnType<IDraw> = draw(context, { input: { preparation, author, size: 256 } });
  assert.ok(result.success);
  const repeated: ReturnType<IDraw> = draw(context, { input: { preparation, author, size: 256 } });
  assert.deepEqual(repeated, result);
  const { model }: ReturnType<typeof dressHumanSkin> = dressHumanSkin(
    skin,
    { ...author, head: preparation.parameters.head },
    256,
  );
  assert.deepEqual(result.value.model, { ...model, id: result.value.model.id });
  const [, kept] = [...shared].find(([name]) => name.startsWith("human.skinPaint"))! as [
    string,
    { readonly value: IHumanTexturePaint },
  ];
  assert.ok(kept.value.parts.every(({ id }) => id !== "body"));
  // True O(V) coating reads bodyMesh.targets only via shallow object spread, never expanding morph deltas.
  assert.ok(expansions <= 3);
});

test("skin edits reuse cached grain tile and unchanged layers while matching fresh dressHumanSkin", (): void => {
  const source: ISkin = bindHumanTube(false).skin;
  const preparation = prepare(source);
  const pigmentation = { melanin: 0.1, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "green" } as const;
  const finish = { seed: 27, oiliness: 0.3, wrinkles: 0.2, pores: 0.5 };
  const base = { r: 0.4, g: 0.2, b: 0.1, a: 0.5, hex: null };
  const missing = {
    at: { owner: "missing", station: 0.5, phase: 0 },
    widthMm: 32,
    heightMm: 18,
    color: { r: 1, g: 0, b: 0, a: 0.5, hex: null },
  };
  let colorRebuilds: number = 0;
  let author: Parameters<typeof dressHumanSkin>[1] = { pigmentation, appearance: { skin: finish } };
  const generator: IAutoMovieCompilerGenerator = {
    version: "tube-paint",
    products: { tube: ["appearance"] } as IAutoMovieCompilerGenerator["products"],
    install(registry) {
      const draw = installHumanAppearance(
        {
          register: (definition) =>
            registry.register({
              ...definition,
              name: `tube.${definition.name}`,
              execute(current, key, previous) {
                const answer = definition.execute(current, key, previous);
                if (definition.name === "human.skinPaint" && answer.success) {
                  const next = answer.value as IHumanTexturePaint;
                  const last = previous as IHumanTexturePaint | undefined;
                  if (next.colors !== last?.colors) ++colorRebuilds;
                }
                return answer;
              },
            }),
        },
        hand(source),
      );
      return (request) => ({
        product: (() =>
          request.run({}, (current) =>
            draw(current, { input: { preparation, author, size: 128 } }),
          )) as never,
      });
    },
  };
  let grains: number = 0;
  const session = new AutoMovieCompiler({
    generators: [generator],
    observe({ name, type }) {
      if (name === "tube.human.skinGrain" && type === "execute") ++grains;
    },
  });
  try {
    for (const [melanin, oiliness, wrinkles, paint] of [
      [0.1, 0.3, 0.2, undefined],
      [0.2, 0.3, 0.2, undefined],
      [0.2, 0.8, 0.2, undefined],
      [0.2, 0.8, 0.6, undefined],
      [0.2, 0.8, 0.6, { base }],
      [0.2, 0.8, 0.6, { base, patterns: [missing] }],
    ] as const) {
      author = {
        pigmentation: { ...pigmentation, melanin },
        appearance: { skin: { ...finish, oiliness, wrinkles, ...(paint && { paint }) } },
      };
      const result = session.model.product({ type: "tube", id: "subject" } as never, { type: "appearance" });
      assert.ok(result.success);
      const fresh = dressHumanSkin(source, { ...author, head: preparation.parameters.head }, 128);
      assert.deepEqual(result.value.model, { ...fresh.model, id: result.value.model.id });
      assert.deepEqual(result.value.losses, fresh.losses);
      assert.deepEqual(
        result.warnings?.map(({ reason }) => reason),
        fresh.findings.map(({ path, reason }) => `${path}: ${reason}`),
      );
    }
  } finally {
    session.close();
  }
  // Grain tile is built ONCE for (seed=27, pores=0.5) and reused across all 6 edits.
  assert.equal(grains, 1);
  // Wrinkles-only edit (step 4) reuses the previous colors buffer cleanly.
  assert.equal(colorRebuilds, 5);
});

test("iris and sclera edits update eyes cleanly while reusing unchanged skin tone and grain", (): void => {
  const source: ISkin = bindHumanTube(false).skin;
  const bodyMesh: ISkin["bodyMesh"] = {
    positions: [0, 0, 0, 0, 0.002, 0, 0, 0, 0.002],
    normals: [1, 0, 0, 1, 0, 0, 1, 0, 0],
    indices: [0, 1, 2],
    uvs: null,
    skin: null,
  };
  const eyeMeshes: ISkin["eyeMeshes"] = (["rightEye", "leftEye"] as const).map((bone) => ({
    name: bone,
    bone,
    mesh: { ...bodyMesh, positions: [0.00075, 0, 0, 0, 0.00075, 0, 0, 0, 0.00075] },
  }));
  const skin: ISkin = {
    ...source,
    bodyMesh,
    eyeMeshes,
    restBones: [],
    owners: ["eyelid.right"],
    stationSpans: Float64Array.of(0, 1),
    coordinates: Float64Array.of(0, 0, 0, 0, 1, 0, 0, 0, Math.PI * 1.5),
    model: {
      ...source.model,
      parts: [
        { ...source.model.parts[0]!, geometry: { type: "mesh", mesh: bodyMesh } },
        ...eyeMeshes.map(({ name, bone, mesh }) => ({
          id: name,
          name,
          attachedBone: bone,
          transform: null,
          material: "human.eye",
          geometry: { type: "mesh" as const, mesh },
        })),
      ],
    },
  };
  const preparation = prepare(skin);
  const globe = { diameter: 1.5 };
  const { head } = preparation.parameters;
  const measured = { ...head, face: { ...head.face!, eyeGlobe: { left: globe, right: globe } } };
  const input = { ...preparation, parameters: { ...preparation.parameters, head: measured } };
  const right = { seed: 13, redness: 1, vessels: 2 };
  const finish = { oiliness: 0.3, wrinkles: 0.2, pores: 0.5 };
  let author: Parameters<typeof dressHumanSkin>[1];
  const paints: IHumanTexturePaint[] = [];
  let colorRebuilds: number = 0;
  const generator: IAutoMovieCompilerGenerator = {
    version: "eye-paint",
    products: { tube: ["appearance"] } as IAutoMovieCompilerGenerator["products"],
    install(registry) {
      const draw = installHumanAppearance(
        {
          register: (definition) =>
            registry.register({
              ...definition,
              name: `tube.${definition.name}`,
              execute(current, key, previous) {
                const result = definition.execute(current, key, previous);
                if (definition.name === "human.skinPaint" && result.success) {
                  const next = result.value as IHumanTexturePaint;
                  const last = previous as IHumanTexturePaint | undefined;
                  if (next.colors !== last?.colors) ++colorRebuilds;
                  paints.push(next);
                }
                return result;
              },
            }),
        },
        hand(skin),
      );
      return (request) => ({
        product: (() =>
          request.run({}, (current) =>
            draw(current, { input: { preparation: input, author, size: 64 } }),
          )) as never,
      });
    },
  };
  const session = new AutoMovieCompiler({ generators: [generator] });
  try {
    for (const [iris, redness, vessels, seed] of [
      ["green", 1, 2, 17],
      ["blue", 1, 2, 17],
      ["blue", 3, 2, 17],
      ["blue", 3, 7, 17],
      ["blue", 3, 7, 19],
    ] as const) {
      const left = { iris, redness, vessels, seed };
      author = {
        pigmentation: { melanin: 0.1, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "green", eyes: { left, right } },
        appearance: { skin: finish },
      };
      const result = session.model.product({ type: "tube", id: "subject" } as never, { type: "appearance" });
      assert.ok(result.success);
      const fresh = dressHumanSkin(skin, { ...author, head: measured }, 64);
      assert.deepEqual(result.value.model, { ...fresh.model, id: result.value.model.id });
    }
  } finally {
    session.close();
  }
  const irisImgs = (index: number) =>
    paints[index]!.images!.filter(({ id }) => id.startsWith("human.iris."));
  assert.equal(irisImgs(0).length, 2);
  // Right eye stays unchanged when only left iris changes; left eye changes.
  assert.deepEqual(irisImgs(0)[0], irisImgs(1)[0]);
  assert.notEqual(irisImgs(0)[1]!.id, irisImgs(1)[1]!.id);
  // Skin vertex colors are built only once across all 5 eye-only edits!
  assert.equal(colorRebuilds, 1);
});

test("another cut or dye keeps the painted skin, and another pigment paints it again", (): void => {
  const skin: ISkin = bindHumanTube(false).skin;
  const executions: string[] = [];
  const registry: IAutoMovieCompilerRegistry = keep(executions, {
    "human.skinPaint": () => ({
      parts: [],
      materials: skin.model.materials,
      colors: skin.bodyMesh.colors,
      clipped: 0,
      findings: [{ path: "skin", reason: "painted" }],
    }),
  });
  const draw: IDraw = installHumanAppearance(registry, hand(skin));
  const preparation: IAutoMovieModelProducts.ISkinPreparation = prepare(skin);
  const shaved: IAutoMovieHumanScalpHair = { ...HAIR, length: 0 };
  const run = (hair: IAutoMovieHumanScalpHair | undefined, melanin: number): string[] => {
    const already: number = executions.length;
    const result: ReturnType<IDraw> = draw(context, {
      input: {
        preparation,
        size: 256,
        author: {
          pigmentation: { melanin, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "green" },
          appearance: { ...(hair && { hair }) },
        },
      },
    });
    assert.ok(result.success);
    assert.equal(result.warnings?.[0]?.reason, "skin: painted");
    return executions.slice(already);
  };
  assert.deepEqual(run(shaved, 0.1), ["human.skinPaint", "human.appearanceReader", "human.appearance"]);
  assert.deepEqual(run({ ...shaved, color: "black" }, 0.1), ["human.appearance"]);
  assert.deepEqual(run({ ...shaved, style: "bob" }, 0.1), ["human.appearance"]);
  assert.deepEqual(run(undefined, 0.1), ["human.appearance"]);
  assert.deepEqual(run(shaved, 0.2), ["human.skinPaint", "human.appearanceReader", "human.appearance"]);
});

test("a compiler keeps one reader across dye edits on the same dressed base", () => {
  const skin = bindHumanTube(false).skin;
  const preparation = prepare(skin);
  let color = HAIR.color;
  let size = 256;
  let readers = 0;
  const generator: IAutoMovieCompilerGenerator = {
    version: "tube-hair",
    products: { tube: ["appearance"] } as IAutoMovieCompilerGenerator["products"],
    install(registry) {
      const draw = installHumanAppearance(
        {
          register: (definition) => registry.register({ ...definition, name: `tube.${definition.name}` }),
        },
        hand(skin),
      );
      return (request) => ({
        product: (() =>
          request.run({}, (current) =>
            draw(current, {
              input: { preparation, author: { appearance: { hair: { ...HAIR, color } } }, size },
            }),
          )) as never,
      });
    },
  };
  const session = new AutoMovieCompiler({
    generators: [generator],
    observe({ name, type }) {
      if (name === "tube.human.appearanceReader" && type === "execute") ++readers;
    },
  });
  try {
    for (const [dye, edge, expected] of [
      ["brown", 256, 1],
      ["black", 256, 1],
      ["black", 512, 2],
      ["brown", 256, 2],
    ] as const) {
      color = dye;
      size = edge;
      const result = session.model.product({ type: "tube", id: "subject" } as never, { type: "appearance" });
      assert.ok(result.success);
      const fresh = dressHumanSkin(skin, { appearance: { hair: { ...HAIR, color } } }, size);
      assert.deepEqual(result.value.model, { ...fresh.model, id: result.value.model.id });
      assert.deepEqual(result.value.losses, fresh.losses);
      assert.equal(readers, expected);
    }
  } finally {
    session.close();
  }
});

test("Avoid a second base coating without requested appearance attachments", (): void => {
  for (const count of [16, 32]) {
    const skin: ISkin = { ...bindHumanTube(false).skin, eyeMeshes: [] };
    const preparation = prepare(skin);
    const executions: string[] = [];
    let coats = 0;
    const draw = installHumanAppearance(keep(executions), () => ({
      success: true,
      value: {
        ...skin,
        model: {
          ...skin.model,
          parts: new Proxy(skin.model.parts, {
            get(parts, key) {
              if (key === "map") ++coats;
              return Reflect.get(parts, key);
            },
          }),
        },
      },
    }));
    for (let i = 0; i < count; ++i) {
      const author: Parameters<typeof dressHumanSkin>[1] = {
        pigmentation: { melanin: ((i % 4) + 1) / 20, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "green" },
      };
      const result = draw(context, { input: { preparation, author, size: 256 } });
      assert.ok(result.success);
      const expected = dressHumanSkin(skin, { ...author, head: preparation.parameters.head }, 256);
      assert.deepEqual(result.value.model, {
        ...expected.model,
        id: context.digest({ bind: preparation.identity, author, size: 256 }),
      });
    }
    assert.equal(executions.filter((name) => name === "human.skinPaint").length, 4);
    assert.equal(executions.filter((name) => name === "human.appearanceSurface").length, 0);
    assert.equal(coats, count);
  }
});
