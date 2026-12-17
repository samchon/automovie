import { nclose } from "@automovie/config";
import { AutoMovieCoreGarmentContact as Contact } from "@automovie/core";
import type { IAutoMovieGarmentHistory, IAutoMovieGarmentTopology, IAutoMovieGeometryError } from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieMotionGarmentPose as Pose } from "../../../garment/AutoMovieMotionGarmentPose";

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

it("preserves the admitted clock when a live fit edits the source", () => {
  const boundaries = [{ time: 0, support: "hanger" }, { time: 2, support: "hand" }];
  const result = Pose.prepare({
    ...track(() => { boundaries[1]!.time = 0; }),
    boundaries,
  });
  assert.ok(result.success);
  assert.ok(nclose(result.value.end, 2, 1e-12));
  assert.ok(nclose(result.value.sample(1)!.surface.mesh.positions[2]!, 1, 1e-12));
});

it("stops and restarts on the exact transfer key without replaying a fit", () => {
  let visits: number = 0;
  const input: Pose.ITrack = track(() => { ++visits; });
  const result = Pose.carry({
    ...input, shape: "minimumJerk",
    boundaries: input.boundaries.map((key) => ({
      ...key, offset: { x: 0, y: 0, z: key.time === 1 ? 1 : 0 },
    })),
  });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  for (const t of [2, 1.5, 0.5, 1, 0, 0.5]) {
    const displayed: IAutoMovieGarmentHistory.IFrame = result.value.sample(t)!;
    const material = result.value.read(t)!;
    assert.equal(displayed.support, t === 2 ? "wearer" : t >= 1 ? "hand" : "hanger");
    assert.ok(nclose(displayed.surface.mesh.positions[2]!, t <= 1 ? t : 2 - t, 1e-12));
    assert.ok(nclose(material.positions[2]!, displayed.surface.mesh.positions[2]!, 1e-12));
    assert.ok(nclose(material.velocities[2]!, Number.isInteger(t) ? 0 : t < 1 ? 1.875 : -1.875, 1e-12));
  }
  assert.equal(visits, 1);
});

it("keeps a curved support sweep from tunnelling through a moving sheet", () => {
  const input: Pose.ITrack = track(() => {});
  const indices: number[] = [0, 1, 2, 2, 1, 3];
  // At t=1/4, the rest-to-rest lift has risen 53/512 metres while
  // the linear sheet has risen 1/4 metre from 75/512 metres below.
  const sheet = (z: number): number[] => [0,0,z,1,0,z,0,1,z,1,1,z];
  const result = Pose.carry({
    ...input, shape: "minimumJerk",
    boundaries: input.boundaries.slice(0, 2).map((key) => ({
      ...key, offset: { x: 0, y: 0, z: key.time },
    })),
    check(_a, _b, start, end, sweep) {
      assert.equal(sweep.at(0.25).z, 53/512);
      const inspected = Contact.check({
        cloth: { start, end, indices, deviation: sweep.deviation },
        wearer: { start: sheet(-75/512), end: sheet(1-75/512), indices, deviation: 0 },
        clearance: 0, selfClearance: 0, activation: 0, timeTolerance: 1e-6, budget: 128,
      });
      assert.equal(inspected.value?.first?.pair, "wearer");
      return inspected;
    },
  });
  assert.ok(!result.success);
});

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
