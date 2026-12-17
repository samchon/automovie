import type { AutoMovieHumanHairColor } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IHumanHairMaterials } from "./IHumanHairMaterials";
import { prepareHumanHairMaterials } from "./prepareHumanHairMaterials";

test("one straight-alpha atlas serves the eight single colours and gray mixes its own strokes", (): void => {
  const owner: IHumanHairMaterials = prepareHumanHairMaterials();
  assert.equal(owner.materialCount, 0);
  assert.equal(owner.coverageBuilds, 0);
  assert.equal(owner.get("brown", false).map, null);
  assert.equal(owner.coverageBuilds, 0);
  const first: THREE.MeshPhysicalMaterial = owner.get("black", true);
  const atlas: THREE.Texture | null = first.map;
  assert.ok(atlas instanceof THREE.DataTexture);
  const version: number = atlas.version;
  assert.equal(atlas.colorSpace, THREE.SRGBColorSpace);
  assert.equal(atlas.flipY, false);
  assert.equal(atlas.minFilter, THREE.LinearFilter);
  assert.equal(atlas.magFilter, THREE.LinearFilter);
  assert.equal(atlas.generateMipmaps, false);
  assert.equal(atlas.premultiplyAlpha, false);
  let retired: number = 0;
  let released: number = 0;
  atlas.addEventListener("dispose", (): void => { ++released; });
  const observed: Set<number> = new Set();
  const colors: AutoMovieHumanHairColor[] = [
    "black", "darkBrown", "brown", "lightBrown", "blond", "auburn", "red", "white",
  ];
  try {
    for (const color of colors) {
      const card: THREE.MeshPhysicalMaterial = owner.get(color, true);
      const ribbon: THREE.MeshPhysicalMaterial = owner.get(color, false);
      card.addEventListener("dispose", (): void => { ++retired; });
      ribbon.addEventListener("dispose", (): void => { ++retired; });
      assert.equal(card.map, atlas);
      assert.equal(card.transparent, false);
      assert.equal(card.alphaTest, 0.5);
      assert.equal(card.depthWrite, true);
      assert.equal(card.side, THREE.DoubleSide);
      assert.equal(ribbon.alphaTest, 0);
      assert.equal(ribbon.map, null);
      assert.equal(card.anisotropyRotation, Math.PI / 2);
      assert.ok(card.anisotropy > 0);
      assert.equal(card.anisotropy, ribbon.anisotropy);
      assert.ok(card.color.equals(ribbon.color));
      observed.add(card.color.getHex(THREE.SRGBColorSpace));
    }
    assert.equal(observed.size, colors.length);
    // D65 photometric luminance from the independent L* means. Half a
    // display byte through the steepest sRGB slope in these swatches
    // (below 0.75 encoded) gives < 0.0032 absolute linear error.
    for (const [color, l] of [
      ["black", 17], ["darkBrown", 30.14], ["brown", 33.92], ["lightBrown", 38.48],
      ["blond", 47.79], ["red", 39.58], ["white", 74.62],
    ] as const) {
      const { r, g, b }: THREE.Color = owner.get(color, true).color;
      const y: number = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const f: number = (l + 16) / 116;
      assert.ok(Math.abs(y - f * f * f) < 0.0032);
    }
    assert.equal(first, owner.get("black", true));
    assert.equal(owner.coverageBuilds, 1);
    assert.equal(owner.materialCount, 2 * colors.length);
    assert.equal(owner.textureBytes, atlas.image.width * atlas.image.height * 4);
    assert.equal(atlas.version, version);

    const gray: THREE.MeshPhysicalMaterial = owner.get("gray", true);
    const strands: THREE.MeshPhysicalMaterial = owner.get("gray", false);
    const mixed: THREE.Texture | null = gray.map;
    assert.ok(mixed instanceof THREE.DataTexture && mixed !== atlas);
    for (const material of [gray, strands]) {
      assert.equal(material.map, mixed);
      assert.equal(material.color.getHex(), 0xffffff);
      material.addEventListener("dispose", (): void => { ++retired; });
    }
    mixed.addEventListener("dispose", (): void => { ++released; });
    // Opaque ribbons ignore the atlas's coverage. Their strokes cut themselves.
    assert.equal(strands.alphaTest, 0);
    assert.equal(strands.transparent, false);
    assert.equal(gray.alphaTest, 0.5);
    // The two stroke colours average in linear light to the swatch that brow
    // paint keeps, within half a display byte of it.
    const pixels: ArrayLike<number> = mixed.image.data!;
    const swatch: number[] = [0x93, 0x8d, 0x84];
    for (let k: number = 0; k < 3; ++k) {
      const pair: number[] = [...new Set(Array.from(
        { length: pixels.length / 4 }, (_: unknown, i: number): number => pixels[4 * i + k]!,
      ))];
      assert.equal(pair.length, 2);
      const mean: THREE.Color = new THREE.Color(0, 0, 0);
      for (const value of pair)
        mean.r += new THREE.Color().setRGB(value / 255, 0, 0, THREE.SRGBColorSpace).r / 2;
      assert.ok(Math.abs(255 * mean.convertLinearToSRGB().r - swatch[k]!) <= 0.5 + 1e-3);
    }
    // One lash cannot hold a mixture. It keeps the swatch, and any other colour
    // borrows its ribbon.
    const shaft: THREE.MeshPhysicalMaterial = owner.shaft("gray");
    assert.equal(shaft.map, null);
    assert.equal(shaft.color.getHex(THREE.SRGBColorSpace), 0x938d84);
    assert.equal(owner.shaft("gray"), shaft);
    assert.equal(owner.shaft("red"), owner.get("red", false));
    shaft.addEventListener("dispose", (): void => { ++retired; });
    // A single colour after gray still shares the white atlas.
    owner.get("gray", false);
    assert.equal(owner.get("blond", true).map, atlas);
    assert.equal(owner.coverageBuilds, 2);
    assert.equal(owner.textureBytes, 2 * atlas.image.width * atlas.image.height * 4);
  } finally {
    owner.dispose();
    owner.dispose();
  }
  assert.equal(retired, 19);
  assert.equal(released, 2);
  assert.equal(owner.materialCount, 0);
  assert.equal(owner.textureBytes, 0);
  assert.throws((): THREE.Material => owner.get("black", true), /disposed/u);
});

test("a throwing surface listener cannot strand the remaining hair resources", (): void => {
  const owner: IHumanHairMaterials = prepareHumanHairMaterials();
  const events: string[] = [];
  owner.get("brown", true).addEventListener("dispose", (): never => {
    throw new Error("host cleanup");
  });
  owner.get("red", false).addEventListener("dispose", (): void => { events.push("ribbon"); });
  owner.get("gray", true).map!.addEventListener("dispose", (): void => { events.push("atlas"); });
  assert.throws((): void => owner.dispose(), AggregateError);
  owner.dispose();
  assert.deepEqual(events, ["ribbon", "atlas"]);
});
