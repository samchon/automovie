import { nclose } from "@automovie/config";
import type { IAutoMovieGarmentTopology, IAutoMovieGeometryError } from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieMotionGarmentPose as Pose } from "../../garment/AutoMovieMotionGarmentPose";

const topology: IAutoMovieGarmentTopology = {
  masses:[1,1,1,1], particles:[0,1,2,2,1,3], indices:[0,1,2,3,4,5],
  panels:["a","a","a","b","b","b"], seams:[], rims:[],
  flat:[{x:0,y:0},{x:1,y:0},{x:0,y:1},{x:2,y:1},{x:3,y:0},{x:3,y:1}],
};

function track(visit: () => void): Pose.ITrack {
  return {subject:"actor/shirt",item:"shirt",cut:"1",material:"cotton",topology,
    boundaries:[{time:0,support:"hanger"},{time:1,support:"hand"},{time:2,support:"wearer"}],
    limit:{bytes:312,observations:12},
    fit({time:t}) {
      visit();
      return {success:true,value:{positions:[0,0,t,1,0,t,0,1,t,1,1,t]}};
    },
    check() {return {success:true,value:null};},
  };
}

it("shares physical normals across UV charts and never fits on seek", () => {
  let visits: number = 0;
  const result = Pose.prepare(track(()=>{++visits;}));
  assert.ok(result.success);
  for (const t of [0,1,2,1.5,0.25,1,0.25]) {
    const frame = result.value.sample(t);
    assert.ok(frame);
    assert.equal(frame.support,t<1?"hanger":t<2?"hand":"wearer");
    const mesh = frame.surface.mesh;
    assert.ok(nclose(mesh.positions[8]!,t,1e-12));
    assert.ok(nclose(mesh.positions[11]!,t,1e-12));
    assert.ok(nclose(mesh.normals![11]!,1,1e-12));
    assert.ok(nclose(mesh.uvs![6]!-mesh.uvs![4]!,2,1e-12));
    mesh.positions.fill(NaN);
  }
  assert.equal(visits,3);
});

it("rejects missing support before fitting and retains only verified intervals", () => {
  let visits: number = 0;
  const input = track(()=>{++visits;});
  const invalid = Pose.prepare({...input,boundaries:[{time:0,support:""}]});
  assert.ok(!invalid.success);
  assert.equal(visits,0);
  const error: IAutoMovieGeometryError = {domain:"geometry",kind:"measurement",severity:"error",path:"hip",value:-1,expected:"clearance",reason:"penetration",fix:"change ease"};
  const result = Pose.prepare({...input,check:(_,end)=>end.time===2?{success:false,value:null,errors:[error]}:{success:true,value:null}});
  assert.ok(!result.success && result.value);
  assert.equal(result.errors[0],error);
  assert.ok(result.value.sample(1));
  assert.equal(result.value.sample(1.01),null);
  assert.equal(result.value.sample(NaN),null);
});
