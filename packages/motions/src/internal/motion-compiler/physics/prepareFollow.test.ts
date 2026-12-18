import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanPosture } from "../../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { evaluatorPrepareRead } from "../../evaluator/evaluatorPrepareRead";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { delayedHumanInput } from "../../test/motions/delayedHumanInput";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { preparedMotion } from "../../test/motions/preparedMotion";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareFollow } from "./prepareFollow";

const OPEN: number = 0.6;
const END: number = 2;
const HERTZ: number = 2;
const RATIO: number = 0.3;

describe("prepareFollow", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    context = motionActionContext(body, {});
  });

  test("leaves the hand alone over a still or steady carriage", () => {
    const rest: readonly number[] = context.entry.posture.joints.leftHand ?? [0, 0, 0];
    for (const speed of [0, 1]) {
      const { read } = follow((t) => speed * t);
      for (const t of [OPEN, 0.8, 1.3, 1.9])
        (read(t).joints.leftHand ?? [0, 0, 0]).forEach((angle, i) =>
          assert.ok(
            Math.abs(angle - rest[i]!) <= 1e-6,
            `${angle} from ${rest[i]!} at ${t} s, axis ${i}, ${speed} m/s`,
          ));
    }
  });

  test.each([
    { frequency: 2, damping: 0.3 },
    { frequency: 2, damping: 1 },
    { frequency: 2, damping: 2.5 },
    { frequency: 15, damping: 0.02 },
  ])(
    "trails an accelerating carriage at $frequency Hz and ratio $damping between its keys",
    ({ frequency, damping }) => {
      // Spring-It-On 4d97b497, common.h, from rest towards a held lag.
      const still: number = 0.02;
      const stiffness: number = (2 * Math.PI * frequency) ** 2;
      const a: number = still * stiffness;
      const { read, carriage } = follow(
        (t) => a / 2 * Math.max(0, t - OPEN) ** 2,
        { frequency, damping },
      );
      const free = springDamperExact(stiffness, 2 * damping * Math.sqrt(stiffness));
      // Seconds that share no period with a key or a frame.
      for (let t: number = 0.4; t < 0.8; t += 0.0071) {
        const lag: number = free(still, t) - still;
        // The spring pulls the tip off its carriage, and the hand keeps its length.
        const rest: IAutoMovieVector3 = hand(carriage(OPEN + t));
        const expected: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
          AutoMovieCoreVector3.normalize({ ...rest, z: rest.z + lag }),
          AutoMovieCoreVector3.length(rest),
        );
        const miss: number =
          AutoMovieCoreVector3.distance(hand(read(OPEN + t)), expected);
        assert.ok(miss <= 0.02 * still, `${miss} m off a lag of ${lag} m at ${t} s`);
      }
    },
  );

  test("keeps the swing solved before a delayed driver disappears", () => {
    const result = swing(delayedHumanInput(context, 2.75));
    assert.ok(!result.success && result.value !== null);
    assert.equal(result.errors[0]!.axis, "carrier.handle");
    assert.equal(result.warnings?.[0]?.axis, "rail.stop");
    const track: IAutoMovieMotionHumanPreparedTrack = result.value.tracks[0]!;
    assert.equal(track.start, OPEN);
    assert.ok(track.end > 0.95 && track.end < 1);
  });

  test("reports the defaults it read and every invalid input", () => {
    assert.deepEqual(
      requireMotionValue(swing(context, { frequency: undefined, damping: undefined }))
        .defaults.map(({ key }: IAutoMovieMotionHumanDefault.IUse): string => key),
      ["secondary.frequency", "secondary.damping"],
    );
    assert.deepEqual(requireMotionValue(swing(context)).defaults, []);
    for (const [chain, axis] of [
      [[], "limp.props.chain"],
      [["leftLowerArm"], "limp.props.chain[0]"],
    ] as const) {
      const result = swing(context, { chain, frequency: 0, damping: -1 });
      assert.ok(!result.success && result.value === null);
      assert.deepEqual(
        result.errors.map((error: IAutoMovieMotionError): string => error.axis),
        [axis, "limp.props.frequency", "limp.props.damping"],
      );
    }
    assert.ok(swing(context, { damping: 0 }).success);
  });

  /** The left hand swinging after its forearm. */
  function swing(
    from: IAutoMovieMotionHumanActionContext,
    props: Partial<Parameters<typeof prepareFollow>[2]> = {},
  ): ReturnType<typeof prepareFollow> {
    return prepareFollow(
      from,
      requireMotionValue(
        prepareAuthoredHumanPhaseSequenceResult(from, {
          phases: [
            { name: "hold", length: OPEN, fixed: true, event: false },
            { name: "limp", length: END - OPEN, fixed: true, event: false },
          ],
        }),
      ),
      {
        chain: ["leftHand"],
        driver: "leftLowerArm",
        frequency: HERTZ,
        damping: RATIO,
        start: "limp",
        end: "end",
        ...props,
      },
      "limp",
    );
  }

  /** The hand swinging over a root that has moved `shift` metres forward. */
  function follow(
    shift: (t: number) => number,
    props: Parameters<typeof swing>[1] = {},
  ) {
    const rest: IAutoMovieMotionHumanPosture = context.entry.posture;
    const carriage = (t: number): IAutoMovieMotionHumanPosture => ({
      ...rest,
      root: { ...rest.root, z: rest.root.z + shift(t) },
    });
    const under: IAutoMovieMotionHumanPreparedTrack = {
      type: "posture",
      name: "carriage",
      start: 0,
      end: END,
      slot: 0,
      over: false,
      channels: ["root"],
      driven: ["root"],
      read: carriage,
    };
    const { tracks } = requireMotionValue(swing({
      ...context,
      beneath: [preparedMotion.part({ tracks: [under] })],
    }, props));
    const read = evaluatorPrepareRead(body, {
      ...preparedMotion.of([under, ...tracks]),
      end: END,
    });
    return { carriage, read: (t: number) => read(t, [], undefined, rest) };
  }

  /**
   * `spring_damper_exact_stiffness_damping` about a goal of zero from rest, its
   * `eps` guards left out: the offset after `t` seconds.
   */
  function springDamperExact(
    s: number,
    d: number,
  ): (x: number, t: number) => number {
    const y: number = d / 2;
    const discriminant: number = s - d * d / 4;
    if (Math.abs(discriminant) < 1e-9 * s)
      return (x, t) => (x + t * x * y) * Math.exp(-y * t);
    if (discriminant > 0) {
      const w: number = Math.sqrt(discriminant);
      return (x, t) => {
        const j: number = Math.sign(x) * Math.hypot(y * x / w, x);
        return j * Math.exp(-y * t) * Math.cos(w * t + Math.atan(-y / w));
      };
    }
    const y0: number = (d + Math.sqrt(d * d - 4 * s)) / 2;
    const y1: number = (d - Math.sqrt(d * d - 4 * s)) / 2;
    return (x, t) => {
      const j1: number = -x * y0 / (y1 - y0);
      return (x - j1) * Math.exp(-y0 * t) + j1 * Math.exp(-y1 * t);
    };
  }

  /** From the wrist to the middle of the hand's children, world metres. */
  function hand(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    const children = body.skeleton.bones
      .filter(({ parent }) => parent === "leftHand")
      .map(({ bone }) => bone);
    const placed = body.poseResolution
      .prepareBones(["leftHand", ...children])
      .map(AutoMovieMotionHumanPosture.prepareDisplay(body)(posture));
    return AutoMovieCoreVector3.subtract(
      AutoMovieCoreVector3.mean(children.map((child) =>
        placed[AutoMovieCoreBoneIndex[child]]!.worldPosition)),
      placed[AutoMovieCoreBoneIndex.leftHand]!.worldPosition,
    );
  }
});
