import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareLocal } from "./prepareLocal";

const point = { x: 1, y: 0.5, z: 2 };
const carried = { kind: "prop", subject: "cart", point: "bed", carries: true } as const;

test("reads a point as it is on level ground or on a prop the motion cannot read", () => {
  const motion = {} as IAutoMovieMotionHumanAuditMotion;
  assert.equal(prepareLocal(motion, { kind: "ground" })(0, point), point);
  assert.equal(prepareLocal(motion, carried)(0, point), point);
});

test("reads a point in the prop support's frame at the time", () => {
  const frame = (t: number) => ({ position: { x: t, y: 0, z: 0 }, rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) });
  const motion = { support: () => frame } as unknown as IAutoMovieMotionHumanAuditMotion;
  // At t = 1 the frame sits at x = 1; a quarter turn takes local +Z to world +X, so world (1, 0.5, 2) is local (-2, 0.5, 0).
  assert.ok(vclose(prepareLocal(motion, carried)(1, point), { x: -2, y: 0.5, z: 0 }, 1e-12));
});
