import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import { HORSE_BODY } from "./HORSE_BODY";
import { acrossQuadrupedBarrel } from "./acrossQuadrupedBarrel";
import { rigEquineArchetype } from "./rigEquineArchetype";
import { rigQuadrupedBodyArchetype } from "./rigQuadrupedBodyArchetype";

describe("rigEquineArchetype", (): void => {
  const dimensions = { withersHeight: 1.6, girth: 1.9 };
  const rest = rigQuadrupedBodyArchetype(HORSE_BODY, dimensions);
  const rig = rigEquineArchetype(dimensions);

  test("keeps the body's own rig", (): void => {
    assert.equal(rig.back, rest.back);
    assert.equal(rig.trunk, rest.trunk);
    assert.deepEqual(rig.poll, rest.poll);
    assert.deepEqual(rig.limbs, rest.limbs);
  });

  test("draws from the barrel's side at the shoulder, level with the elbow", (): void => {
    const shoulder = rest.limbs.leftFore[0];
    const elbow = rest.limbs.leftFore[1];
    assert.ok(shoulder !== undefined && elbow !== undefined);
    const axis: number = rest.back - rest.barrel.halfDepth;
    const side: number = acrossQuadrupedBarrel(rest.barrel, shoulder.y - axis);
    assert.ok(AutoMovieEngineVector3.distance(rig.draft, { x: side, y: shoulder.y, z: elbow.z }) <= 1e-12);
  });

  test("hitches on the barrel's axis a saddle's length behind the trunk's front", (): void => {
    const axis: number = rest.back - rest.barrel.halfDepth;
    assert.ok(AutoMovieEngineVector3.distance(rig.hitch, { x: 0, y: axis, z: rest.trunk / 2 - AutoMovieArchetypeEquine.SADDLE }) <= 1e-12);
  });

  test("rigs the given body in place of the horse's", (): void => {
    const pony = { ...HORSE_BODY, back: HORSE_BODY.back * 0.9 };
    assert.ok(Math.abs(rigEquineArchetype(dimensions, pony).back - rigQuadrupedBodyArchetype(pony, dimensions).back) <= 1e-12);
  });
});
