import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanPropFrame } from "../internal/object-grips/prepareHumanPropFrame";
import {
  prepareSelectFixedHumanCustody,
} from "../internal/prop-custody/prepareSelectFixedHumanCustody";
import {
  prepareSelectHumanCustody,
} from "../internal/prop-custody/prepareSelectHumanCustody";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { standingPerformanceState } from "../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

type Grip = IAutoMovieMotionHumanPerformanceState.IGrip;

const EPSILON: number = 1e-7;
const ACTOR: string = "actor";
const PROP: IAutoMovieMotionHumanProp = {
  subject: "case",
  frame: {
    position: { x: 0, y: 0.8, z: 0.5 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
  points: {},
};

/**
 * Prepared ordinary prop custody skips unrelated spans and preserves exact
 * opening, holding and release decisions.
 *
 * Scenarios:
 *
 * 1. The index and the live scan agree at shuffled times with nested grips,
 *    wear, a socket, a zero-length span, ties and unbounded endpoints.
 * 2. Preparing many disjoint releases reads their endpoints a linear number of
 *    times. Sampling one span or rest looks at only the nearby spans.
 * 3. A pair that opens and ends together carries and releases at the
 *    midpoint of its two independently moving hands.
 * 4. Public playback carries a case through four grip windows. Forward and
 *    reverse reads agree on its position during holds and in the gaps.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names boundary precedence, disjoint span cost, pair fit and release, and the read orders for displayed holds.
 * @evidence contracts/development/testing.md#behavioral-verification Compares the fixed and live readers under all closure flags, reads the prepared frame with watched grip endpoints, and samples public prop playback through an authored chain.
 * @evidence contracts/development/testing.md#independent-expectations Each disjoint hand follows X equals time. Paired hands at X equal to time minus one and twice time plus one give a midpoint of one and a half times time, frozen at release. In public playback, case travel is root speed times accumulated hold time, counting simultaneous grips once.
 */
export async function test_motions_perform_ordinary_custody_index(): Promise<void> {
  const mixed: readonly Grip[] = [
    { subject: ACTOR, side: "right", bone: "head", start: -Infinity, end: 1 },
    { subject: ACTOR, side: "right", start: 1, end: 3 },
    { subject: ACTOR, side: "left", start: 1.5, end: 2.5 },
    {
      subject: "other",
      side: "right",
      mount: { prop: "rack", point: "peg" },
      start: 3,
      end: 5,
    },
    { subject: "other", side: "left", start: 3, end: 5 },
    { subject: ACTOR, side: "right", bone: "head", start: 4, end: 4 },
    { subject: ACTOR, side: "left", start: 4, end: 5 },
    { subject: ACTOR, side: "right", start: 6, end: Infinity },
  ];
  const indexed = prepareSelectFixedHumanCustody(mixed);
  const live = prepareSelectHumanCustody(mixed);
  const times: readonly number[] = [
    7,
    3,
    -Infinity,
    4,
    2.5,
    0,
    1,
    4.5,
    1.5,
    5,
    5.5,
    6,
    3,
    Infinity,
    2.75,
  ];
  for (const socket of [false, true])
    for (const hand of [false, true])
      for (const t of times) {
        const actual = indexed(t, socket, hand);
        const expected = live(t, socket, hand);
        TestValidator.predicate(
          `fixed custody at ${t} s with socket ${socket} and hand ${hand}`,
          actual.active === expected.active &&
            actual.steady === expected.steady &&
            actual.released === expected.released &&
            Object.is(actual.since, expected.since) &&
            actual.places.active === expected.places.active &&
            actual.places.steady === expected.places.steady &&
            actual.places.released === expected.places.released,
        );
      }

  const { state } = await standingPerformanceState([PROP]);
  const count: number = 128;
  let timingReads: number = 0;
  const grips: Grip[] = Array.from(
    { length: count },
    (_, i): Grip => ({
      subject: ACTOR,
      side: "right",
      get start(): number {
        ++timingReads;
        return 2 * i;
      },
      get end(): number {
        ++timingReads;
        return 2 * i + 1;
      },
      offset: translation(0),
      hand: translation,
    }),
  );
  const start: number = 2 * count;
  const end: number = start + 1;
  grips.push(
    {
      subject: ACTOR,
      side: "left",
      start,
      end,
      offset: translation(1),
      hand: (t): IAutoMovieRigidTransform => translation(t - 1),
    },
    {
      subject: ACTOR,
      side: "right",
      start,
      end,
      offset: translation(-1),
      hand: (t): IAutoMovieRigidTransform => translation(2 * t + 1),
    },
  );
  const { frame } = prepareHumanPropFrame(state, state.props[0]!, grips, []);
  TestValidator.predicate(
    "disjoint preparation reads endpoints linearly",
    timingReads <= 8 * count,
  );
  const samples: readonly (readonly [number, number])[] = [
    [end + 0.5, 1.5 * end],
    [2.5, 2.5],
    [start, start - 1],
    [15.25, 15],
    [start + 0.5, 1.5 * (start + 0.5)],
    [end, 1.5 * end],
    [2.5, 2.5],
  ];
  timingReads = 0;
  for (const [t, expected] of samples)
    TestValidator.predicate(
      `prop X at ${t} s`,
      nclose(frame(t).position.x, expected, EPSILON),
    );
  TestValidator.predicate(
    "each shuffled frame checks only nearby endpoints",
    timingReads <= 2 * samples.length,
  );
  await verifyDisplayedCustody();
}

/** Check the displayed prop through separated holds, including a two-hand hold. */
async function verifyDisplayedCustody(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const duration: number = 8;
  const speed: number = 0.05;
  const windows = [
    [1, 2, "rightHand"],
    [3, 4, "rightHand"],
    [3, 4, "leftHand"],
    [5, 6, "leftHand"],
    [7, 7.5, "rightHand"],
  ] as const;
  const contacts: IAutoMovieMotionHumanPreparedContact[] = windows.map(
    ([start, end, part]): IAutoMovieMotionHumanPreparedContact => ({
      kind: "grip",
      part,
      start: start / duration,
      end: end / duration,
      support: {
        kind: "prop",
        subject: PROP.subject,
        followDisplayedHand: true,
      },
    }),
  );
  const film = new AutoMovieMotionHumanPerformance({
    seed: "ordinary-prop-custody-index",
    performers: [
      {
        subject: ACTOR,
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    props: [PROP],
    composition: AutoMovieMotionHumanChain.subject(ACTOR).play({
      name: "carry-case",
      params: {},
      template(context): IAutoMovieMotionHumanPrepared {
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "carry", length: duration, fixed: true }],
        });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base: {
            ...AutoMovieMotionHumanBase.entered(context, { phases }),
            contacts,
            tracks: [
              {
                type: "posture",
                name: "translate",
                slot: 0,
                start: 0,
                end: duration,
                over: false,
                channels: ["root"],
                driven: ["root"],
                read(t): IAutoMovieMotionHumanPosture {
                  const entry: IAutoMovieMotionHumanPosture =
                    context.entry.posture;
                  return { ...entry, root: { ...entry.root, x: speed * t } };
                },
              },
            ],
          },
          parts: [],
        });
      },
    }).node,
  });
  const read = film.prop(PROP.subject);
  const samples: readonly (readonly [number, number])[] = [
    [0.5, 0],
    [1, 0],
    [1.5, 0.5],
    [2, 1],
    [2.5, 1],
    [3, 1],
    [3.5, 1.5],
    [4, 2],
    [4.5, 2],
    [5.5, 2.5],
    [6.5, 3],
    [7.25, 3.25],
    [7.75, 3.5],
  ];
  for (const [t, carriedSeconds] of [...samples, ...[...samples].reverse()]) {
    const actual: IAutoMovieRigidTransform = read(t);
    TestValidator.predicate(
      `the case has travelled for ${carriedSeconds} s at ${t} s`,
      vclose(
        actual.position,
        { ...PROP.frame.position, x: speed * carriedSeconds },
        EPSILON,
      ) &&
        qclose(actual.rotation, PROP.frame.rotation, EPSILON),
    );
  }
}

function translation(x: number): IAutoMovieRigidTransform {
  return { position: { x, y: 0, z: 0 }, rotation: PROP.frame.rotation };
}
