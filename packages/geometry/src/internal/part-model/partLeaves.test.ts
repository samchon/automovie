import { nclose } from "@automovie/config";
import type {
  IAutoMoviePartImport,
  IAutoMoviePartLeaf,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";

type Element = IAutoMoviePartLeaf["element"];

const leaf = (element: Element): IAutoMoviePartLeaf => ({
  type: "leaf",
  element,
  ports: { at: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
});

const dense = { type: "density", kgPerM3: 1000 } as const;
const assemble = (element: Element, bindings: Readonly<Record<string, number>> = {}) =>
  AutoMovieGeometryModel.assemblePart({ id: "thing", root: { part: leaf(element) }, bindings });

const { PI } = Math;
const end = (y: number) => ({ part: null, offset: { y } }) as const;
const square = (half: number, z: number): IAutoMovieVector3[] =>
  [[-half, -half], [half, -half], [half, half], [-half, half]].map(([x, y]) => ({ x: x!, y: y!, z }));

test("a leaf takes each solid shape with its exact mass and balance", (): void => {
  const cases: readonly (readonly [IAutoMoviePartLeaf.Shape, number, number])[] = [
    [{ type: "capsule", radius: 0.1, height: 0.4 }, PI * 0.004 + 4 / 3 * PI * 0.001, 0],
    [{ type: "cylinder", radius: 0.1, height: 0.4 }, PI * 0.004, 0],
    [{ type: "convex", points: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }] }, 1 / 6, 0.25],
    // A board of 2 by 1 metres of which a wall of 0.1 metres is left.
    [{ type: "extrusion", outer: [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 1 }, { x: 0, y: 1 }], wall: { thickness: 0.1 }, depth: 0.5 },
      (2 - 1.8 * 0.8) / 2, 0.5],
    // A cut pyramid, by h (A + sqrt(A B) + B) / 3.
    [{ type: "loft", outer: [square(0.5, 0), square(0.25, 1)] }, (1 + 0.5 + 0.25) / 3, 0],
    [{ type: "ellipsoid", radii: { x: 0.2, y: 0.1, z: 0.3 } }, 4 / 3 * PI * 0.006, 0],
    [{ type: "dome", radii: { x: 0.2, y: 0.2, z: 0.2 }, wall: 0.05, latitude: { from: 0, to: 90 } },
      2 / 3 * PI * (0.2 ** 3 - 0.15 ** 3), 3 / 8 * (0.2 ** 4 - 0.15 ** 4) / (0.2 ** 3 - 0.15 ** 3)],
    [{ type: "torus", radius: 0.5, tube: 0.05 }, 2 * PI * PI * 0.5 * 0.0025, 0],
    [{ type: "bar", length: 1, width: 0.1, depth: 0.05 }, 0.005, 0.5],
    [{ type: "oval", across: 0.1, along: 0.06, from: end(0), to: end(0.4) }, PI * 0.006 * 0.4, 0.2],
    [{ type: "strut", radius: 0.1, from: end(0), to: end(0.4) }, PI * 0.004, 0.2],
    [{ type: "plate", width: 0.2, thickness: 0.05, from: end(0), to: end(0.4), lies: "above" }, 0.004, 0.2],
    [{ type: "path", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0.5, z: 0 }, { x: 0, y: 1, z: 0 }], radius: 0.1 }, PI * 0.01, 0.5],
  ];
  for (const [shape, volume, height] of cases) {
    const made = assemble({ shape, weight: dense, color: "#808080", roughness: 0.5 });
    assert.ok(made.success, `${shape.type}: ${JSON.stringify(made.success || made.errors)}`);
    assert.deepEqual(made.warnings ?? [], []);
    const { properties } = made.value.model;
    assert.ok(nclose(properties!.mass, 1000 * volume, 1e-12), `${shape.type} weighs ${properties!.mass}`);
    assert.ok(nclose(properties!.centerOfMass.y, height, 1e-12), `${shape.type} balances at ${properties!.centerOfMass.y}`);
    assert.equal(Object.keys(made.value.solids).length, made.value.model.parts.length);

    const drawn = assemble({ shape, weight: { type: "drawing" }, color: "#808080", roughness: 0.5 });
    assert.ok(drawn.success);
    assert.deepEqual([drawn.value.model.properties, drawn.value.solids], [null, {}]);
    assert.ok(drawn.value.model.parts.length > 0);
  }

  // A cone balances at a quarter of its height above its base, whose level follows from the shape.
  const cone = assemble({ shape: { type: "cone", radius: 0.3, height: 0.8 }, weight: dense });
  assert.ok(cone.success && nclose(cone.value.model.properties!.mass, 1000 * PI * 0.09 * 0.8 / 3, 1e-12));

  // No formula weighs a stone. It has the stated diameter, stands on its base and fills less than its box.
  const stone = assemble({ shape: { type: "stone", seed: "0123456789abcdef", diameter: 0.4, height: 0.2 }, weight: dense });
  assert.ok(stone.success);
  const [solid] = Object.values(stone.value.solids)[0]!;
  assert.ok(solid!.kind === "hull" && solid!.hull);
  const extent = (axis: "x" | "y"): readonly [number, number] => {
    const at: readonly number[] = solid!.hull!.vertices.map((point) => point[axis]);
    return [Math.min(...at), Math.max(...at)];
  };
  assert.ok(extent("x").every((x, i) => nclose(x, i ? 0.2 : -0.2, 1e-12)));
  assert.ok(extent("y").every((y, i) => nclose(y, i ? 0.2 : 0, 1e-12)));
  const { mass } = stone.value.model.properties!;
  assert.ok(mass > 0 && mass < 1000 * 0.4 * 0.4 * 0.2);
});

test("a leaf shape takes drawn sizes and tells a point on another part", (): void => {
  const drawn = assemble({
    shape: { type: "capsule", radius: { dimension: "grip" }, height: 0.4 }, weight: dense,
  }, { grip: 0.1 });
  assert.ok(drawn.success && nclose(drawn.value.model.properties!.mass, 1000 * PI * (0.004 + 4 / 3 * 0.001), 1e-12));
  const lost = assemble({ shape: { type: "convex", points: [{ part: "other" }] }, weight: dense });
  assert.ok(!lost.success);
  assert.deepEqual(lost.errors.map(({ producer, via }) => [producer, via]), [["model.form", [{ segments: ["root", "element", "shape"] }]]]);
});

test("a hollow leaf weighs and turns as its wall", (): void => {
  const moment = (made: ReturnType<typeof assemble>): number => Object.values(made.value!.moments)[0]!.inertia.x;
  const shape: IAutoMoviePartLeaf.Shape = { type: "sphere", radius: 0.12 };
  const look = { color: "#c06030", roughness: 0.8 } as const;

  // A thin ball turns with 2/3 m r^2, and a full one with 2/5 m r^2.
  const ball = { shape, weight: { type: "measured", kg: 0.6 }, ...look } as const;
  assert.ok(nclose(moment(assemble({ ...ball, hollow: true })), 2 / 3 * 0.6 * 0.0144, 1e-12));
  assert.ok(nclose(moment(assemble(ball)), 2 / 5 * 0.6 * 0.0144, 1e-12));

  const thick = assemble({ ...ball, weight: dense, hollow: 0.02 });
  const kg: number = 1000 * 4 / 3 * PI * (0.12 ** 3 - 0.1 ** 3);
  assert.ok(thick.success && nclose(thick.value.model.properties!.mass, kg, 1e-12));
  assert.ok(nclose(moment(thick), 2 / 5 * kg * (0.12 ** 5 - 0.1 ** 5) / (0.12 ** 3 - 0.1 ** 3), 1e-12));

  // A thin wall has no volume, and a wall that fills the ball or lies in many cells is not made.
  for (const [element, kept] of [
    [{ ...ball, weight: dense, hollow: true }, 0],
    [{ ...ball, hollow: 0.12 }, 0.6],
    [{ ...ball, shape: { type: "torus", radius: 0.5, tube: 0.05 }, hollow: 0.01 }, 0.6],
  ] as const satisfies readonly (readonly [Element, number])[]) {
    const made = assemble(element);
    assert.ok(!made.success && made.value !== null);
    assert.deepEqual(made.errors.map(({ producer, segments }) => [producer, segments]), [["model.mass", ["root", "element", "hollow"]]]);
    assert.ok(nclose(made.value.model.properties?.mass ?? 0, kept, 1e-12));
  }
  const shown = assemble({ ...ball, weight: { type: "drawing" }, hollow: true });
  assert.ok(shown.success);
  assert.deepEqual(shown.warnings!.map(({ segments }) => segments), [["root", "element", "hollow"]]);
});

test("parts without a share of the total weigh by their volume", (): void => {
  const bar = (length: number, weight: IAutoMoviePartLeaf.Weight, hollow?: Element["hollow"]): IAutoMoviePartLeaf =>
    leaf({ shape: { type: "cylinder", radius: 0.01, height: length }, weight, color: "#808080", roughness: 0.5, ...(hollow !== undefined && { hollow }) });
  const frame = (parts: Readonly<Record<string, IAutoMoviePartLeaf>>) => AutoMovieGeometryModel.assemblePart({
    id: "frame",
    root: { part: {
      type: "assembly",
      base: "long",
      uses: Object.fromEntries(Object.entries(parts).map(([use, part]) => [use, { part }])),
      joins: Object.fromEntries(Object.keys(parts).slice(1).map((use) =>
        [use, { type: "fixed", from: { use: "long", name: "at" }, to: { use, name: "at" } }])),
      totalKg: 20,
    } },
  });
  const open = { type: "allocated" } as const;
  const masses = (made: ReturnType<typeof frame>, uses: readonly string[]): readonly (number | undefined)[] =>
    uses.map((use) => made.value!.model.masses[`${use}:${use}`]);
  const near = (actual: readonly (number | undefined)[], expected: readonly number[]): void =>
    expected.forEach((kg, i) => assert.ok(nclose(actual[i]!, kg, 1e-12), `${actual[i]} against ${kg}`));

  // Bars of 1.5 and 0.5 metres beside a load of 4 kilograms leave 12 and 4 of the 20.
  const weld = frame({ long: bar(1.5, open), short: bar(0.5, open), load: bar(1, { type: "measured", kg: 4 }) });
  assert.ok(weld.success, JSON.stringify(weld.success || weld.errors));
  near(masses(weld, ["long", "short"]), [12, 4]);
  // Beside a share of 3 they are one share together.
  const mixed = frame({ long: bar(1.5, open), short: bar(0.5, open), load: bar(1, { type: "allocated", share: 3 }) });
  assert.ok(mixed.success);
  near(masses(mixed, ["long", "short", "load"]), [3.75, 1.25, 15]);

  // A wall counts by its own volume, and one too thin for a volume needs a share.
  const pipe = frame({ long: bar(1, open), short: bar(1, open, 0.002) });
  assert.ok(pipe.success);
  const wall: number = 0.0001 - 0.000064 * 0.996;
  near(masses(pipe, ["long", "short"]), [20 * 0.0001 / (0.0001 + wall), 20 * wall / (0.0001 + wall)]);
  const thin = frame({ long: bar(1, open), short: bar(1, open, true) });
  assert.ok(!thin.success && thin.value !== null);
  assert.deepEqual(thin.errors.map(({ segments }) => segments), [["root", "uses", "short", "element", "hollow"]]);
  near(masses(thin, ["long"]), [20]);
});

test("parts of one matter keep their own looks and tell the ones that nobody states", (): void => {
  const block = (look: Partial<Element>): IAutoMoviePartLeaf =>
    leaf({ shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 }, material: "wood", weight: dense, ...look });
  const joined = { from: { use: "red", name: "at" }, type: "fixed" } as const;
  const inner = AutoMovieGeometryModel.assemblePart({
    id: "blocks",
    root: { part: {
      type: "assembly",
      base: "red",
      uses: {
        red: { part: block({ color: "#ff0000", roughness: 0.3 }) },
        twin: { part: block({ color: "#ff0000", roughness: 0.3 }) },
        glass: { part: block({ color: "#0000ff", roughness: 0, opacity: 0.25 }) },
        bare: { part: block({}) },
      },
      joins: Object.fromEntries(["twin", "glass", "bare"].map((use) => [use, { ...joined, to: { use, name: "at" } }])),
    } },
  });
  assert.ok(inner.success);
  assert.deepEqual(inner.warnings!.map(({ segments }) => segments.slice(-3)), [["bare", "element", "color"], ["bare", "element", "roughness"]]);

  // The same holds of the model as a part of another one, which warns of nothing again.
  const outer = AutoMovieGeometryModel.assemblePart({
    id: "outer",
    root: { part: { type: "assembly", base: "set", uses: { set: { part: { type: "reference", target: "part-model", id: "blocks" } } }, joins: {} } },
    resolveCompiled: () => inner.value,
  });
  assert.ok(outer.success);
  assert.deepEqual(outer.warnings ?? [], []);
  for (const { model, solids, substances } of [inner.value, outer.value]) {
    const looks = Object.fromEntries(model.parts.map(({ name, material }) =>
      [name, model.materials.find(({ id }) => id === material)!]));
    assert.equal(model.materials.length, 3);
    assert.equal(looks["red"], looks["twin"]);
    assert.deepEqual([looks["red"]!.baseColor.r, looks["red"]!.baseColor.b, looks["red"]!.roughness], [1, 0, 0.3]);
    assert.deepEqual([looks["glass"]!.baseColor.b, looks["glass"]!.opacity, looks["glass"]!.alphaMode], [1, 0.25, "blend"]);
    assert.deepEqual([...new Set(Object.values(model.surfaces))], ["wood"]);
    assert.deepEqual([...new Set(Object.values(solids).flat().map(({ material }) => material))], ["wood"]);
    assert.deepEqual(Object.keys(substances), ["wood"]);
  }
});

test("imported models keep their images and one name for two materials", (): void => {
  const imported = (id: string, red: number): IAutoMoviePartImport => ({
    type: "import",
    source: { type: "supplied-model", id, source: { type: "asset", model: {
      name: id,
      origin: "imported",
      parts: [{
        id: "shell", name: "shell", attachedBone: null, transform: null, material: "paint",
        geometry: { type: "primitive", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
      }],
      images: [{ id: "skin", mimeType: "image/png", data: id }],
      materials: [{
        id: "paint", name: "paint", baseColor: { r: red, g: 0, b: 0, a: 1, hex: null }, metallic: 0, roughness: 1,
        emissive: null, opacity: 1, baseColorTexture: "skin",
      }],
      body: null,
      asset: null,
    } } },
    ports: { at: { link: "root", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
  });
  const made = AutoMovieGeometryModel.assemblePart({
    id: "pair",
    root: { part: {
      type: "assembly",
      base: "a",
      uses: { a: { part: imported("first", 0.25) }, b: { part: imported("second", 0.75) }, c: { part: imported("second", 0.75) } },
      joins: Object.fromEntries(["b", "c"].map((use) =>
        [use, { type: "fixed", from: { use: "a", name: "at" }, to: { use, name: "at" } }])),
    } },
  });
  assert.ok(made.success, JSON.stringify(made.success || made.errors));
  const { parts, materials, images } = made.value.model;
  const drawn = parts.map(({ material }) => {
    const { baseColor, baseColorTexture } = materials.find(({ id }) => id === material)!;
    return [baseColor.r, images.find(({ id }) => id === baseColorTexture)?.data];
  });
  assert.deepEqual(drawn, [[0.25, "first"], [0.75, "second"], [0.75, "second"]]);
  assert.deepEqual([materials.length, images.length, made.value.scene.images], [2, 2, images]);
});
