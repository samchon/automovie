import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { prepareMotionArticulation } from "./prepareMotionArticulation";

/** A frame at (1, 2, 3) turned a quarter about +Y: local +X runs to world -Z, local +Y stays up. */
const FRAME: IAutoMovieTransform = {
  translation: { x: 1, y: 2, z: 3 },
  rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  scale: { x: 1, y: 1, z: 1 },
};
const contact = (kind: IAutoMovieAffordance["kind"]): IAutoMovieAffordance => ({ id: kind, kind, extent: null, frame: FRAME });
const near = (a: IAutoMovieVector3, b: IAutoMovieVector3, what: string): void =>
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= 1e-12, `${what}: ${JSON.stringify(a)} is not ${JSON.stringify(b)}`);

test("slides a slider along its own +X by its travel, without turning", (): void => {
  const motion = prepareMotionArticulation(contact("slider"));
  assert.ok(motion);
  const moved = motion(0.4);
  near(moved.translation, { x: 0, y: 0, z: -0.4 }, "slider");
  assert.deepEqual(moved.rotation, AutoMovieArchetypeFrame.STILL.rotation);
});

test("presses a button, pedal or trigger down its own -Y by its travel", (): void => {
  for (const kind of ["button", "pedal", "trigger"] satisfies IAutoMovieAffordance["kind"][]) {
    const motion = prepareMotionArticulation(contact(kind));
    assert.ok(motion, kind);
    near(motion(0.01).translation, { x: 0, y: -0.01, z: 0 }, kind);
  }
});

test("turns a hinge, knob, crank or wheel about its own +Y through its origin", (): void => {
  for (const kind of ["hinge", "knob", "crank", "wheel"] satisfies IAutoMovieAffordance["kind"][]) {
    const motion = prepareMotionArticulation(contact(kind));
    assert.ok(motion, kind);
    const turned = motion(90);
    const place = (p: IAutoMovieVector3): IAutoMovieVector3 => {
      const r = AutoMovieEngineQuaternion.rotateVector(turned.rotation, p);
      return { x: r.x + turned.translation.x, y: r.y + turned.translation.y, z: r.z + turned.translation.z };
    };
    near(place(FRAME.translation), FRAME.translation, `${kind} keeps its pivot`);
    near(place({ x: 1, y: 7, z: 3 }), { x: 1, y: 7, z: 3 }, `${kind} keeps its axis`);
    // A point a metre off the axis stays a metre off it.
    const off = place({ x: 2, y: 2, z: 3 });
    assert.ok(Math.abs(Math.hypot(off.x - 1, off.z - 3) - 1) <= 1e-12 && Math.abs(off.y - 2) <= 1e-12, kind);
  }
});

test("prepares no motion for a contact that does not articulate", (): void => {
  for (const kind of ["surface", "seat", "handle", "aperture"] satisfies IAutoMovieAffordance["kind"][]) assert.equal(prepareMotionArticulation(contact(kind)), undefined, kind);
});
