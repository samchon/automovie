import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../../test/src/features/internal/vclose";

export async function test_motions_authoring_bend_solve(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const shoulder: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!;
  const middle: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftLowerArm]!;
  const wrist: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftHand]!;
  const upper: number = AutoMovieEngineVector3.distance(shoulder, middle);
  const forearm: number = AutoMovieEngineVector3.distance(middle, wrist);
  const point: IAutoMovieVector3 = {
    x: shoulder.x + 0.2,
    y: shoulder.y - 0.3,
    z: shoulder.z + 0.25,
  };
  function keeps(elbow: IAutoMovieVector3): boolean {
    return (
      nclose(AutoMovieEngineVector3.distance(shoulder, elbow), upper, 1e-6) &&
      nclose(AutoMovieEngineVector3.distance(elbow, point), forearm, 1e-6)
    );
  }
  const fixed = { body, side: "left" } as const;
  const solve = AutoMovieMotionHumanBend.prepareSolve(fixed);
  const request = { posture, point };
  const elbow: IAutoMovieVector3 = solve(request);
  assert.ok(keeps(elbow), "the live elbow keeps both segment lengths");

  const shift: IAutoMovieVector3 = { x: 0.4, y: -0.2, z: 0.56 };
  assert.ok(
    vclose(solve({
    posture: { ...posture, root: shift },
    point: AutoMovieEngineVector3.add(point, shift),
}), AutoMovieEngineVector3.add(elbow, shift), 1e-6),
    "the live solve follows the new root and wrist",
  );
  const right = AutoMovieMotionHumanBend.prepareSolveAt({
    body,
    side: "right",
  })({ posture });
  assert.ok(
    vclose(right({ point: mirror(point) }), mirror(elbow), 1e-4),
    "the mirrored wrist on the other arm mirrors the elbow",
  );

  const level: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareLevel(fixed)(
    request,
  );
  const forearmLevel: IAutoMovieVector3 =
    AutoMovieMotionHumanBend.prepareForearmLevel(fixed)(request);
  assert.ok(
    keeps(level) &&
    keeps(forearmLevel) &&
    Math.abs(level.y - shoulder.y) <= Math.abs(elbow.y - shoulder.y) + 0.001 &&
    Math.abs(forearmLevel.y - point.y) <= Math.abs(elbow.y - point.y) + 0.001,
    "the level objectives keep both lengths and bring the segments nearer level",
  );

  const flexion: number = AutoMovieEngineKinematics.getConstraint(
    "leftLowerArm",
    body.bones[AutoMovieEngineBoneIndex.leftLowerArm]!.constraint,
  )!.flexion!.max + 1;
  const distance: number = Math.sqrt(
    upper ** 2 +
      forearm ** 2 +
      2 * upper * forearm * Math.cos((flexion * Math.PI) / 180),
  );
  const tooFolded: IAutoMovieVector3 = {
    ...shoulder,
    z: shoulder.z + distance,
  };
  const onPosture = AutoMovieMotionHumanBend.prepareSolveAt(fixed)({ posture });
  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    (): IAutoMovieVector3 => onPosture({ point: tooFolded }),
  );
  assert.ok(
    distance > Math.abs(upper - forearm) &&
    distance < upper + forearm &&
    refusal?.kind === "reach" &&
    refusal.axis === "elbow",
    "a geometrically reachable wrist beyond flexion ROM refuses when read",
  );
  const withFallback = AutoMovieMotionHumanBend.prepareSolveAt({
    ...fixed,
    fallback: "tucked",
  })({ posture });
  assert.ok(
    vclose(withFallback({ point: tooFolded }), AutoMovieMotionHumanBend.prepareArm(body, "left", "tucked")(posture), 1e-9),
    "the same wrist uses the separately authored preset",
  );

  let wristReads: number = 0;
  const moved: IAutoMovieVector3 = AutoMovieEngineVector3.add(point, shift);
  const keyed: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolveKeys> =
    AutoMovieMotionHumanBend.prepareSolveKeys(fixed, [
      {
        time: 0.25,
        posture,
        get point(): IAutoMovieVector3 {
          ++wristReads;
          return point;
        },
      },
      {
        time: 0.75,
        posture: { ...posture, root: shift },
        get point(): IAutoMovieVector3 {
          ++wristReads;
          return moved;
        },
      },
    ]);
  const mirrored: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolveKeys> =
    AutoMovieMotionHumanBend.prepareSolveKeys({ body, side: "right" }, [
      { time: 0.25, posture, point: mirror(point) },
    ]);
  const preparedReads: number = wristReads;
  assert.ok(
    preparedReads > 0 &&
    [0.75, 0.25, 0.25, 0.75, 0.25].every((t: number): boolean => vclose(keyed(t)!, t === 0.25 ? elbow : AutoMovieEngineVector3.add(elbow, shift), 1e-6)) &&
    wristReads === preparedReads &&
    vclose(mirrored(0.25)!, mirror(elbow), 1e-4) &&
    keyed(0.5) === undefined,
    "keyed hints match both live fits and replay without reading wrist inputs",
  );

  const refusedKey: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanBend.prepareSolveKeys(fixed, [
        { time: 0.25, posture, point: tooFolded },
      ]),
  );
  const fallbackKey: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolveKeys> =
    AutoMovieMotionHumanBend.prepareSolveKeys(
      { ...fixed, fallback: "tucked" },
      [{ time: 0.25, posture, point: tooFolded }],
    );
  assert.ok(
    refusedKey?.kind === "reach" &&
    refusedKey.axis === "elbow" &&
    vclose(fallbackKey(0.25)!, withFallback({ point: tooFolded }), 1e-9),
    "a fixed wrist beyond ROM refuses during preparation or takes the preset",
  );
}

/** Reflect a world point across the performer's median plane. */
function mirror(point: IAutoMovieVector3): IAutoMovieVector3 {
  return { ...point, x: -point.x };
}
