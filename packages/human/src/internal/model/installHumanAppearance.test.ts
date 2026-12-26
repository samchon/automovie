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

test("appearance revisions retain only the selected additions and preserve the finished drawing", (): void => {
  const skin: ReturnType<typeof bindHumanTube>["skin"] = bindHumanTube(false).skin;
  const context: IAutoMovieCompilerQueryContext = {
    digest: AutoMovieGeometryPlainContentOperations.digestPlainContent,
    size: (): never => assert.fail(), member: (): never => assert.fail(),
    index: (): never => assert.fail(), service: (): never => assert.fail(),
  };
  const shared: Map<string, unknown> = new Map<string, unknown>();
  const executions: string[] = [];
  const registry: IAutoMovieCompilerRegistry = {
    register<K, V, Kind extends string, Fallback = null>(
      definition: IAutoMovieCompilerRegistry.IDefinition<K, V, Kind, Fallback>,
    ): typeof definition.execute {
      return (current: IAutoMovieCompilerQueryContext, key: IAutoMovieCompilerContentKey<K>): ReturnType<typeof definition.execute> => {
        const address: string = definition.name + current.digest(key.input);
        if (!shared.has(address)) {
          const result: ReturnType<typeof definition.execute> = definition.execute(current, key);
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
  const preparation: IAutoMovieModelProducts.ISkinPreparation = {
    identity: skin.revision, construction: { accuracy: 0.0001, detail: "coordinates" },
    skeleton: { bones: [], centerlines: [], helpers: [] }, parameters: createHumanParameterExample(),
  };
  const hair: IAutoMovieHumanScalpHair = {
    style: "crop", length: 10, density: 10, curl: "I", hairline: "round", color: "brown",
  };
  const author: Parameters<typeof dressHumanSkin>[1] = { appearance: { hair, attachments: [{ factory: "cut", region: "scalp", revision: "one" }] } } as const;
  let built: number = 0;
  const ids: string[] = [];
  for (const revision of ["one", undefined, "two", "one"]) {
    const factories: IAutoMovieHumanPartFactories = { attachments: revision ? { cut: {
      region: "scalp", revision, prepare({ source, anatomical }: IAutoMovieHumanPartFactories.IAttachmentInput<"scalp">): ReturnType<IAutoMovieHumanPartFactories.IAttachmentBuilder<"scalp">["prepare"]> {
        ++built;
        return { part: anatomical({ ...source, length: 13 }) };
      },
    } } : undefined };
    const draw: ReturnType<typeof installHumanAppearance> = installHumanAppearance(registry, (): ReturnType<Parameters<typeof installHumanAppearance>[1]> => ({ success: true, value: skin }), factories);
    const result: ReturnType<typeof draw> = draw(context, { input: {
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
  assert.deepEqual(executions, ["human.appearanceSurface", "human.appearance", "human.appearance", "human.appearance"]);
  // Two direct references and one selected construction, shared on its next use.
  assert.equal(built, 3);
  assert.equal(ids[0], ids[3]);
  assert.equal(new Set(ids).size, 3);
});
