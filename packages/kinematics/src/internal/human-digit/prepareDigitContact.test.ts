import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryRomTolerance } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import { prepareDigitContact } from "./prepareDigitContact";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const up = { x: 0, y: 1, z: 0 };

// Four unit offsets along Y, including the measured pad. Rotation of the
// distal bone around Y can move only the material tangent.
function thumb(): IRig {
  function link(bone: Bone, parent: Bone | null): IAutoMovieBone {
    return {
      bone,
      parent,
      rest: {
        translation: parent ? up : { x: 0, y: 0, z: 0 },
        rotation: identity,
        scale: { x: 1, y: 1, z: 1 },
      },
      axes: { flexion: up, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 1, y: 0, z: 0 } },
      constraint: {
        flexion: bone === "rightThumbDistal" ? { min: 0, max: 90 } : null,
        abduction: null,
        twist: null,
      },
    };
  }
  const skeleton: IAutoMovieSkeleton = {
    id: "thumb",
    bones: [
      link("rightHand", null),
      link("rightThumbMetacarpal", "rightHand"),
      link("rightThumbProximal", "rightThumbMetacarpal"),
      link("rightThumbDistal", "rightThumbProximal"),
    ],
  };
  return {
    skeleton,
    parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])),
    sites: new Map([["thumbPadRight", {
      bone: "rightThumbDistal", frame: { position: up, rotation: identity },
    }]]),
  };
}

test("the thumb turns its tangent at a stationary pad and refuses an unreachable point", () => {
  const prepared = prepareDigitContact(thumb(), "right", "thumbPad", 1e-12);
  assert.ok(prepared.success);
  const root: Frame = { position: { x: 3, y: 6, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } };
  const target: Frame = {
    position: { x: 3, y: 2, z: 0 },
    rotation: { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  };
  const fit = prepared.value(root, [], target);
  assert.ok(fit.success);
  assert.ok(vclose(fit.value.point, target.position, 1e-12));
  assert.ok(vclose(fit.value.normal, { x: 0, y: -1, z: 0 }, 1e-12));
  assert.ok(vclose(fit.value.forward, { x: -1, y: 0, z: 0 }, AutoMovieGeometryRomTolerance * Math.PI / 180));
  assert.ok(nclose(fit.value.joints[2]!.flexion!, 90, AutoMovieGeometryRomTolerance));
  const miss = prepared.value(root, [], { ...target, position: { ...target.position, x: 4 } });
  assert.ok(!miss.success && miss.errors[0]!.kind === "reach");
  const replay = prepared.value(root, [], { ...target, rotation: identity });
  assert.ok(replay.success && vclose(replay.value.forward, { x: 0, y: 0, z: 1 }, 1e-12));
});

test("a pad cannot be replaced by another surface or disconnected from the wrist", () => {
  const rig = thumb();
  assert.ok(!prepareDigitContact(rig, "right", "thumbTip", 0).success);
  const parents = new Map(rig.parents);
  parents.delete("rightThumbProximal");
  assert.ok(!prepareDigitContact({ ...rig, parents }, "right", "thumbPad", 0).success);
});
