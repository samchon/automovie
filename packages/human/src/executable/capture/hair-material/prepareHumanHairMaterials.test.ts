import type { AutoMovieHumanHairColor } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { HUMAN_HAIR_BRIGHTEST } from "../../../internal/hair-material/HUMAN_HAIR_BRIGHTEST";
import { HUMAN_HAIR_SWATCHES } from "../../../internal/hair-material/HUMAN_HAIR_SWATCHES";
import type { IHumanHairMaterials } from "./IHumanHairMaterials";
import type { IHumanHairSurface } from "./IHumanHairSurface";
import { prepareHumanHairMaterials } from "./prepareHumanHairMaterials";

const COLORS: readonly AutoMovieHumanHairColor[] = [
  "black", "darkBrown", "brown", "lightBrown", "blond", "auburn", "red", "gray", "white",
];

test("a colour lends one opaque surface to strands and one to shafts", (): void => {
  const owner: IHumanHairMaterials = prepareHumanHairMaterials();
  assert.equal(owner.materialCount, 0);
  let retired: number = 0;
  const observed: Set<number> = new Set();
  for (const color of COLORS) {
    const strands: THREE.MeshPhysicalMaterial = owner.strands(color);
    const shaft: THREE.MeshPhysicalMaterial = owner.shaft(color);
    for (const surface of [strands, shaft]) {
      surface.addEventListener("dispose", (): void => { ++retired; });
      assert.equal(surface.map, null);
      assert.equal(surface.transparent, false);
      assert.equal(surface.alphaTest, 0);
      assert.equal(surface.depthWrite, true);
    }
    // Strands carry shades and a back of their own.
    assert.equal(strands.vertexColors, true);
    assert.equal(strands.side, THREE.FrontSide);
    assert.equal(shaft.vertexColors, false);
    assert.equal(shaft.side, THREE.DoubleSide);
    // The lobe of combed hair is sharper than that of a modelled shaft.
    assert.ok(strands.roughness < shaft.roughness);
    assert.equal(owner.strands(color), strands);
    assert.equal(owner.shaft(color), shaft);
    observed.add(shaft.color.getHex(THREE.SRGBColorSpace));
  }
  assert.equal(observed.size, COLORS.length);
  assert.equal(owner.materialCount, 2 * COLORS.length);
  // Each named swatch keeps its exact internal fibre colour and monotonic D65 luminance.
  const luminance = ({ r, g, b }: THREE.Color): number => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  for (const color of COLORS) {
    const expected: THREE.Color = new THREE.Color().setStyle(HUMAN_HAIR_SWATCHES[color], THREE.SRGBColorSpace);
    const actual: THREE.Color = owner.shaft(color).color;
    // Gray is a linear mixture of white and darkBrown; its hex swatch is rounded to 8-bit sRGB.
    const tolerance: number = color === "gray" ? 0.0032 : 1e-6;
    for (const channel of ["r", "g", "b"] as const)
      assert.ok(Math.abs(actual[channel] - expected[channel]) < tolerance, `${color}.${channel}`);
    // A mean strand shows the swatch, and the lightest one the material.
    if (color !== "gray") {
      const lightest: THREE.Color = owner.strands(color).color;
      for (const channel of ["r", "g", "b"] as const)
        assert.ok(Math.abs(lightest[channel] -
          Math.min(1, HUMAN_HAIR_BRIGHTEST * actual[channel])) < 1e-12);
    }
  }
  const scale: readonly AutoMovieHumanHairColor[] = ["black", "darkBrown", "brown", "lightBrown", "blond", "white"];
  for (let i: number = 1; i < scale.length; ++i)
    assert.ok(luminance(owner.shaft(scale[i - 1]!).color) < luminance(owner.shaft(scale[i]!).color));
  // The white strands of a mixture show the material, and the others darken it.
  assert.ok(owner.strands("gray").color.equals(owner.strands("white").color));
  owner.dispose();
  owner.dispose();
  assert.equal(retired, 2 * COLORS.length);
  assert.equal(owner.materialCount, 0);
  assert.throws((): THREE.Material => owner.strands("black"), /disposed/u);
  assert.throws((): THREE.Material => owner.shaft("black"), /disposed/u);
});

test("cards read their pictures over the strands' colour and release both", (): void => {
  const owner: IHumanHairMaterials = prepareHumanHairMaterials();
  const { material, dispose }: IHumanHairSurface = owner.cards("hair.cards", "brown", {
    size: 2, shade: new Uint8Array(16).fill(200), flow: new Uint8Array(16).fill(255),
  });
  assert.ok(material.color.equals(owner.strands("brown").color));
  // Strips lie over one another, so they are blended and hide nothing behind them.
  assert.equal(material.transparent, true);
  assert.equal(material.depthWrite, false);
  assert.equal(material.vertexColors, true);
  // Cards bring a back of their own as strands do.
  assert.equal(material.side, THREE.FrontSide);
  assert.equal(material.map!.colorSpace, THREE.SRGBColorSpace);
  assert.equal(material.anisotropyMap!.colorSpace, THREE.NoColorSpace);
  assert.ok(material.specularIntensityMap !== null);
  let released: number = 0;
  for (const resource of [material, material.map!, material.anisotropyMap!])
    resource.addEventListener("dispose", (): void => { ++released; });
  dispose();
  assert.equal(released, 3);
  // The inside of the hair hides what lies behind it, answers light as the strips do, and
  // its pictures go around the head.
  const core: IHumanHairSurface = owner.cards("hair.core", "brown", {
    size: 2, shade: new Uint8Array(16).fill(227), flow: new Uint8Array(16).fill(255),
  });
  assert.ok(core.material.color.equals(material.color));
  assert.equal(core.material.roughness, material.roughness);
  assert.equal(core.material.anisotropy, material.anisotropy);
  assert.equal(core.material.alphaTest, 0.47);
  assert.equal(core.material.transparent, false);
  assert.equal(core.material.depthWrite, true);
  assert.equal(core.material.map!.wrapS, THREE.RepeatWrapping);
  assert.equal(core.material.anisotropyMap!.wrapS, THREE.RepeatWrapping);
  core.dispose();
  owner.dispose();
});

test("a throwing surface listener cannot strand the remaining hair resources", (): void => {
  const owner: IHumanHairMaterials = prepareHumanHairMaterials();
  const events: string[] = [];
  owner.strands("brown").addEventListener("dispose", (): never => {
    throw new Error("host cleanup");
  });
  owner.shaft("red").addEventListener("dispose", (): void => { events.push("shaft"); });
  assert.throws((): void => owner.dispose(), AggregateError);
  owner.dispose();
  assert.deepEqual(events, ["shaft"]);
});


test("a throwing card listener leaves neither picture resident and does not release twice", () => {
  const owner = prepareHumanHairMaterials();
  const card = owner.cards("hair.core", "brown", {
    size: 2, shade: new Uint8Array(16).fill(227), flow: new Uint8Array(16).fill(255),
  });
  const events: string[] = [];
  for (const [name, resource] of [
    ["card", card.material], ["shade", card.material.map!], ["flow", card.material.anisotropyMap!],
  ] as const) resource.addEventListener("dispose", () => {
    events.push(name);
    if (name !== "flow") throw new Error(name);
  });
  assert.throws(() => card.dispose(), (error: unknown) => error instanceof AggregateError && error.errors.length === 2);
  card.dispose();
  owner.dispose();
  assert.deepEqual(events, ["card", "shade", "flow"]);
});
