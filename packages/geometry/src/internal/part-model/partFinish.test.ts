import type { IAutoMovieModelSubstance, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { partLook } from "./partLook";

const deck: IAutoMovieModelSubstance = {
  id: "deck", density: { value: 620, source: "measured sample" }, acoustic: "wood",
  appearance: { color: "#446688", metallic: 0.625, roughness: 0.375, source: "drawing spec" },
};
const box = { type: "box", width: 2, height: 0.25, depth: 3 } as const;
type Finish = Omit<IAutoMoviePartLeaf.IElement, "shape" | "weight">;

function platform(finish: Finish) {
  return AutoMovieGeometryModel.assemblePart({
    id: "platform", root: { part: {
      type: "leaf", ports: {},
      element: { ...finish, shape: box, weight: { type: "drawing" } },
    } },
  });
}

test("leaf finish keeps named and inline materials, zero overrides and omission through display", () => {
  const color = "#bb8899";
  for (const [finish, name, metallic, roughness] of [
    [{ color, material: "wood", roughness: 0.75, metallic: 0.875 }, "wood", 0.875, 0.75],
    [{ color, material: "wood", roughness: 0.75 }, "wood", 0, 0.75],
    [{ color, substance: deck }, "deck", 0.625, 0.375],
    [{ color, substance: deck, roughness: 0.75 }, "deck", 0.625, 0.75],
    [{ color, substance: deck, metallic: 0, roughness: 0 }, "deck", 0, 0],
    [{ color, substance: deck, material: "deck", metallic: 1 }, "deck", 1, 0.375],
    [{ color }, undefined, 0, 0.8],
    [{ color, material: "concrete" }, "concrete", 0, 0.8],
  ] as const) {
    const result = platform(finish);
    assert.ok(result.success);
    const { model, scene, substances } = result.value;
    const part = model.parts[0]!;
    assert.equal(model.surfaces[part.id], name);
    const material = scene.materials.find((row) => row.id === part.material)!;
    assert.deepEqual([material.metallic, material.roughness, material.baseColor.hex], [metallic, roughness, color]);
    assert.deepEqual(material, model.materials.find((row) => row.id === part.material));
    if (name !== undefined) assert.equal(material.name, name);
    if (name === "deck") assert.deepEqual(substances.deck, deck);
    if (name === undefined) assert.deepEqual(substances, {});
    assert.deepEqual(result, platform(structuredClone(finish)));
  }
});

test("leaf finish distinguishes explicit metalness and keeps the original unmodified look id", () => {
  const issues = new ModelIssues();
  const read = (finish: Finish) => partLook({ shape: box, ...finish }, issues, ["element"]).material!;
  const plain = read({ material: "wood" });
  assert.equal(plain.id, "wood");
  const looks = [0, 1, 0].map((metallic) => read({ material: "wood", metallic }));
  assert.notEqual(looks[0]!.id, looks[1]!.id);
  assert.deepEqual(looks[0], looks[2]);
  assert.deepEqual(looks.map(({ metallic }) => metallic), [0, 1, 0]);
  assert.equal(read({ substance: deck }).baseColor.hex, "#446688");
  assert.equal(read({ metallic: 0.25 }).metallic, 0.25);
  assert.deepEqual(issues.errors, []);
});

test("leaf finish keeps the inline surface and orders independent findings before drawing a usable part", () => {
  const result = platform({ material: "wood", substance: deck, opacity: -1, roughness: -0.5, metallic: 1.5 });
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ producer, kind, segments }) => [producer, kind, ...segments]), [
    ["model.assembly", "conflict", "root", "element", "material"],
    ...["opacity", "roughness", "metallic"].map((field) => ["model.assembly", "range", "root", "element", field]),
  ]);
  const material = result.value.scene.materials[0]!;
  assert.deepEqual([material.opacity, material.roughness, material.metallic], [0, 0, 1]);
  assert.deepEqual(result.value.substances.deck, deck);
  assert.equal(result.value.model.surfaces[result.value.model.parts[0]!.id], "deck");
});

test("leaf finish preserves substances through physical layers, edits and precompiled references", () => {
  for (const metallic of [0.625, 0, 0.625]) {
    const substance = { ...deck, appearance: { ...deck.appearance!, metallic } };
    const leaf: IAutoMoviePartLeaf = {
      type: "leaf", ports: {},
      element: {
        shape: { type: "cylinder", radius: 0.1, height: 1 },
        weight: { type: "measured", kg: 1 }, substance,
      },
      layers: [{ type: "coat", order: 1, roughness: 0.25 }],
    };
    const made = AutoMovieGeometryModel.assemblePart({ id: "source", root: { part: leaf } });
    assert.ok(made.success);
    const use = { id: "copy", root: { part: { type: "reference", target: "part-model", id: "source" } } } as const;
    const copy = AutoMovieGeometryModel.assemblePart({ ...use, resolveCompiled: () => made.value });
    const fresh = AutoMovieGeometryModel.assemblePart({ ...use, resolve: () => ({ part: structuredClone(leaf) }) });
    assert.ok(copy.success && fresh.success);
    for (const result of [made.value, copy.value, fresh.value]) {
      assert.deepEqual(result.substances.deck, substance);
      assert.deepEqual(result.model.substances?.deck, substance);
      assert.deepEqual(Object.values(result.model.surfaces), ["deck"]);
      assert.equal(Object.values(result.solids).flat()[0]!.material, "deck");
      const look = result.scene.materials[0]!;
      assert.deepEqual([look.metallic, look.roughness], [metallic, 0.25]);
    }
    assert.deepEqual(copy.value.scene.materials, fresh.value.scene.materials);
  }
});

test("leaf finish keeps distinct coated faces when sibling material names coincide", () => {
  const side = (metallic: number): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: { type: "cylinder", radius: 0.1, height: 1 },
      weight: { type: "measured", kg: 1 }, substance: deck, metallic,
    },
    ports: {
      end: { frame: { xyz: [0, 0.5, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    },
    layers: [{ type: "coat", order: 1, faces: ["side"], material: "paint", color: "#abcdef" }],
  });
  const result = AutoMovieGeometryModel.assemblePart({
    id: "pair", root: { part: {
      type: "assembly", base: "left",
      uses: { left: { part: side(0) }, right: { part: side(1) } },
      joins: { join: { type: "fixed", from: { use: "left", name: "end" }, to: { use: "right", name: "end" } } },
    } },
  });
  assert.ok(result.success);
  assert.deepEqual(result.value.scene.materials.filter((row) => row.baseColor.hex === "#abcdef")
    .map((row) => row.metallic).sort(), [0, 1]);
});

test("leaf finish publishes usable physical properties and rejects a reserved substance id", () => {
  const result = platform({ substance: { ...deck, density: { value: -1, source: "sample" } } });
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [["root", "element", "substance", "density", "value"]]);
  assert.equal(result.value.model.substances?.deck?.density, undefined);
  assert.equal(result.value.model.substances?.deck?.acoustic, "wood");
  assert.deepEqual(result.value.model.substances, result.value.substances);
  const reserved = platform({ substance: { ...deck, id: "wood" } });
  assert.ok(!reserved.success && reserved.value);
  assert.deepEqual(reserved.errors.map(({ segments }) => segments), [["root", "element", "substance"]]);
  assert.equal(reserved.value.model.substances, undefined);
});
