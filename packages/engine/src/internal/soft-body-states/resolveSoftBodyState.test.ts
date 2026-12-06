import type { IAutoMovieSoftAnchorPose } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveSoftBodyState } from "./resolveSoftBodyState";

const open: IAutoMovieSoftAnchorPose[] = [
  { anchor: "left", position: { x: -1, y: 2, z: 0 } },
  { anchor: "right", position: { x: 1, y: 2, z: 0 } },
];
const domain = {
  id: "curtain",
  states: [
    { id: "closed", anchors: [] },
    { id: "open", anchors: open },
  ],
};

test("resolves no state to no targets", () => {
  assert.deepEqual(resolveSoftBodyState(domain, null), []);
});

test("resolves a declared state to its own anchor targets", () => {
  assert.equal(resolveSoftBodyState(domain, "open"), open);
  assert.deepEqual(resolveSoftBodyState(domain, "closed"), []);
});

test("refuses a state the domain does not declare", () => {
  assert.throws(() => resolveSoftBodyState(domain, "drawn"), {
    message: 'soft body "curtain" does not declare a named state "drawn"',
  });
});
