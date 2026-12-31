import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieMesh, IAutoMovieModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bareHumanParameters } from "../../executable/capture/bareHumanParameters";
import { decodeHumanSkin } from "../skin-rig/archive/decodeHumanSkin";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";

function body(model: IAutoMovieModel): IAutoMovieMesh {
  const part = model.parts.find(({ id }) => id === "body");
  assert.ok(part?.geometry.type === "mesh");
  return part.geometry.mesh;
}

for (const route of ["skin", "scene", "appearance", "pigmented appearance", "wearerSkin", "archive", "dressing", "posed dressing"] as const)
  test(`the ${route} route rebuilds the finished skin on repeat, foot edit and undo`, () => {
    const events: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe(event, onComplete) {
        if (event.type === "reuse") events.push("reuse:" + event.name);
        if (event.name === "model.assembly" && (event.type === "execute" || event.type === "reuse"))
          events.push(event.name);
        if (event.type === "service") onComplete?.(() => events.push(event.name));
      },
    });
    const original = bareHumanParameters(HUMAN_TEST_PEOPLE.averageMan.params);
    if (route === "pigmented appearance")
      original.pigmentation = { melanin: 0.1, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "green" };
    const feet = original.extremities!.feet!;
    const edited = {
      ...original,
      extremities: {
        ...original.extremities,
        feet: { ...feet, left: { ...feet.left, footLength: feet.left!.footLength! + 2 } },
      },
    };
    const seen = new WeakSet<object>();
    const read = (parameters: typeof original) => {
      const input = {
        type: "skin", id: "draw", detail: "draw",
        human: { type: "human", id: "person", parameters },
      } as const;
      if (route === "wearerSkin") {
        const wearer = compiler.model.product({
          type: "dressing", id: "fit", wearer: input.human, layers: [],
        }, { type: "wearerSkin" });
        if (!wearer.success) assert.fail(JSON.stringify(wearer.errors));
        return { mesh: wearer.value.mesh, warnings: wearer.warnings };
      }
      if (route === "archive") {
        const preparation = compiler.model.product(input, { type: "skinPreparation" });
        if (!preparation.success) assert.fail(JSON.stringify(preparation.errors));
        const saved = compiler.model.archive("skin", preparation.value);
        if (!saved.success) assert.fail(JSON.stringify(saved.errors));
        const { identity, archive } = saved.value;
        const decoded = decodeHumanSkin(archive, identity, archive.length);
        return {
          archive: archive.slice(),
          mesh: decoded.bodyMesh,
          diagnostics: [decoded.constructionDiagnostics, decoded.pieceDiagnostics],
          warnings: [...preparation.warnings ?? [], ...saved.warnings ?? []],
        };
      }
      if (route === "dressing" || route === "posed dressing") {
        const dressed = compiler.model.product({
          type: "dressing", id: "fit", layers: [], wearer: input.human,
          ...(route === "posed dressing" && {
            stance: [{ coordinate: { of: "rightLowerArm", axis: "flexion" }, value: 35 }],
          }),
        }, { type: "scene" });
        if (!dressed.success) assert.fail(JSON.stringify(dressed.errors));
        return { mesh: body(dressed.value), warnings: dressed.warnings };
      }
      if (route === "scene") {
        const scene = compiler.model.product(input, { type: "scene" });
        if (!scene.success) assert.fail(JSON.stringify(scene.errors));
        return { mesh: body(scene.value), warnings: scene.warnings };
      }
      if (route === "appearance" || route === "pigmented appearance") {
        const appearance = compiler.model.product(input, { type: "appearance", size: 256 });
        if (!appearance.success) assert.fail(JSON.stringify(appearance.errors));
        return { mesh: body(appearance.value.model), warnings: appearance.warnings };
      }
      const skin = compiler.model.product(input, { type: "skin" });
      if (!skin.success) assert.fail(JSON.stringify(skin.errors));
      return {
        mesh: skin.value.bodyMesh,
        diagnostics: [skin.value.constructionDiagnostics, skin.value.pieceDiagnostics],
        warnings: skin.warnings,
      };
    };
    try {
      let base: ReturnType<typeof read> | undefined;
      for (const parameters of [original, structuredClone(original), edited, structuredClone(original)]) {
        events.length = 0;
        const result = read(parameters);
        const { mesh } = result;
        for (const stage of ["human.headLayout", "human.armSketches"])
          assert.equal(events.filter((name) => name === stage).length, 1, stage);
        // Services close on return. All rows must be finished before even a
        // reusable generic assembly is read. The wearer's mesh goes straight out.
        const inference = [
          "human.anthropometry", "human.admittedParameters", "human.rigPlacement", "human.parameterRig",
        ];
        for (const stage of inference) assert.ok(!events.includes("reuse:" + stage), stage);
        const work = [
          ...inference,
          "human.sketchSkin", "human.buildSurface", "human.registerSurface", "human.skinSurface",
        ];
        if (route === "dressing" || route === "wearerSkin") work.push("human.skinWearer");
        if (route === "wearerSkin") work.push("human.wearerContact");
        work.push("human.trimSkin", "human.skinNormals", "human.boundSkin");
        if (route === "posed dressing") work.push("human.posedWearer");
        if (route !== "wearerSkin") work.push("model.assembly");
        assert.deepEqual(events.filter((name) => work.includes(name)), work);
        assert.ok(mesh.skin && mesh.indices && mesh.normals);
        assert.ok(mesh.positions.length > 0 && mesh.indices.length > 0);
        assert.equal(mesh.normals.length, mesh.positions.length);
        assert.equal(mesh.skin.weights.length, (mesh.skin.influences ?? 4) * mesh.positions.length / 3);
        for (const rows of [mesh.positions, mesh.indices, mesh.normals, mesh.skin.weights, mesh.skin.boneIndices]) {
          assert.ok(!seen.has(rows), "each construction must produce fresh rows");
          seen.add(rows);
        }
        if (base === undefined) base = result;
        else if (parameters === edited) assert.notDeepEqual(mesh.positions, base.mesh.positions);
        else {
          assert.deepEqual(mesh.positions, base.mesh.positions);
          assert.deepEqual(mesh.indices, base.mesh.indices);
          assert.deepEqual(mesh.normals, base.mesh.normals);
          assert.deepEqual(mesh.skin, base.mesh.skin);
          assert.deepEqual(mesh.targets, base.mesh.targets);
          if ("archive" in base) {
            assert.ok("archive" in result);
            assert.deepEqual(result.archive, base.archive);
          }
          if ("diagnostics" in base) {
            assert.ok("diagnostics" in result);
            assert.deepEqual(result.diagnostics, base.diagnostics);
          }
          assert.deepEqual(result.warnings, base.warnings);
        }
      }
    } finally {
      compiler.close();
    }
  });
