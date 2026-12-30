import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { prepareHumanHairMount } from "../../executable/capture/hair/prepareHumanHairMount";
import { test } from "vitest";

import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import type { IHumanHairPreparedSurface } from "./IHumanHairPreparedSurface";
import { blendHumanHair } from "../hair-material/blendHumanHair";
import { prepareHumanHairSurface } from "./prepareHumanHairSurface";
import { prepareHumanHeadHair } from "./prepareHumanHeadHair";

test("no two people share a pattern of hair unless both state one seed", (): void => {
  const skin: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(
    createHumanTubeConstruction(1, { contact: false }),
  );
  const surface: IHumanHairPreparedSurface = prepareHumanHairSurface(skin);
  const cut = (revision: string, seed?: number): Float64Array => Float64Array.from(prepareHumanHeadHair(
    { ...skin, revision },
    { style: "crop", length: 10, density: 10, curl: "I", hairline: "round", color: "brown" },
    seed,
    surface,
  )!.strands.positions);
  assert.notDeepEqual(cut("one"), cut("another"));
  assert.deepEqual(cut("one", 5), cut("another", 5));
});

test("only scalp, hairline, density and seed edits replant a styled cut", (): void => {
  const source: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(
    createHumanTubeConstruction(1, { contact: false }),
  );
  let reads: number = 0;
  const skin: IAutoMovieHumanPreparedSkin = {
    ...source,
    get coordinates(): Float64Array {
      ++reads;
      return source.coordinates;
    },
  };
  const surface: IHumanHairPreparedSurface = prepareHumanHairSurface(skin);
  const crop: IAutoMovieHumanScalpHair = {
    style: "crop", length: 10, density: 10, curl: "I", hairline: "round", color: "brown",
  };
  const first = prepareHumanHeadHair(skin, crop, 5, surface)!;
  const changed: IAutoMovieHumanScalpHair = { ...crop, length: 12, style: "short" };
  reads = 0;
  const next = prepareHumanHeadHair(skin, changed, 5, surface)!;
  assert.ok(reads <= 1);
  assert.notDeepEqual(next.strands.positions, first.strands.positions);
  assert.deepEqual(next.strands.keys, first.strands.keys);
  assert.deepEqual(next.strands, prepareHumanHeadHair(source, changed, 5)!.strands);
  const density: number = 100_000;
  const original = surface.plant("round", 0, density, 5);
  const planted = (...args: Parameters<typeof surface.plant>): void => {
    reads = 0;
    const edit = surface.plant(...args);
    assert.ok(reads > 0);
    assert.notDeepEqual(edit.positions, original.positions);
    assert.deepEqual(surface.plant("round", 0, density, 5), original);
  };
  planted("round", 0, density, 6);
  planted("round", 0, 110_000, 5);
  planted("round", 0.005, density, 5);
  planted("mShaped", 0, density, 5);
  const line = [{ bearing: 0, elevation: 34 }, { bearing: 158, elevation: -5 }];
  const drawn = surface.plant(line, 0, density, 5);
  reads = 0;
  assert.deepEqual(surface.plant(line.map((place) => ({ ...place })), 0, density, 5), drawn);
  assert.equal(reads, 0);
  line[0]!.elevation = 20;
  assert.notDeepEqual(surface.plant(line, 0, density, 5).positions, drawn.positions);
  line[0]!.elevation = 34;
  assert.deepEqual(surface.plant(line, 0, density, 5), drawn);
  assert.throws(() => surface.plant(line, 0, 0, 5), /no scalp/);
  reads = 0;
  assert.deepEqual(surface.plant(line, 0, density, 5), drawn);
  assert.equal(reads, 0);
  const other: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(
    createHumanTubeConstruction(0.83, { contact: false }),
  );
  const resized = prepareHumanHeadHair(other, crop, 5, surface)!;
  assert.deepEqual(resized.strands, prepareHumanHeadHair(other, crop, 5)!.strands);
  assert.notDeepEqual(resized.strands.positions, first.strands.positions);
});

test("Retain the hair crop across changes to cover color alone", (): void => {
  const skin = AutoMovieHumanPreparedSkin.prepare(createHumanTubeConstruction(1, { contact: false }));
  const hair = { style: "crop", length: 10, density: 10, curl: "I", hairline: "round", color: "brown" } as const;
  for (const count of [16, 32]) {
    const mount = prepareHumanHairMount(skin, new THREE.Object3D(), new THREE.Matrix4());
    try {
      const first = mount.stage(hair, 5)!;
      mount.show(first);
      let released: number = 0;
      assert.throws(() => mount.stage({
        ...hair,
        get style(): "crop" { throw new Error("unavailable style"); },
      }, 5), /unavailable style/);
      assert.equal(mount.stage(hair, 5)!.geometry, first.geometry);
      for (let i: number = 1; i <= count; ++i) {
        const color = { eumelanin: 1, pheomelanin: 0, white: i / (count + 1) };
        const next = mount.stage({ ...hair, color }, 5)!;
        assert.ok(next.crop === first.crop);
        assert.notEqual(next.geometry, first.geometry);
        assert.equal(mount.stage({ ...hair, color }, 5)!.geometry, next.geometry);
        assert.equal(released, i - 1);
        next.geometry.addEventListener("dispose", (): void => { ++released; });
        const fresh = first.crop.create(blendHumanHair(color));
        assert.deepEqual(next.geometry.getAttribute("color").array, Float32Array.from(fresh.ribbons.colors!));
        if (i === count) mount.show(next);
      }
      assert.throws(() => mount.show(first), /no longer held/);
      assert.equal(mount.stage(hair, 5)!.crop, first.crop);
      assert.notEqual(mount.stage(hair, 6)!.crop, first.crop);
      assert.notEqual(mount.stage({ ...hair, curl: "II" }, 5)!.crop, first.crop);
      mount.dispose();
      assert.equal(released, count);
      assert.throws(() => mount.stage(hair), /disposed/);
    } finally {
      mount.dispose();
    }
  }
});
