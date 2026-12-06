import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IFaceSpeedProps } from "./IFaceSpeedProps";
import { faceSpeed } from "./faceSpeed";

/** A unit face at dt = 0.5, g = 2, with no drag and a 0.1 m dry threshold. */
function face(partial: Partial<IFaceSpeedProps>): IFaceSpeedProps {
  return {
    previous: 0,
    blocked: false,
    bedBefore: 0,
    bedAfter: 0,
    depthBefore: 1,
    depthAfter: 1,
    dry: 0.1,
    gravity: 2,
    dt: 0.5,
    span: 1,
    damping: 1,
    ...partial,
  };
}

test("accelerates down the free-surface gradient, then damps", () => {
  // (previous - dt g (etaAfter - etaBefore) / span) / damping.
  assert.equal(faceSpeed(face({ depthAfter: 0.5 })), 0.5);
  assert.equal(faceSpeed(face({ depthAfter: 0.5, previous: 1, damping: 2 })), 0.75);
  // A higher after-side drives the face backwards: -(0.5 * 2 * 0.5) / 2.
  assert.equal(faceSpeed(face({ depthBefore: 0.5, span: 2 })), -0.25);
});

test("holds a level surface at its previous velocity", () => {
  assert.equal(faceSpeed(face({ previous: 0.25 })), 0.25);
});

test("stops at a wall or solid before any arithmetic", () => {
  assert.equal(faceSpeed(face({ blocked: true, previous: 3, depthAfter: 0 })), 0);
});

test("lets no water leave a dry side that stands no lower", () => {
  // A dry before-side at or above the after-side elevation blocks.
  assert.equal(faceSpeed(face({ depthBefore: 0.1, bedBefore: 1 })), 0);
  assert.equal(faceSpeed(face({ depthAfter: 0.05, bedAfter: 2 })), 0);
  // A dry after-side lower than the wet before-side still drains it.
  assert.equal(faceSpeed(face({ depthAfter: 0 })), 1);
});
