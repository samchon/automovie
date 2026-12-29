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
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
import { bindHumanTube } from "../test/skin-rig/bindHumanTube";
import { installHumanAppearance } from "./installHumanAppearance";

type ISkin = ReturnType<typeof bindHumanTube>["skin"];
type IDraw = ReturnType<typeof installHumanAppearance>;

const context: IAutoMovieCompilerQueryContext = {
  digest: AutoMovieGeometryPlainContentOperations.digestPlainContent,
  size: (): never => assert.fail(), member: (): never => assert.fail(),
  index: (): never => assert.fail(), service: (): never => assert.fail(),
};

const HAIR: IAutoMovieHumanScalpHair = {
  style: "crop", length: 10, density: 10, curl: "I", hairline: "round", color: "brown",
};

/** A registry that keeps every answer and hands out copies. `answer` stands for the work of the queries it names. */
function keep(
  executions: string[], answer: Readonly<Record<string, () => unknown>> = {},
  shared: Map<string, unknown> = new Map<string, unknown>(),
): IAutoMovieCompilerRegistry {
  return {
    register<K, V, Kind extends string, Fallback = null>(
      definition: IAutoMovieCompilerRegistry.IDefinition<K, V, Kind, Fallback>,
    ): typeof definition.execute {
      return (current: IAutoMovieCompilerQueryContext, key: IAutoMovieCompilerContentKey<K>): ReturnType<typeof definition.execute> => {
        const address: string = definition.name + current.digest(key.input);
        if (!shared.has(address)) {
          const result: ReturnType<typeof definition.execute> = answer[definition.name]
            ? { success: true, value: answer[definition.name]!() as V } : definition.execute(current, key);
          if (definition.name === "human.appearance" && result.success) {
            assert.ok(result.value && typeof result.value === "object" && !("model" in result.value));
            assert.ok("parts" in result.value && Array.isArray(result.value.parts));
            assert.ok(result.value.parts.every(({ id }: { id: string }): boolean => id !== "body"));
          }
          executions.push(definition.name);
          shared.set(address, structuredClone(result));
        }
        return structuredClone(shared.get(address)) as ReturnType<typeof definition.execute>;
      };
    },
  };
}

/** The bound skin as its own query hands it out: another copy of the model at every reading. */
function hand(skin: ISkin): Parameters<typeof installHumanAppearance>[1] {
  return (): ReturnType<Parameters<typeof installHumanAppearance>[1]> =>
    ({ success: true, value: { ...skin, model: structuredClone(skin.model) } });
}

function prepare(skin: ISkin): IAutoMovieModelProducts.ISkinPreparation {
  return {
    identity: skin.revision, construction: { accuracy: 0.0001, detail: "coordinates" },
    skeleton: { bones: [], centerlines: [], helpers: [] }, parameters: createHumanParameterExample(),
  };
}

test("appearance revisions retain only the selected additions and preserve the finished drawing", (): void => {
  const skin: ISkin = bindHumanTube(false).skin;
  const executions: string[] = [];
  const registry: IAutoMovieCompilerRegistry = keep(executions);
  const preparation: IAutoMovieModelProducts.ISkinPreparation = prepare(skin);
  const author: Parameters<typeof dressHumanSkin>[1] = { appearance: { hair: HAIR, attachments: [{ factory: "cut", region: "scalp", revision: "one" }] } } as const;
  let built: number = 0;
  const ids: string[] = [];
  for (const revision of ["one", undefined, "two", "one"]) {
    const factories: IAutoMovieHumanPartFactories = { attachments: revision ? { cut: {
      region: "scalp", revision, prepare({ source, anatomical }: IAutoMovieHumanPartFactories.IAttachmentInput<"scalp">): ReturnType<IAutoMovieHumanPartFactories.IAttachmentBuilder<"scalp">["prepare"]> {
        ++built;
        return { part: anatomical({ ...source, length: 13 }) };
      },
    } } : undefined };
    const draw: IDraw = installHumanAppearance(registry, hand(skin), factories);
    const result: ReturnType<IDraw> = draw(context, { input: {
      preparation, author, size: 256, installed: [revision ? ["scalp", revision] : null],
    } });
    assert.ok(result.success);
    const { model, losses } = result.value;
    ids.push(model.id);
    const direct: ReturnType<typeof dressHumanSkin> = dressHumanSkin(skin, author, 256, factories);
    assert.deepEqual(model, { ...direct.model, id: model.id });
    assert.deepEqual(losses, direct.losses);
    assert.deepEqual(result.warnings?.map(({ reason }: NonNullable<typeof result.warnings>[number]): string => reason), direct.findings.map(({ path, reason }: typeof direct.findings[number]): string => path + ": " + reason));
    const body: typeof model.parts[number] = model.parts.find(({ id }: typeof model.parts[number]): boolean => id === "body")!;
    assert.ok(body.geometry.type === "mesh");
    body.geometry.mesh.positions[0]! += 1;
  }
  // An unpainted body is the bound one, and nothing lies under a selected cut.
  assert.deepEqual(executions, ["human.appearance", "human.appearance", "human.appearance"]);
  // Two direct references and one selected construction, shared on its next use.
  assert.equal(built, 3);
  assert.equal(ids[0], ids[3]);
  assert.equal(new Set(ids).size, 3);
});

test("the paint is kept without a second body and is drawn as it was painted", (): void => {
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
  const cold: number = expansions;
  expansions = 0;
  const repeated: ReturnType<IDraw> = draw(context, { input: { preparation, author, size: 256 } });
  assert.deepEqual(repeated, result);
  const warm: number = expansions;
  const { model }: ReturnType<typeof dressHumanSkin> = dressHumanSkin(skin, { ...author, head: preparation.parameters.head }, 256);
  assert.deepEqual(result.value.model, { ...model, id: result.value.model.id });
  const [, kept] = [...shared].find(([name]) => name.startsWith("human.skinPaint"))! as [string, {
    readonly value: { readonly parts: typeof model.parts; readonly layout: Readonly<Record<string, unknown>> };
  }];
  assert.deepEqual(Object.keys(kept.value.layout).sort(), ["indices", "normals", "sources", "uvs"]);
  assert.ok(kept.value.parts.every(({ id }) => id !== "body"));
  // Both reads expand the targets once. Only the first also measures the
  // expression folds for the normal map.
  assert.equal(warm, 1);
  assert.equal(cold, 2);
});

test("another cut or dye keeps the painted skin, and another pigment paints it again", (): void => {
  const skin: ISkin = bindHumanTube(false).skin;
  const executions: string[] = [];
  // The paint has its own cases. Here only the number of its executions matters.
  const registry: IAutoMovieCompilerRegistry = keep(executions, {
    "human.skinPaint": () => ({ parts: [], materials: skin.model.materials, colors: skin.bodyMesh.colors, findings: [{ path: "skin", reason: "painted" }] }),
  });
  const draw: IDraw = installHumanAppearance(registry, hand(skin));
  const preparation: IAutoMovieModelProducts.ISkinPreparation = prepare(skin);
  // A shaved scalp asks for the paint as any other cut does and grows nothing.
  const shaved: IAutoMovieHumanScalpHair = { ...HAIR, length: 0 };
  const run = (hair: IAutoMovieHumanScalpHair | undefined, melanin: number): string[] => {
    const already: number = executions.length;
    const result: ReturnType<IDraw> = draw(context, { input: {
      preparation, size: 256,
      author: { pigmentation: { melanin, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "green" }, appearance: { ...(hair && { hair }) } },
    } });
    assert.ok(result.success);
    assert.equal(result.warnings?.[0]?.reason, "skin: painted");
    return executions.slice(already);
  };
  assert.deepEqual(run(shaved, 0.1), ["human.skinPaint", "human.appearance"]);
  assert.deepEqual(run({ ...shaved, color: "black" }, 0.1), ["human.appearance"]);
  assert.deepEqual(run({ ...shaved, style: "bob" }, 0.1), ["human.appearance"]);
  assert.deepEqual(run(undefined, 0.1), ["human.appearance"]);
  assert.deepEqual(run(shaved, 0.2), ["human.skinPaint", "human.appearance"]);
});

test("a shared appearance read depends only on the chosen attachment revision", () => {
  const skin = bindHumanTube(false).skin;
  const preparation = prepare(skin);
  const author: Parameters<typeof dressHumanSkin>[1] = {
    appearance: { hair: HAIR, attachments: [{ factory: "cut", region: "scalp", revision: "one" }] },
  };
  const shared = AutoMovieCompiler.createSharedStore();
  const work: string[] = [];
  const sizes: number[] = [];
  const ids: string[] = [];
  let built = 0;
  let freshBuilds = 0;
  let first: IAutoMovieModelProducts["appearance"] | undefined;
  let notices: readonly string[] | undefined;
  try {
    for (const revision of ["one", undefined, "two", "one"]) {
      const makeGenerator = (builtCut: () => void): IAutoMovieCompilerGenerator => {
        const factories: IAutoMovieHumanPartFactories = { attachments: revision ? { cut: {
          region: "scalp", revision,
          prepare({ source, anatomical }: IAutoMovieHumanPartFactories.IAttachmentInput<"scalp">) {
            builtCut();
            return { part: anatomical({ ...source, length: 13 }) };
          },
        } } : undefined };
        // Only the bound tube is supplied. The compiler owns the queries,
        // their input identities, the shared byte charge and the output copy.
        return {
          // The query input includes the selected attachment revision.
          version: "human-test-tube-appearance",
          products: { tube: ["appearance"] } as IAutoMovieCompilerGenerator["products"],
          install(registry) {
            const draw = installHumanAppearance({
              register: (definition) => registry.register({ ...definition, name: "tube." + definition.name }),
            }, hand(skin), factories);
            return (request) => ({
              product: (() => request.run({}, (current) => draw(current, { input: {
                preparation, author, size: 256, installed: [revision ? ["scalp", revision] : null],
              } }))) as never,
            });
          },
        };
      };
      const session = new AutoMovieCompiler({
        shared, generators: [makeGenerator(() => { ++built; })],
        observe({ name, type }) {
          if (name === "tube.human.appearance" && (type === "execute" || type === "reuse")) work.push(type);
        },
      });
      try {
        const result = session.model.product({ type: "tube", id: "subject" } as never, { type: "appearance" });
        assert.ok(result.success);
        const { model } = result.value;
        ids.push(model.id);
        if (revision === "one") {
          const warnings = result.warnings?.map(({ reason }) => reason);
          if (first) {
            assert.deepEqual(result.value, first);
            assert.deepEqual(warnings, notices);
            const fresh = new AutoMovieCompiler({ generators: [makeGenerator(() => { ++freshBuilds; })] });
            try {
              assert.deepEqual(result, fresh.model.product({ type: "tube", id: "subject" } as never, { type: "appearance" }));
            } finally {
              fresh.close();
            }
          } else {
            first = structuredClone(result.value);
            notices = warnings;
          }
        }
        sizes.push(shared.bytes);
      } finally {
        session.close();
      }
    }
    assert.deepEqual(work, ["execute", "execute", "execute", "reuse"]);
    // Only the installed revision that matches the authored selection builds the cut.
    assert.equal(built, 1);
    assert.equal(freshBuilds, 1);
    assert.equal(new Set(ids).size, 3);
    assert.equal(ids[3], ids[0]);
    assert.ok(0 < sizes[0]! && sizes[0]! < sizes[1]! && sizes[1]! < sizes[2]!);
    assert.equal(sizes[3], sizes[2]);
    assert.ok(shared.bytes <= shared.capacity);
  } finally {
    shared.close();
  }
  assert.equal(shared.bytes, 0);
});

test("Avoid a second base coating without requested appearance attachments", (): void => {
  for (const count of [16, 32]) {
    const skin: ISkin = { ...bindHumanTube(false).skin, eyeMeshes: [] };
    const preparation = prepare(skin);
    const executions: string[] = [];
    let coats = 0;
    const draw = installHumanAppearance(keep(executions), () => ({
      success: true, value: {
        ...skin,
        model: { ...skin.model, parts: new Proxy(skin.model.parts, {
          get(parts, key) {
            if (key === "map") ++coats;
            return Reflect.get(parts, key);
          },
        }) },
      },
    }));
    for (let i = 0; i < count; ++i) {
      const author: Parameters<typeof dressHumanSkin>[1] = {
        pigmentation: { melanin: (i % 4 + 1) / 20, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "green" },
      };
      const result = draw(context, { input: { preparation, author, size: 256 } });
      assert.ok(result.success);
      const expected = dressHumanSkin(skin, { ...author, head: preparation.parameters.head }, 256);
      assert.deepEqual(result.value.model, { ...expected.model, id: context.digest({ bind: preparation.identity, author, size: 256 }) });
      assert.deepEqual(result.value.losses, expected.losses);
      assert.deepEqual(result.warnings?.map(({ reason }) => reason), expected.findings.map(({ path, reason }) => path + ": " + reason));
    }
    assert.equal(executions.filter((name) => name === "human.skinPaint").length, 4);
    assert.equal(executions.filter((name) => name === "human.appearanceSurface").length, 0);
    // Paint walks the model once per distinct colour, coating once per answer.
    assert.equal(coats, count + 4);
  }
});
