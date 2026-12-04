import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { humanHandForm } from "./humanHandForm";
import { humanHandShape } from "./humanHandShape";
import { motionClock } from "../phase-clock/motionClock";
import { prepareHumanHandFingers } from "./prepareHumanHandFingers";
import { HumanHandShape } from "./presets/HumanHandShape";
import { nclose } from "../../../../../test/src/features/internal/nclose";

/** A posture holding the left index's base at 30 degrees, nothing else. */
const HELD: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0.9, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: { leftIndexProximal: [30, 0, 0] },
  limbs: {},
};

export function test_motions_compose_hand_shape(): void {
  const fist: ReturnType<typeof HumanHandShape> = HumanHandShape(
    "left",
    "fist",
  );
  const relaxed: ReturnType<typeof HumanHandShape> = HumanHandShape(
    "left",
    "relaxed",
  );
  const full: IAutoMovieMotionHumanPosture["joints"] =
    prepareHumanHandFingers("left", "fist", 0)(1);
  const none: IAutoMovieMotionHumanPosture["joints"] =
    prepareHumanHandFingers("left", "fist", 0)(0);
  assert.ok(
    Object.keys(full).length === 15 &&
    full.leftIndexProximal![0] === fist.leftIndexProximal![0] &&
    full.leftLittleDistal![0] === fist.leftLittleDistal![0] &&
    full.leftThumbProximal![0] === fist.leftThumbProximal![0] &&
    none.leftIndexProximal![0] === relaxed.leftIndexProximal![0] &&
    none.leftLittleDistal![0] === relaxed.leftLittleDistal![0] &&
    none.leftThumbProximal![0] === relaxed.leftThumbProximal![0],
    "the fist and the cascade",
  );
  const half: IAutoMovieMotionHumanPosture["joints"] =
    prepareHumanHandFingers("left", "fist", 10)(0.5);
  const index: number = fist.leftIndexProximal![0];
  const thumb: number = fist.leftThumbProximal![0];
  const r: number = relaxed.leftIndexProximal![0];
  const rt: number = relaxed.leftThumbProximal![0];
  assert.ok(
    nclose(half.leftIndexProximal![0], r + (index + 10 - r) / 2, 1e-12) &&
    nclose(half.leftThumbProximal![0], rt + (thumb - rt) / 2, 1e-12),
    "halfway under a curl",
  );

  const primitive: IAutoMovieMotionHumanPrimitive =
    humanHandShape({
      side: "left",
      shape: "fist",
      start: 0,
      end: 1,
      weight: (seconds: number): number => seconds,
    });
  assert.ok(
    primitive.channels.length === 1 &&
    primitive.channels[0] === "leftHand" &&
    nclose(primitive.write(HELD, 0.5).joints.leftIndexProximal![0], 30 + (index - 30) / 2, 1e-12) &&
    primitive.write(HELD, 2).joints.leftIndexProximal![0] === index,
    "the primitive",
  );

  const clock: IAutoMovieMotionClock = motionClock(4, [
    { name: "open", time: 0.5 },
    { name: "formed", time: 1 },
    { name: "release", time: 3 },
    { name: "released", time: 3.5 },
  ]);
  const formed: IAutoMovieMotionHumanPrimitive = humanHandForm(
    clock,
    "left",
    ["open", "formed"],
    ["release", "released"],
    "fist",
  );
  assert.ok(
    formed.start === 0.5 &&
    formed.end === 3.5 &&
    nclose(formed.write(HELD, 2).joints.leftIndexProximal![0], index, 1e-12) &&
    nclose(formed.write(HELD, 3.5).joints.leftIndexProximal![0], 30, 1e-12),
    "formed on a clock",
  );
}
