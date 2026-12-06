import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { supportOf } from "./supportOf";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const IDENTITY = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

async function withPartner() {
  const body = await humanFixtureBody("m-average");
  const posture = motionActionContext(body, {}).entry.posture;
  return motionActionContext(body, {}, {
    partners: [{ subject: "b", body, plan: { end: 1, events: [], contacts: [], posture: () => posture } }],
  });
}

test("bears on a prop's site or root through any offsets, without carrying", async () => {
  const context = await withPartner();
  const site: IAutoMovieMotionFrameTarget = { type: "site", entity: "chair", site: "seat" };
  assert.deepEqual(supportOf(context, { type: "offset", of: site, transform: IDENTITY }), {
    kind: "prop",
    subject: "chair",
    point: "seat",
    carries: false,
  });
  assert.deepEqual(supportOf(context, { type: "root", entity: "chair" }), {
    kind: "prop",
    subject: "chair",
    carries: false,
  });
});

test("bears on a performer's region, bone or hips", async () => {
  const context = await withPartner();
  assert.deepEqual(supportOf(context, { type: "site", entity: "b", site: "sternum" }), {
    kind: "person",
    subject: "b",
    type: "region",
    region: "sternum",
  });
  assert.deepEqual(supportOf(context, { type: "link", entity: "b", link: "leftUpperLeg" }), {
    kind: "person",
    subject: "b",
    type: "bone",
    bone: "leftUpperLeg",
  });
  assert.deepEqual(supportOf(context, { type: "root", entity: "b" }), {
    kind: "person",
    subject: "b",
    type: "bone",
    bone: "hips",
  });
});

test("bears on the ground under any other target", async () => {
  const context = await withPartner();
  assert.deepEqual(supportOf(context, { type: "world", transform: IDENTITY }), { kind: "ground" });
});
