import type { AutoMovieHumanHairColor } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IHumanHairMaterials } from "./IHumanHairMaterials";
import { prepareHumanHairMaterials } from "./prepareHumanHairMaterials";

test("one white card and one normal image serve the eight single colours and gray paints its own strands", (): void => {
  const owner: IHumanHairMaterials = prepareHumanHairMaterials();
  assert.equal(owner.materialCount, 0);
  assert.equal(owner.shaft("brown").map, null);
  assert.equal(owner.shaft("brown").normalMap, null);
  assert.equal(owner.coverageBuilds, 0);
  const first: THREE.MeshPhysicalMaterial = owner.card("black");
  const { map: strands, normalMap: relief }: THREE.MeshPhysicalMaterial = first;
  assert.ok(strands instanceof THREE.DataTexture && relief instanceof THREE.DataTexture);
  assert.equal(strands.colorSpace, THREE.SRGBColorSpace);
  assert.equal(relief.colorSpace, THREE.NoColorSpace);
  for (const image of [strands, relief]) {
    assert.equal(image.flipY, false);
    // A distant card covers fewer pixels than texels.
    assert.equal(image.minFilter, THREE.LinearMipmapLinearFilter);
    assert.equal(image.magFilter, THREE.LinearFilter);
    assert.equal(image.premultiplyAlpha, false);
  }
  // The cutout carries its own levels, so thin strands do not fade with
  // distance. The relief has no cutoff to keep.
  assert.equal(strands.generateMipmaps, false);
  assert.ok(strands.mipmaps.length > 1);
  assert.equal(relief.generateMipmaps, true);
  const versions: number[] = [strands.version, relief.version];
  let retired: number = 0;
  let released: number = 0;
  strands.addEventListener("dispose", (): void => { ++released; });
  relief.addEventListener("dispose", (): void => { ++released; });
  const observed: Set<number> = new Set();
  const colors: AutoMovieHumanHairColor[] = [
    "black", "darkBrown", "brown", "lightBrown", "blond", "auburn", "red", "white",
  ];
  try {
    for (const color of colors) {
      const card: THREE.MeshPhysicalMaterial = owner.card(color);
      const shaft: THREE.MeshPhysicalMaterial = owner.shaft(color);
      card.addEventListener("dispose", (): void => { ++retired; });
      shaft.addEventListener("dispose", (): void => { ++retired; });
      assert.equal(card.map, strands);
      assert.equal(card.normalMap, relief);
      assert.equal(card.transparent, false);
      assert.ok(card.alphaTest > 0);
      assert.equal(card.depthWrite, true);
      assert.equal(card.side, THREE.DoubleSide);
      assert.equal(shaft.alphaTest, 0);
      assert.equal(shaft.map, null);
      assert.equal(card.roughness, shaft.roughness);
      assert.ok(card.color.equals(shaft.color));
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
      const { r, g, b }: THREE.Color = owner.card(color).color;
      const y: number = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const f: number = (l + 16) / 116;
      assert.ok(Math.abs(y - f * f * f) < 0.0032);
    }
    assert.equal(first, owner.card("black"));
    assert.equal(owner.coverageBuilds, 1);
    assert.equal(owner.materialCount, 2 * colors.length);
    const bytes: number = strands.image.width * strands.image.height * 4;
    assert.equal(owner.textureBytes, 2 * bytes);
    assert.deepEqual([strands.version, relief.version], versions);

    // A mixture's strands hold its colours, so nothing tints them.
    const gray: THREE.MeshPhysicalMaterial = owner.card("gray");
    assert.ok(gray.map instanceof THREE.DataTexture && gray.map !== strands);
    assert.equal(gray.normalMap, relief);
    assert.equal(gray.color.getHex(), 0xffffff);
    assert.equal(gray.alphaTest, first.alphaTest);
    gray.addEventListener("dispose", (): void => { ++retired; });
    gray.map.addEventListener("dispose", (): void => { ++released; });
    // Another person's gray paints another share over the same relief.
    assert.equal(owner.card("gray", 0), gray);
    const other: THREE.MeshPhysicalMaterial = owner.card("gray", 7);
    assert.ok(other.map !== null && other.map !== gray.map);
    assert.equal(other.normalMap, relief);
    assert.equal(owner.card("red", 7), owner.card("red"));
    // One lash cannot hold a mixture, so it takes a colour of its own.
    const shaft: THREE.MeshPhysicalMaterial = owner.shaft("gray");
    assert.equal(shaft.map, null);
    assert.notEqual(shaft.color.getHex(), 0xffffff);
    assert.equal(owner.shaft("gray"), shaft);
    shaft.addEventListener("dispose", (): void => { ++retired; });
    // A single colour after gray still shares the white card.
    assert.equal(owner.card("blond").map, strands);
    assert.equal(owner.coverageBuilds, 3);
    assert.equal(owner.textureBytes, 4 * bytes);
  } finally {
    owner.dispose();
    owner.dispose();
  }
  assert.equal(retired, 2 * colors.length + 2);
  assert.equal(released, 3);
  assert.equal(owner.materialCount, 0);
  assert.equal(owner.textureBytes, 0);
  assert.throws((): THREE.Material => owner.card("black"), /disposed/u);
  assert.throws((): THREE.Material => owner.shaft("black"), /disposed/u);
});

test("a throwing surface listener cannot strand the remaining hair resources", (): void => {
  const owner: IHumanHairMaterials = prepareHumanHairMaterials();
  const events: string[] = [];
  owner.card("brown").addEventListener("dispose", (): never => {
    throw new Error("host cleanup");
  });
  owner.shaft("red").addEventListener("dispose", (): void => { events.push("shaft"); });
  owner.card("gray").map!.addEventListener("dispose", (): void => { events.push("image"); });
  assert.throws((): void => owner.dispose(), AggregateError);
  owner.dispose();
  assert.deepEqual(events, ["shaft", "image"]);
});
