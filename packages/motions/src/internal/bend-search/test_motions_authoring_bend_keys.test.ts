import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBend,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { assert } from "../../../../../test/src/support/unit";

import { captureRefusal } from "../../../../../test/src/features/internal/captureRefusal";
import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { vclose } from "../../../../../test/src/features/internal/vclose";

export async function test_motions_authoring_bend_keys(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const shoulder: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!;
  const first: IAutoMovieVector3 = {
    x: shoulder.x + 0.2,
    y: shoulder.y - 0.3,
    z: shoulder.z + 0.25,
  };
  const next: IAutoMovieVector3 = { ...first, z: first.z + 0.01 };
  let postureReads: number = 0;
  let wristReads: number = 0;
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    get joints(): IAutoMovieMotionHumanPosture["joints"] {
      ++postureReads;
      return {};
    },
    limbs: {},
  };
  const fixed = { body, side: "left" } as const;
  function key(
    time: number,
    point: IAutoMovieVector3,
  ): AutoMovieMotionHumanBend.ISolveKey {
    return {
      time,
      posture,
      get point(): IAutoMovieVector3 {
        ++wristReads;
        return point;
      },
    };
  }

  const live: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolve> =
    AutoMovieMotionHumanBend.prepareSolve(fixed);
  const firstHint: IAutoMovieVector3 = live({ posture, point: first });
  const onePosture: number = postureReads;
  const nextHint: IAutoMovieVector3 = live({ posture, point: next });
  postureReads = 0;
  const read: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolveKeys> =
    AutoMovieMotionHumanBend.prepareSolveKeys(fixed, [
      key(0.25, first),
      key(0.75, next),
    ]);
  assert.ok(
    [0.75, 0.25, 0.25, 0.75].every((time: number): boolean => vclose(read(time)!, time === 0.25 ? firstHint : nextHint, 1e-9)) &&
    onePosture > 0 &&
    postureReads === onePosture &&
    wristReads === 2,
    "two fixed wrists bind one posture and replay both hints in any order",
  );

  for (const time of [NaN, Infinity, -Infinity, 0.25]) {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanBend.prepareSolveKeys(fixed, [
          key(0.25, first),
          key(time, next),
        ]),
    );
    assert.ok(
      refusal?.kind === "parameter" &&
    refusal.axis === "keys[1].time" &&
    wristReads === 2 &&
    postureReads === onePosture,
      `reject ${time} as the second key before reading any wrist or posture`,
    );
  }
}
