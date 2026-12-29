import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";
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
