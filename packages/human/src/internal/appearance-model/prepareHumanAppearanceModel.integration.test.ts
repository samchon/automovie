import assert from "node:assert/strict";

import { AutoMovieCompiler, type IAutoMovieCompilerExecution } from "@automovie/compiler";
import type { IAutoMovieGeneratorInputs, IAutoMovieHumanAppearance, IAutoMovieImage, IAutoMovieMesh } from "@automovie/interface";
import { test } from "vitest";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { HUMAN_TEST_APPEARANCE as APPEARANCE } from "../test/appearance/HUMAN_TEST_APPEARANCE";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";

test("a shared appearance read depends only on the chosen attachment revision", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.smallWoman;
  const appearance: IAutoMovieHumanAppearance = { ...APPEARANCE, attachments: [
    { region: "lash", side: "right", factory: "curve", revision: "one" },
  ] } as const;
  const body: IAutoMovieGeneratorInputs["skin"] = {
    type: "skin", id: "surface", detail: "coordinates",
    human: { type: "human", id: "actor", parameters: { ...params, appearance } },
  } as const;
  const shared: ReturnType<typeof AutoMovieCompiler.createSharedStore> = AutoMovieCompiler.createSharedStore({ version: "hair" });
  let built: number = 0;
  const runs: string[] = [];
  const ids: string[] = [];
  const preparations: string[] = [];
  const work: [string, string, number, number][] = [];
  const sizes: {
    imageCharacters: number[];
    meshBytes: number;
    /** Part, render vertices, morph targets, bytes not counted on an earlier part, physical sources. */
    parts: [string, number, number, number, number][];
    warnings: string[];
  }[] = [];
  try {
    for (const revision of ["one", undefined, "two", "one"]) {
      const attachments: IAutoMovieHumanPartFactories["attachments"] = revision ? {
        curve: {
          revision, region: "lash",
          prepare({ source, side, anatomical }: IAutoMovieHumanPartFactories.IAttachmentInput<"lash">): ReturnType<IAutoMovieHumanPartFactories.IAttachmentBuilder<"lash">["prepare"]> {
            ++built;
            assert.equal(side, "right");
            return { part: anatomical({ ...source, length: 8 }) };
          },
        },
      } : undefined;
      const compiler: AutoMovieCompiler = new AutoMovieCompiler({
        shared, modelFactories: { human: { attachments } },
        observe: (event: IAutoMovieCompilerExecution): void => {
          // An execution is told before its answer is stored, so the next
          // event shows the charge of that answer and what it evicted.
          if (["human.appearance", "human.appearanceSurface", "human.boundSkin", "human.skinSurface"].includes(event.name))
            work.push([event.name, event.type, shared.size, shared.bytes]);
          if (event.name === "human.appearance" && (event.type === "execute" || event.type === "reuse"))
            runs.push(event.type);
        },
      });
      try {
        const base: ReturnType<typeof compiler.model.product<[typeof body, { type: "skinPreparation" }]>> = compiler.model.product(body, { type: "skinPreparation" });
        assert.ok(base.success);
        preparations.push(base.value.identity);
        const read: ReturnType<typeof compiler.model.product<[typeof body, { type: "appearance"; size: number }]>> = compiler.model.product(body, { type: "appearance", size: 256 });
        if (!read.success) assert.fail(JSON.stringify(read.errors));
        ids.push(read.value.model.id);
        // Measure the carried images and distinct vertex and morph buffers without
        // serializing another copy of the person or retaining it across sessions.
        const { images, parts } = read.value.model;
        const seen: Set<object> = new Set<object>();
        let meshBytes: number = 0;
        function count(rows?: number[] | Float32Array | Uint16Array | Uint32Array | null): void {
          if (!rows) return;
          const owner: number[] | ArrayBufferLike = Array.isArray(rows) ? rows : rows.buffer;
          if (seen.has(owner)) return;
          seen.add(owner);
          meshBytes += Array.isArray(owner) ? 8 * owner.length : owner.byteLength;
        }
        const carried: typeof sizes[number]["parts"] = [];
        for (const { id, geometry } of parts) {
          if (geometry.type !== "mesh") continue;
          const mesh: IAutoMovieMesh = geometry.mesh;
          const before: number = meshBytes;
          for (const rows of [mesh.positions, mesh.indices, mesh.normals, mesh.uvs, mesh.colors,
            mesh.skin?.weights, mesh.skin?.boneIndices]) count(rows);
          for (const target of mesh.targets ?? []) {
            count(target.indices);
            count(target.positions);
            count(target.normals);
          }
          carried.push([id, mesh.positions.length / 3, mesh.targets?.length ?? 0, meshBytes - before, mesh.physicalVertices?.sources.length ?? 0]);
        }
        sizes.push({
          imageCharacters: images?.map(({ data }: IAutoMovieImage): number => data.length) ?? [],
          meshBytes,
          parts: carried,
          warnings: read.warnings?.map(({ reason }: NonNullable<typeof read.warnings>[number]): string => reason).filter((reason: string): boolean => reason.startsWith("size:")) ?? [],
        });
        work.push(["product", revision ?? "missing", shared.size, shared.bytes]);
        const choices: NonNullable<typeof read.warnings> = read.warnings?.filter((entry: NonNullable<typeof read.warnings>[number]): boolean => entry.segments.includes("attachments")) ?? [];
        assert.deepEqual(choices.map((entry: typeof choices[number]): (string | number)[] => entry.segments.slice(-2)),
          revision === "one" ? [] : [[0, revision ? "revision" : "factory"]]);
      } finally {
        compiler.close();
      }
    }
    assert.equal(new Set(preparations).size, 1);
    assert.deepEqual(runs, ["execute", "execute", "execute", "reuse"],
      JSON.stringify({ runs, built, ids, capacity: shared.capacity, work, sizes }));
    assert.equal(built, 1);
    assert.equal(ids[0], ids[3]);
    assert.notEqual(ids[0], ids[1]);
    assert.notEqual(ids[0], ids[2]);
  } finally {
    shared.close();
  }
});
