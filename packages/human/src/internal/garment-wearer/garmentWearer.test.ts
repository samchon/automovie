import { nclose } from "@automovie/config";
import type { IAutoMovieGarmentWearer, IAutoMovieHumanSkinInstance } from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieHumanGarmentWearer as Wearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { prepareHumanGarmentTube } from "../test/skin-rig/prepareHumanGarmentTube";

it("splits an asymmetric rectangular torso at anatomical planes", () => {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const y of [0,1]) positions.push(-0.1,y,-0.08, 0.2,y,-0.08, 0.2,y,0.12, -0.1,y,0.12);
  for (let i: number = 0; i < 4; ++i) {
    const j: number = (i+1)%4;
    indices.push(i,i+4,j,j,i+4,j+4);
  }
  const wearer: IAutoMovieGarmentWearer = {positions,indices,joints:{}};
  for (const y of [0,0.33,0.5]) {
    const result = Wearer.section(wearer,{x:0,y,z:0});
    assert.ok(result.success);
    assert.ok(nclose(result.value.frontLeft,0.32,1e-12));
    assert.ok(nclose(result.value.frontRight,0.22,1e-12));
    assert.ok(nclose(result.value.backLeft,0.28,1e-12));
    assert.ok(nclose(result.value.backRight,0.18,1e-12));
  }
  assert.ok(!Wearer.section({...wearer,indices:indices.slice(3)},{x:0,y:0.5,z:0}).success);
  assert.ok(!Wearer.section(wearer,{x:0.3,y:0.5,z:0}).success);
});

it("keeps a prior posed snapshot and rejects stale pose and skin generations", () => {
  const skin = prepareHumanGarmentTube();
  const bound = Wearer.prepare(skin);
  assert.ok(bound.success);
  const section = bound.value.section({x:0,y:1.05,z:0});
  assert.ok(section.success);
  const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
  const first = bound.value.pose(instance,0);
  assert.ok(first.success);
  const x: number = first.value.positions[0]!;
  instance.patch({root:{translation:{x:1,y:0,z:0},rotation:{x:0,y:0,z:0,w:1},scale:{x:1,y:1,z:1}}});
  assert.ok(!bound.value.pose(instance,0).success);
  const next = bound.value.pose(instance,instance.poseRevision);
  assert.ok(next.success);
  assert.ok(nclose(next.value.positions[0]!,x+1,1e-9));
  assert.ok(nclose(first.value.positions[0]!,x,1e-12));
  const other = prepareHumanGarmentTube().instantiate();
  assert.ok(!bound.value.pose(other,0).success);
  other.dispose();
  instance.dispose();
  assert.ok(!bound.value.pose(instance,instance.poseRevision).success);
});
