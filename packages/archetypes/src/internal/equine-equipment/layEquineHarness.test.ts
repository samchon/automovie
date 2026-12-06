import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { rigEquineArchetype } from "../quadruped-anatomy/rigEquineArchetype";
import { EQUINE_HARNESS_ESTIMATES } from "./EQUINE_HARNESS_ESTIMATES";

describe("layEquineHarness", (): void => {
  const horse = AutoMovieArchetypeHorse.create({ tack: "harness" }, 101);
  const rig = rigEquineArchetype(horse.dimensions);
  const r: number = EQUINE_HARNESS_ESTIMATES.strap;
  function at(id: string): IAutoMovieTransform {
    const found: IAutoMovieModelPart | undefined = horse.parts.find((each: IAutoMovieModelPart): boolean => each.id === id);
    assert.ok(found !== undefined && found.transform !== null, id);
    return found.transform;
  }

  test("holds a cart's shafts at the hitch", (): void => {
    const hitch = horse.affordance("hitch");
    assert.equal(hitch.kind, "hook");
    assert.ok(AutoMovieEngineVector3.distance(hitch.frame.translation, rig.hitch) <= 1e-9);
  });

  test("sets the driving saddle's pad on the back at the hitch, a tug at each flank on the barrel's axis", (): void => {
    assert.ok(AutoMovieEngineVector3.distance(at("pad").translation, { x: 0, y: rig.back + EQUINE_HARNESS_ESTIMATES.pad.thickness / 2, z: rig.hitch.z }) <= 1e-9);
    const axis: number = rig.back - rig.barrel.halfDepth;
    assert.ok(AutoMovieEngineVector3.distance(at("tug-left").translation, { x: rig.barrel.halfWidth + r, y: axis, z: rig.hitch.z }) <= 1e-9);
    assert.ok(AutoMovieEngineVector3.distance(at("tug-right").translation, { x: -(rig.barrel.halfWidth + r), y: axis, z: rig.hitch.z }) <= 1e-9);
  });

  test("runs the girth round the barrel in the saddle's cross-section", (): void => {
    for (let k = 1; k <= EQUINE_HARNESS_ESTIMATES.arc; k++) assert.ok(Math.abs(at(`girth-${k}`).translation.z - rig.hitch.z) <= 1e-9, `girth ${k}`);
  });

  test("runs the backstrap from behind the pad to the croup a strap's radius over the quarters", (): void => {
    const from = { x: 0, y: rig.back + r, z: rig.hitch.z - EQUINE_HARNESS_ESTIMATES.pad.length / 2 };
    const croup = { x: 0, y: rig.quarters.y + rig.barrel.halfDepth + r, z: rig.quarters.z };
    assert.ok(AutoMovieEngineVector3.distance(at("backstrap").translation, AutoMovieEngineVector3.prepareLerp(from, croup)(0.5)) <= 1e-9);
  });

  test("lays the breeching level at its drop below the point of buttock", (): void => {
    const drop: number = horse.dimensions.breechingDrop ?? Number.NaN;
    for (let k = 1; k <= EQUINE_HARNESS_ESTIMATES.arc; k++) assert.ok(Math.abs(at(`breeching-${k}`).translation.y - (rig.buttock.y - drop)) <= 1e-9, `breeching ${k}`);
  });

  test("mirrors the collar's side straps across the spine", (): void => {
    const left = at("collar-left").translation;
    const right = at("collar-right").translation;
    assert.ok(Math.abs(left.x + right.x) <= 1e-9 && Math.abs(left.y - right.y) <= 1e-9 && Math.abs(left.z - right.z) <= 1e-9);
  });
});
