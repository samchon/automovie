import type { IAutoMoviePose } from "@automovie/interface";

import { F_SMALL } from "../../../../../../test/src/features/internal/people/F_SMALL";
import { M_LARGE } from "../../../../../../test/src/features/internal/people/M_LARGE";
import { assert, test } from "../../../../../../test/src/support/unit";

import { display } from "./display";
import { prepare } from "./prepare";
import { prepareDisplay } from "./prepareDisplay";

const rest: IAutoMoviePose = { skeleton: "shared", root: null, joints: [] };
const turned: IAutoMoviePose = {
  ...rest,
  root: {
    translation: { x: 0.3, y: 0.125, z: -0.2 },
    rotation: { x: 0, y: 0.6, z: 0, w: 0.8 },
    scale: { x: 1, y: 1, z: 1 },
  },
  joints: [
    { bone: "leftUpperArm", flexion: 0.5, abduction: 0.25, twist: null },
    { bone: "rightLowerLeg", flexion: 0.75, abduction: null, twist: null },
    { bone: "spine", flexion: null, abduction: null, twist: 0.125 },
  ],
};
const mirrored: IAutoMoviePose = {
  ...turned,
  joints: [
    { bone: "rightUpperArm", flexion: 0.5, abduction: 0.25, twist: null },
    { bone: "leftLowerLeg", flexion: 0.75, abduction: null, twist: null },
    { bone: "spine", flexion: null, abduction: null, twist: -0.125 },
  ],
};

void test("prepared bodies keep their own bind and posed data even under a shared rig id", () => {
  const fixtures = [F_SMALL, M_LARGE].map(({ params, mass }) =>
    prepare(params, { mass, id: "shared" }),
  );
  const prepared = fixtures.map(prepareDisplay);
  assert.notDeepEqual(prepared[0]!.bones, prepared[1]!.bones);
  const first = prepared[0]!.posed(turned);
  const issued = structuredClone(first);
  for (const index of [1, 0, 1]) {
    const body = fixtures[index]!;
    const reader = prepared[index]!;
    assert.deepEqual(reader.bones, display(body).bones);
    for (const sample of [rest, mirrored, turned])
      assert.deepEqual(reader.posed(sample), display(body, sample).posed);
  }
  assert.deepEqual(first, issued);
  assert.notDeepEqual(prepared[1]!.posed(turned), issued);

  const original = prepared[0]!.posed(rest);
  const translated = prepared[0]!.posed({
    ...rest,
    root: {
      translation: { x: 0.25, y: -0.125, z: 0.5 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  });
  for (const [index, placement] of translated.entries()) {
    const origin = original[index]!;
    assert.equal(placement.bone, origin.bone);
    for (const [axis, delta] of [0.5, -0.125, 0.25].entries())
      assert.ok(Math.abs(placement.position[axis]! - origin.position[axis]! - delta) < 1e-12);
  }
});
