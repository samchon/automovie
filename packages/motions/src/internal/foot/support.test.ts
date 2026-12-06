import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { support } from "./support";

const context = motionActionContext(motionHumanBody("m-average"), {}, { subject: "dancer" });

test("bears on the ground for a world frame", () => {
  assert.deepEqual(support(context, { type: "world", transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }), { kind: "ground" });
});

test("bears on a site's entity, or on the performer's own site, without carrying", () => {
  assert.deepEqual(support(context, { type: "site", site: "seat", entity: "chair" }), {
    kind: "prop",
    subject: "chair",
    point: "seat",
    carries: false,
  });
  assert.deepEqual(support(context, { type: "site", site: "kneeLeft" }), {
    kind: "prop",
    subject: "dancer",
    point: "kneeLeft",
    carries: false,
  });
});
