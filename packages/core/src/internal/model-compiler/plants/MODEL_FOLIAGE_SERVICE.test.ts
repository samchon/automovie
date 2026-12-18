import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieMesh,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelShapeFoliage,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { compileModelDeclaration } from "../compileModelDeclaration";
import { publishCompiledModel } from "../publishCompiledModel";
import { shadeModelBlades } from "./shadeModelBlades";

const BLADE: IAutoMovieModelShapeFoliage["blade"] = {
  length: 0.1,
  widths: [
    { at: 0, width: 0.01 },
    { at: 1, width: 0 },
  ],
  bend: 30,
  rows: 4,
};

const TUFT: IAutoMovieModelShapeFoliage = {
  type: "foliage",
  seed: 7,
  blade: BLADE,
  place: {
    type: "rosette",
    at: { part: null },
    count: 40,
    divergence: 137.50776405003785,
    radius: { inner: 0, outer: 0.05 },
    pitch: { inner: 5, outer: 60 },
    size: { inner: 0.7, outer: 1.2 },
  },
};

function compile(
  parts: readonly IAutoMovieModelElement[],
  more: Partial<IAutoMovieModelDeclaration> = {},
): ReturnType<typeof compileModelDeclaration> {
  return compileModelDeclaration(
    {
      name: "plant",
      dimensions: { family: "plant", values: {}, choices: {}, bands: {}, figures: {}, units: {} },
      parts,
      connections: [],
      physics: null,
      ...more,
    },
    new Map(),
  );
}

function model(
  parts: readonly IAutoMovieModelElement[],
  more: Partial<IAutoMovieModelDeclaration> = {},
): IAutoMovieCompiledModel {
  const result = compile(parts, more);
  if (!result.success) throw new Error(result.errors[0]!.reason);
  return result.value.model;
}

function leaves(whole: IAutoMovieCompiledModel, id: string = "leaves"): IAutoMovieMesh {
  const { geometry } = whole.parts.find((part) => part.id === id)!;
  if (geometry.type !== "mesh") throw new Error("no mesh");
  return geometry.mesh;
}

/** Corners of a blade with a pointed tip and four rows. */
const CORNERS: number = 13;

const tips = ({ positions }: IAutoMovieMesh): IAutoMovieVector3[] =>
  Array.from({ length: positions.length / 3 / CORNERS }, (_, i) => {
    const at: number = 3 * (CORNERS * i + CORNERS - 1);
    return { x: positions[at]!, y: positions[at + 1]!, z: positions[at + 2]! };
  });

describe("MODEL_FOLIAGE_SERVICE", () => {
  it("draws a thin surface without mass or collider, leaning lower outside", () => {
    const tuft = model([{ id: "leaves", color: "#7d9a86", shape: TUFT }]);
    const mesh = leaves(tuft);
    const found = tips(mesh);
    assert.equal(found.length, 40);
    assert.equal(tuft.cells.size, 0);
    assert.equal(tuft.materials[0]!.doubleSided, true);
    assert.equal(mesh.colors, undefined);
    // Outer blades reach farther from the axis, off their own base too.
    const off = ({ x, z }: IAutoMovieVector3): number => Math.hypot(x, z);
    const mean = (some: readonly IAutoMovieVector3[]): number =>
      some.reduce((sum, tip) => sum + off(tip), 0) / some.length;
    assert.ok(mean(found.slice(20)) > 2 * mean(found.slice(0, 20)));
    // Nothing droops under the ground here.
    assert.ok(found.every(({ y }) => y > 0));
  });

  it("turns the upper face of a blade to the axis it leans off", () => {
    const flat = leaves(
      model([
        {
          id: "leaves",
          shape: {
            ...TUFT,
            blade: { ...BLADE, bend: 0 },
            place: { ...TUFT.place, count: 1, pitch: { inner: 90, outer: 90 } } as never,
          },
        },
      ]),
    );
    const [tip] = tips(flat);
    assert.ok(nclose(tip!.z, 0.07, 1e-12) && nclose(tip!.y, 0, 1e-12));
    for (let i: number = 1; i < flat.normals!.length; i += 3) assert.ok(nclose(flat.normals![i]!, 1, 1e-12));
  });

  it("varies each blade by its own draws, so one more blade moves none by its draw", () => {
    const shape = (count: number): IAutoMovieModelShapeFoliage => ({
      ...TUFT,
      vary: { size: 0.3, bend: 20, pitch: 10, turn: 15, tone: 0.4 },
      place: {
        ...TUFT.place,
        count,
        radius: { inner: 0.02, outer: 0.02 },
        pitch: { inner: 20, outer: 20 },
        size: { inner: 1, outer: 1 },
      } as never,
    });
    const few = leaves(model([{ id: "leaves", shape: shape(10) }]));
    const many = leaves(model([{ id: "leaves", shape: shape(11) }]));
    assert.deepEqual(many.positions.slice(0, few.positions.length), few.positions);
    assert.deepEqual(many.colors!.slice(0, few.colors!.length), few.colors);
    assert.ok(few.colors!.every((value) => value >= 0.6 && value <= 1));
    const other = leaves(model([{ id: "others", shape: shape(10) }]), "others");
    assert.notDeepEqual(other.positions, few.positions);
  });

  it("stands leaves on the twigs of a growth alone", () => {
    const tree = model([
      {
        id: "wood",
        shape: {
          type: "growth",
          seed: 3,
          height: 4,
          radius: 0.05,
          habit: "leader",
          levels: [
            { length: 10, radius: 1, taper: 1, gnarl: 2, twist: 0, sections: 6, sides: 6, bears: { count: 12, start: 0.3, angle: 80 } },
            { length: 4, radius: 0.4, taper: 1, gnarl: 2, twist: 0, sections: 3, sides: 4 },
          ],
        },
      },
      {
        id: "leaves",
        shape: { ...TUFT, place: { type: "twigs", part: "wood", count: 9, start: 0.2, pitch: 40 }, shade: { cell: 0.5 } },
      },
    ], { connections: [{ parent: { part: null, offset: { y: 1 } }, child: { part: "wood" } }] });
    const mesh = leaves(tree);
    const found = tips(mesh);
    assert.equal(found.length, 12 * 9);
    assert.equal(tree.parts.find(({ id }) => id === "leaves")!.transform!.translation.y, 1);
    // No leaf stands under the lowest limb by more than its own length.
    assert.ok(found.every(({ y }) => y > 0.3 * 4 - 0.5));
    assert.ok(mesh.colors!.every((value) => value > 0 && value <= 1));
    assert.ok(Math.min(...mesh.colors!) < 1);
  });

  it("measures scaled blades in the growth's unit, so they grow with it", () => {
    const tree = (height: number, scaled: boolean): IAutoMovieCompiledModel =>
      model([
        {
          id: "wood",
          shape: {
            type: "growth",
            seed: 3,
            height,
            radius: 0.05,
            habit: "leader",
            levels: [
              { length: 10, radius: 1, taper: 1, gnarl: 2, twist: 0, sections: 6, sides: 6, bears: { count: 12, start: 0.3, angle: 80 } },
              { length: 4, radius: 0.4, taper: 1, gnarl: 2, twist: 0, sections: 3, sides: 4 },
            ],
          },
        },
        {
          id: "leaves",
          shape: {
            ...TUFT,
            place: { type: "twigs", part: "wood", count: 9, start: 0.2, pitch: 40, scaled },
            stem: STEM,
          },
        },
      ]);
    // Twice the height stretches the limbs and so the scaled blades twice over.
    const [small, large] = [4, 8].map((height) => tree(height, true));
    const [a, b] = [small!, large!].map((whole) => leaves(whole).positions);
    a!.forEach((value, i) => assert.ok(nclose(b![i]!, 2 * value, 1e-12)));
    assert.ok(nclose(large!.stems["leaves"]!.leaves, 4 * small!.stems["leaves"]!.leaves, 1e-12));
    // The growth's unit is its levels': a 10-unit trunk stood 4 m high is 0.4 m
    // per unit at most, and the blade's 0.1 units are that much smaller than 0.1 m.
    const metres = tree(4, false);
    assert.ok(small!.stems["leaves"]!.leaves < metres.stems["leaves"]!.leaves);
    assert.ok(nclose(metres.stems["leaves"]!.leaves, (0.1 * 0.01) / 2, 1e-15));
  });

  it("covers a part's outside by the stated index and leaves its cuts bare", () => {
    const whole = { type: "ellipsoid", radii: { x: 0.5, y: 0.4, z: 0.5 }, latitudes: 6, longitudes: 6 } as const;
    const shape: IAutoMovieModelShapeFoliage = {
      ...TUFT,
      blade: { ...BLADE, length: 0.04 },
      place: { type: "cover", part: "third", index: 0.2, pitch: 50 },
    };
    const covered = model([
      { id: "third", shape: { ...whole, arc: { from: 30, to: 150 } } },
      { id: "leaves", shape },
    ]);
    const { positions } = leaves(covered);
    const { hull } = covered.cells.get("third")!;
    const borne = hull.faces.filter(({ offset }) => offset > 1e-8);
    assert.equal(hull.faces.length - borne.length, 2, "the sector has two cuts");
    const count: number = positions.length / 3 / CORNERS;
    for (let i: number = 0; i < count; ++i) {
      const at: number = 3 * (CORNERS * i + 1);
      const point = { x: positions[at]!, y: positions[at + 1]!, z: positions[at + 2]! };
      const gap: number = Math.min(
        ...borne.map(({ normal, offset }) =>
          Math.abs(point.x * normal.x + point.y * normal.y + point.z * normal.z - offset)),
      );
      assert.ok(gap < 1e-9);
    }
    let area: number = 0;
    for (const { loop } of borne)
      for (let k: number = 2; k < loop.length; ++k) {
        const [a, b, c] = [loop[0]!, loop[k - 1]!, loop[k]!];
        const [u, v] = [b, c].map((p) => ({ x: p!.x - a!.x, y: p!.y - a!.y, z: p!.z - a!.z }));
        area += Math.hypot(u!.y * v!.z - u!.z * v!.y, u!.z * v!.x - u!.x * v!.z, u!.x * v!.y - u!.y * v!.x) / 2;
      }
    const blades: number = count * 0.5 * 0.01 * 0.04;
    // As near as a whole number of blades comes.
    assert.ok(Math.abs(blades - 0.2 * area) <= (0.5 * 0.01 * 0.04) / 2 + 1e-12, `${blades / area}`);
  });

  it("follows the copy of the part it covers", () => {
    const thirds = model(
      [
        { id: "third", shape: { type: "ellipsoid", radii: { x: 0.5, y: 0.4, z: 0.5 }, latitudes: 6, longitudes: 6, arc: { from: 30, to: 150 } } },
        { id: "leaves", shape: { ...TUFT, place: { type: "cover", part: "third", index: 0.1, pitch: 50 } } },
      ],
      { repeats: [{ parts: ["third", "leaves"], course: { type: "circle" }, count: 3 }] },
    );
    const [a, b] = [0, 1].map((k) => leaves(thirds, `leaves-${k}`).positions);
    assert.notDeepEqual(a, b, "copies draw their own variation");
    for (const k of [0, 1, 2]) {
      const [of, over] = [`leaves-${k}`, `third-${k}`].map(
        (id) => thirds.parts.find((part) => part.id === id)!.transform!,
      );
      for (const axis of ["x", "y", "z", "w"] as const)
        assert.ok(nclose(of!.rotation[axis], over!.rotation[axis], 1e-12));
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(nclose(of!.translation[axis], over!.translation[axis], 1e-12));
    }
  });

  it("refuses blades on a part that bears none and too many of them", () => {
    const refuse = (shape: Partial<IAutoMovieModelShapeFoliage>, pattern: RegExp): void => {
      const result = compile([
        { id: "ball", shape: { type: "sphere", radius: 1 } },
        { id: "leaves", shape: { ...TUFT, ...shape } },
      ]);
      assert.ok(!result.success);
      assert.match(result.errors.map(({ reason }) => reason).join("\n"), pattern);
    };
    refuse({ place: { type: "twigs", part: "ball", count: 1, start: 0, pitch: 0 } }, /no growth/);
    refuse({ place: { type: "cover", part: "ball", index: 1, pitch: 0 } }, /no single convex cell/);
    refuse({ place: { ...TUFT.place, count: 5000 } as never }, /triangles/);
    refuse({ vary: { size: 1 } }, /varies/);
    refuse({ shade: { cell: 0 } }, /columns/);
    refuse({ stem: { ...STEM, damping: 1 } }, /damping is 1/);
    refuse({ stem: { ...STEM, tip: 0 } }, /tip is 0/);
  });

  it("publishes the stem a blade turns on, carrying the area of one blade", () => {
    const leafy = model([{ id: "leaves", shape: { ...TUFT, stem: STEM } }]);
    // A blade narrowing from 1 cm to a point over 10 cm.
    assert.deepEqual(Object.keys(leafy.stems), ["leaves"]);
    const { leaves: area, ...rest } = leafy.stems["leaves"]!;
    assert.ok(nclose(area, (0.1 * 0.01) / 2, 1e-15));
    assert.deepEqual(rest, { ...STEM, tip: STEM.radius });
    assert.deepEqual(model([{ id: "leaves", shape: TUFT }]).stems, {});
  });

  it("cuts a textured card out of its image and carries the image", () => {
    const image = { id: "leaf-cluster", mimeType: "image/png", data: "iVBORw0KGgo=" } as const;
    const cards = model(
      [{ id: "leaves", color: "#ffffff", texture: { image: image.id }, shape: TUFT }],
      { images: [image] },
    );
    const material = cards.materials.find(
      ({ id }) => id === cards.parts.find((part) => part.id === "leaves")!.material,
    )!;
    assert.equal(material.baseColorTexture, image.id);
    assert.equal(material.alphaMode, "mask");
    assert.equal(material.alphaCutoff, 0.5);
    assert.equal(material.doubleSided, true);
    assert.deepEqual(cards.images, [image]);
    assert.deepEqual(publishCompiledModel(cards).images, [image]);
    assert.equal("images" in publishCompiledModel(model([{ id: "leaves", shape: TUFT }])), false);
    // A nested model's image rides up with it.
    const tree = model([{ id: "crown", shape: { type: "assembly", model: { name: "crown", dimensions: { family: "crown", values: {}, choices: {}, bands: {}, figures: {}, units: {} }, parts: [{ id: "leaves", texture: { image: image.id }, shape: TUFT }], images: [image], connections: [], physics: null } } }]);
    assert.deepEqual(tree.images, [image]);
    const refuse = (
      part: Partial<IAutoMovieModelElement>,
      images: readonly (typeof image | { id: string; mimeType: "image/png"; data: string })[],
      pattern: RegExp,
    ): void => {
      const result = compile([{ id: "leaves", shape: TUFT, texture: { image: image.id }, ...part }], { images });
      assert.ok(!result.success);
      assert.match(result.errors.map(({ reason }) => reason).join("\n"), pattern);
    };
    refuse({}, [], /none of the declaration's images/);
    refuse({ opacity: 0.5 }, [image], /takes no opacity/);
    refuse({ texture: { image: image.id, cutoff: 2 } }, [image], /cutoff of 2/);
    refuse({}, [image, { ...image, data: "AAAA" }], /two different images/);
  });

  it("draws crossed square cards in the growth's unit with a masked image", () => {
    // ez-tree `dcf309bd86` oak_medium's leaves: square cards of side 2.5 in the
    // preset's unit, 18 to a twig from 0.16 at 42 degrees, double billboards.
    const image = { id: "fixture-card", mimeType: "image/png", data: "iVBORw0KGgo=" } as const;
    const side: number = 2.5;
    const tree = model(
      [
        {
          id: "wood",
          shape: {
            type: "growth",
            seed: 3,
            height: 4,
            radius: 0.05,
            habit: "leader",
            levels: [
              { length: 10, radius: 1, taper: 1, gnarl: 2, twist: 0, sections: 6, sides: 6, bears: { count: 12, start: 0.3, angle: 80 } },
              { length: 4, radius: 0.4, taper: 1, gnarl: 2, twist: 0, sections: 3, sides: 4 },
            ],
          },
        },
        {
          id: "leaves",
          color: "#ffffff",
          texture: { image: image.id },
          shape: {
            type: "foliage",
            seed: 7,
            blade: { length: side, widths: [{ at: 0, width: side }, { at: 1, width: side }], bend: 0, rows: 1, crossed: true },
            place: { type: "twigs", part: "wood", count: 18, start: 0.16, pitch: 42, scaled: true },
            vary: { size: 0.7 },
          },
        },
      ],
      { images: [image] },
    );
    const { positions, uvs, indices } = leaves(tree);
    // Twelve twigs. Each card is two quads, each split along its midrib into
    // four triangles over six corners.
    const cards: number = 12 * 18;
    assert.equal(indices!.length / 3, 8 * cards);
    assert.equal(positions.length / 3, 12 * cards);
    assert.ok(uvs!.every((value) => value === 0 || value === 0.5 || value === 1));
    const at = (i: number): IAutoMovieVector3 => ({ x: positions[3 * i]!, y: positions[3 * i + 1]!, z: positions[3 * i + 2]! });
    const less = (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
    const dot = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => a.x * b.x + a.y * b.y + a.z * b.z;
    const sides: number[] = [];
    for (let card: number = 0; card < cards; ++card) {
      // Corners run left, midrib, right at the base, then at the tip.
      const first: number = 12 * card;
      const along = less(at(first + 4), at(first + 1));
      const across = less(at(first + 2), at(first));
      const turned = less(at(first + 8), at(first + 6));
      const size: number = Math.hypot(along.x, along.y, along.z);
      sides.push(size);
      assert.ok(nclose(Math.hypot(across.x, across.y, across.z), size, 1e-12), "square");
      assert.ok(Math.abs(dot(along, across)) < 1e-12 * size * size);
      assert.ok(Math.abs(dot(across, turned)) < 1e-12 * size * size, "crossed square to it");
      assert.ok(Math.abs(dot(along, turned)) < 1e-12 * size * size);
      assert.ok(nclose(Math.hypot(turned.x, turned.y, turned.z), size, 1e-12));
    }
    // Every card is the stated side in the growth's unit, varied by at most 0.7.
    const unit: number = Math.max(...sides) / 1.7;
    assert.ok(sides.every((size) => size >= 0.3 * unit - 1e-12 && size <= 1.7 * unit + 1e-12));
    assert.ok(unit / side < 0.4, "a 10-unit trunk stood 4 m high is under 0.4 m a unit");
    const material = tree.materials.find(({ id }) => id === tree.parts.find((part) => part.id === "leaves")!.material)!;
    assert.equal(material.baseColorTexture, image.id);
    assert.equal(material.alphaMode, "mask");
    assert.equal(material.doubleSided, true);
    assert.deepEqual(publishCompiledModel(tree).images, [image]);
  });

  it("carries the stems to the model a scene reads, by the same part ids", () => {
    const leafy = model([{ id: "leaves", shape: { ...TUFT, stem: STEM } }]);
    assert.deepEqual(publishCompiledModel(leafy).stems, leafy.stems);
    assert.equal(
      "stems" in publishCompiledModel(model([{ id: "leaves", shape: TUFT }])),
      false,
    );
  });
});

const STEM: IAutoMovieModelShapeFoliage.IStem = {
  length: 0.04,
  radius: 0.001,
  stiffness: 1e9,
  density: 1000,
  damping: 0.03,
};

const blade = (x: number, y: number) => ({ middle: { x, y, z: 0.5 }, area: 2 });

describe("shadeModelBlades", () => {
  it("lets less light through the more area lies over a blade in its column", () => {
    const [low, top, middle, beside] = shadeModelBlades(
      [blade(0.5, 0), blade(0.5, 2), blade(0.5, 1), blade(1.5, 0)],
      1,
    );
    assert.equal(top, 1);
    assert.equal(beside, 1);
    assert.ok(nclose(low!, middle! * middle!, 1e-12));
    // Leaves facing every way alike turn half their area to any one side, the
    // mean of |cosine| over a sphere; CTSM's nearest leaves come within 1 %.
    assert.ok(Math.abs(-Math.log(middle!) / 2 - 0.5) < 0.005);
    // CTSM's own arithmetic for a `chil` of 0.01, carried out by hand.
    assert.ok(nclose(-Math.log(middle!) / 2, 0.493637 + 0.877 * 0.012726, 1e-12));
  });

  it("gives blades of one height the same light in any order", () => {
    const blades = [blade(0.2, 1), blade(0.5, 3), blade(0.8, 1), blade(0.4, 0), blade(0.6, 1)];
    const light = shadeModelBlades(blades, 1);
    assert.equal(light[0], light[2]);
    assert.equal(light[0], light[4]);
    assert.equal(light[1], 1);
    assert.ok(nclose(light[3]!, light[0]! ** 4, 1e-12), "four blades over it, not one");
    const order: readonly number[] = [4, 2, 3, 0, 1];
    const again = shadeModelBlades(order.map((i) => blades[i]!), 1);
    order.forEach((i, at) => assert.equal(again[at], light[i]));
    assert.deepEqual(shadeModelBlades([blade(0.5, 1), blade(0.5, 1)], 1), [1, 1]);
  });
});
