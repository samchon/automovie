import { AutoMovieRenderInspectionPalette } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { paintHumanCaptureClay } from "./paintHumanCaptureClay";

test("clay leaves no colour of a person on any surface", (): void => {
  const skin: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xc68863, map: new THREE.Texture(), vertexColors: true, emissive: 0x220000, sheen: 1, transmission: 0.5,
  });
  const nail: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ color: 0xf0b0a0 });
  const figure: THREE.Group = new THREE.Group().add(
    new THREE.Mesh(new THREE.BufferGeometry(), skin),
    new THREE.Mesh(new THREE.BufferGeometry(), [nail]),
  );
  paintHumanCaptureClay(figure);
  for (const material of [skin, nail]) {
    assert.equal(material.color.getHex(), AutoMovieRenderInspectionPalette.clay);
    assert.equal(material.emissive.getHex(), 0);
    assert.equal(material.map, null);
    assert.equal(material.vertexColors, false);
  }
  assert.deepEqual([skin.sheen, skin.transmission], [0, 0]);
});

test("a surface that cannot become clay refuses the whole figure by name", (): void => {
  const lid: THREE.Mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial());
  lid.name = "lid";
  assert.throws(() => paintHumanCaptureClay(new THREE.Group().add(lid)), /surface lid/u);
});
