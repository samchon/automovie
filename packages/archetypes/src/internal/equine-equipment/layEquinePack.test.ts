import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { rigEquineArchetype } from "../quadruped-anatomy/rigEquineArchetype";
import { EQUINE_HARNESS_ESTIMATES } from "./EQUINE_HARNESS_ESTIMATES";
import { saddleEquinePack } from "./saddleEquinePack";

describe("layEquinePack", (): void => {
  const horse = AutoMovieArchetypeHorse.create({ tack: "pack" }, 99);
  const rig = rigEquineArchetype(horse.dimensions);
  const withers: number | undefined = horse.dimensions.withersHeight;
  assert.ok(withers !== undefined, "withers height");
  const size = saddleEquinePack(withers);
  const r: number = EQUINE_HARNESS_ESTIMATES.strap;
  function part(id: string): IAutoMovieModelPart {
    const found: IAutoMovieModelPart | undefined = horse.parts.find((each: IAutoMovieModelPart): boolean => each.id === id);
    assert.ok(found !== undefined, id);
    return found;
  }

  test("lays each side's pads in arcs at the hitch, mirrored across the spine", (): void => {
    for (let k = 1; k <= EQUINE_HARNESS_ESTIMATES.arc; k++) {
      const left = part(`pad-left-${k}`).transform;
      const right = part(`pad-right-${k}`).transform;
      assert.ok(left !== null && right !== null);
      assert.ok(Math.abs(left.translation.z - rig.hitch.z) <= 1e-9 && Math.abs(right.translation.z - rig.hitch.z) <= 1e-9, `pad ${k}`);
      assert.ok(Math.abs(left.translation.x + right.translation.x) <= 1e-9 && Math.abs(left.translation.y - right.translation.y) <= 1e-9, `pad ${k}`);
    }
  });

  test("rests each load on its pad's side, facing out from the spine, a pad's length wide", (): void => {
    const left = horse.affordance("leftLoad");
    const right = horse.affordance("rightLoad");
    assert.ok(left.frame.translation.x > 0 && right.frame.translation.x < 0);
    assert.ok(Math.abs(left.frame.translation.x + right.frame.translation.x) <= 1e-9);
    assert.ok(Math.abs(left.frame.translation.z - rig.hitch.z) <= 1e-9);
    for (const [load, sign] of [
      [left, 1],
      [right, -1],
    ] satisfies [typeof left, number][]) {
      const out = AutoMovieEngineQuaternion.rotateVector(load.frame.rotation, { x: 0, y: 1, z: 0 });
      assert.ok(sign * out.x > 0 && Math.abs(out.z) <= 1e-9);
      assert.equal(load.width, size.along);
    }
  });

  test("ties a following lead at the pads' back on the spine, where the croup piece leaves", (): void => {
    const at = { x: 0, y: rig.back + r, z: rig.hitch.z - size.along / 2 };
    assert.ok(AutoMovieEngineVector3.distance(horse.affordance("tie").frame.translation, at) <= 1e-9);
    // The croup strap runs from there to its clearance above the tail's root.
    const clearance: number = horse.dimensions.croupClearance ?? Number.NaN;
    const end = { x: 0, y: rig.dock.y + clearance, z: rig.dock.z };
    const croup = part("croup").transform;
    assert.ok(croup !== null && AutoMovieEngineVector3.distance(croup.translation, AutoMovieEngineVector3.prepareLerp(at, end)(0.5)) <= 1e-9);
  });

  test("girths the barrel, collars the chest and breeches the quarters", (): void => {
    for (const prefix of ["cinch", "breast", "breeching"])
      for (let k = 1; k <= EQUINE_HARNESS_ESTIMATES.arc; k++) part(`${prefix}-${k}`);
    for (const id of ["breast-left", "breast-right", "hip-left", "hip-right"]) part(id);
  });
});
