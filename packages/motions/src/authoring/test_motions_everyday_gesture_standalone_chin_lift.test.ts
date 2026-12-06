import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGesture,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ZERO } from "../internal/reference-frames/ZERO";

/**
 * A standalone chin lift keeps the stance and hands off its open foot goals.
 *
 * Scenarios:
 *
 * 1. On the floor and on a translating, rolling deck, cut from the settled
 *    stance into the gesture without a blend. Sample the gesture at its rise,
 *    hold and terminal times. Compare a prepared Stand driven by the same
 *    head envelope and passive stance joints.
 * 2. Cut exactly at retraction. Read both entries and the new action's head,
 *    and check the outgoing plants and the held cup on the live path.
 * 3. Bind a clock with both transports collapsed and read its raised head
 *    at the coincident opening and terminal cues.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two supports, head witnesses, exact cut and collapsed transports.
 * @evidence contracts/development/testing.md#behavioral-verification Places the public gesture and a public Stand command with the same head envelope, then reads the active pose, outgoing terminal sample and following action's entry.
 * @evidence contracts/development/testing.md#independent-expectations Flash and Hogan's minimum-jerk polynomial gives a quarter-rise share of 53/512. The support translates at 0.12 m/s and rolls at 2 degrees per second. A planted point stays fixed in its support frame.
 */
export async function test_motions_everyday_gesture_standalone_chin_lift(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const actor: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body,
    at: ZERO,
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const deck: IAutoMovieMotionHumanProp = {
    subject: "deck",
    frame: deckFrame(0),
    points: {},
    motion: deckFrame,
  };
  checkStance(actor);
  checkStance(actor, deck);
  checkCollapsed(body);
}

const ORIGIN: number = 0.5;
const PREFIX_CUT: number = 0.5;
const EXTENSION: number = -15;
const HOLD: number = 0.25;
const RETRACT: number = 0.3 + 0.8 + HOLD;
const CUT: number = ORIGIN + RETRACT;
const EPS: number = 1e-6;
const CLOCK_EPS: number = 1e-12;

type GestureContext = IAutoMovieMotionHumanActionContext<
  IAutoMovieMotionHumanGesture.IParams
>;

/* Observe the authored and displayed pose on each side of the retraction cut. */
function checkStance(
  actor: IAutoMovieMotionHumanPerformer,
  deck?: IAutoMovieMotionHumanProp,
): void {
  const basis: string = deck?.subject ?? "ground";
  const live: AutoMovieMotionHumanPerformance = take(
    actor,
    AutoMovieMotionHumanEveryday.gesture,
    deck,
  );
  const keyed: AutoMovieMotionHumanPerformance = take(actor, keyedLift, deck);
  const [, outgoing, incoming]: readonly IAutoMovieMotionHumanSegment[] =
    live.segments(actor.subject);
  const [, native, next]: readonly IAutoMovieMotionHumanSegment[] =
    keyed.segments(actor.subject);
  const readLive: (t: number) => IAutoMoviePose = live.pose(actor.subject);
  const readKeyed: (t: number) => IAutoMoviePose = keyed.pose(actor.subject);
  const neutral: number = actor.body.upright.joints.head?.[0] ?? 0;
  for (const [local, share] of [
    [0.075, 53 / 512],
    [0.3, 1],
    [1.1, 1],
    [0, 0],
    [0.075, 53 / 512],
  ] as const) {
    const expected: number = neutral + EXTENSION * share;
    const liveHead: number = head(readLive(ORIGIN + local));
    const keyedHead: number = head(readKeyed(ORIGIN + local));
    TestValidator.predicate(
      `${basis} head at ${local} s: expected ${expected} degrees, gesture ${liveHead}, keyed ${keyedHead}`,
      nclose(liveHead, expected, EPS) && nclose(keyedHead, expected, EPS),
    );
  }
  const end: number = RETRACT + 0.3;
  const liveEnd: IAutoMovieMotionHumanPosture = terminal(
    actor.body,
    outgoing!,
    [],
  );
  const nativeEnd: IAutoMovieMotionHumanPosture = terminal(
    actor.body,
    native!,
    deck === undefined
      ? []
      : [
          {
            transform: deckFrame(ORIGIN + end),
            velocity: ZERO,
            angularVelocity: ZERO,
            acceleration: ZERO,
          },
        ],
  );
  TestValidator.predicate(
    `${basis} exact returned head at the authored end`,
    nclose(outgoing!.motion.end, end, CLOCK_EPS) &&
      nclose(native!.motion.end, end, CLOCK_EPS) &&
      nclose(liveEnd.joints.head![0], neutral, EPS) &&
      nclose(nativeEnd.joints.head![0], neutral, EPS),
  );

  const entry: IAutoMovieMotionHumanEntryState = incoming!.context.entry;
  const keyedEntry: IAutoMovieMotionHumanEntryState = next!.context.entry;
  TestValidator.predicate(
    `${basis} exact cut leaves the next action at the raised head`,
    nclose(outgoing!.offset, ORIGIN, CLOCK_EPS) &&
      nclose(entry.time, CUT, CLOCK_EPS) &&
      nclose(outgoing!.end, CUT, CLOCK_EPS) &&
      nclose(keyedEntry.time, CUT, CLOCK_EPS) &&
      nclose(entry.posture.joints.head![0], neutral + EXTENSION, EPS) &&
      nclose(head(entry.pose), neutral + EXTENSION, EPS) &&
      nclose(head(readLive(CUT + 1e-5)), neutral + EXTENSION, EPS) &&
      nclose(head(keyedEntry.pose), neutral + EXTENSION, EPS) &&
      nclose(head(readKeyed(CUT + 1e-5)), neutral + EXTENSION, EPS),
  );
  TestValidator.predicate(
    `${basis} live Stand hands on open foot targets and custody`,
    entry.holds.left === "cup" &&
      entry.feet.left.planted &&
      entry.feet.right.planted &&
      entry.posture.limbs.leftLeg !== undefined &&
      entry.posture.limbs.rightLeg !== undefined &&
      entry.supports.length === 2 &&
      entry.supports.every(({ support }): boolean =>
        deck === undefined
          ? support.kind === "ground"
          : support.kind === "prop" && support.subject === basis,
      ),
  );
  TestValidator.predicate(
    `${basis} keyed Stand enters with closed leg joints`,
    keyedEntry.posture.limbs.leftLeg === undefined &&
      keyedEntry.posture.limbs.rightLeg === undefined,
  );
  const settled: number = ORIGIN + 0.75;
  const bones: IAutoMovieResolvedBones = live.bones(actor.subject)(settled);
  const local: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.prepareLocalPoint(deckFrame(settled));
  const point: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.preparePoint(deckFrame(CUT));
  for (const side of ["left", "right"] as const) {
    const index: number = AutoMovieEngineBoneIndex[`${side}Foot`];
    const world: IAutoMovieVector3 = bones[index]!.worldPosition;
    TestValidator.predicate(
      `${basis} ${side} foot stays on its material support through the cut`,
      vclose(
        entry.feet[side].ankle,
        deck === undefined ? world : point(local(world)),
        AutoMovieEngineFilmTolerance.SLIP,
      ),
    );
  }
  if (deck !== undefined)
    TestValidator.predicate(
      "the live root stays upright while the keyed root takes the deck roll",
      nclose(entry.posture.roll, 0, EPS) &&
        nclose(liveEnd.roll, 0, EPS) &&
        nclose(keyedEntry.posture.roll, 2 * RETRACT, EPS) &&
        nclose(nativeEnd.roll, 2 * end, EPS) &&
        qclose(
          readLive(settled).root!.rotation,
          AutoMovieEngineQuaternion.identity(),
          EPS,
        ) &&
        qclose(
          readKeyed(settled).root!.rotation,
          deckFrame(settled).rotation,
          EPS,
        ),
    );
}

/* Place the same stance, gesture clock and successor in each take. */
function take(
  actor: IAutoMovieMotionHumanPerformer,
  gesture: (context: GestureContext) => IAutoMovieMotionHumanPrepared,
  deck?: IAutoMovieMotionHumanProp,
): AutoMovieMotionHumanPerformance {
  const cup: IAutoMovieMotionHumanProp = {
    subject: "cup",
    frame: deckFrame(0),
    points: {},
  };
  function prefix(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanPrepared {
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "stance", length: ORIGIN / PREFIX_CUT, fixed: true }],
    });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.stand(context, {
        phases,
        sway: 0,
        ...(deck === undefined ? {} : { on: deck.subject }),
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: { ...base, holds: [{ side: "left", prop: cup.subject, start: 0 }] },
      parts: [],
      // Isolate the head's authored transport from the preceding cut's blend.
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          {
            target: "gesture",
            window: { start: PREFIX_CUT, end: PREFIX_CUT },
            blend: 0,
          },
        ],
      }),
    });
  }
  return new AutoMovieMotionHumanPerformance({
    seed: "standalone-chin-lift",
    performers: [actor],
    props: deck === undefined ? [cup] : [cup, deck],
    composition: AutoMovieMotionHumanChain.subject(actor.subject)
      .play({ name: "stance", template: prefix, params: {} })
      .until({ type: "share", ratio: PREFIX_CUT })
      .play({
        name: "gesture",
        template: gesture,
        params: { kind: "chinLift", hold: HOLD },
      })
      .play({ name: "stand", template: entered, params: {} })
      .sync({ of: "clock", event: "cut" }).node,
    cues: { clock: [{ name: "cut", time: CUT }] },
  });
}

/* The existing public native commands as a candidate stance replacement. */
function keyedLift(context: GestureContext): IAutoMovieMotionHumanPrepared {
  const { phases }: IAutoMovieMotionHumanGesture.IPreparedStroke =
    AutoMovieMotionHumanGesture.prepareStroke(context, context.params);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: passiveJoints(AutoMovieMotionHumanBase.stand(context, { phases })),
    parts: [
      AutoMovieMotionHumanPose.add(context, {
        phases,
        start: "prepare",
        end: "end",
        rise: phases.time("strokeStart"),
        fall: phases.end - phases.time("retract"),
        angles: { head: [EXTENSION, 0, 0] },
      }),
    ],
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "stand", window: "anytime", blend: 0 }],
    }),
  });
}

/* Consume the state handed off by the cut. */
function entered(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPrepared {
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "hold", length: 0.5, fixed: true }],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: passiveJoints(AutoMovieMotionHumanBase.entered(context, { phases })),
    parts: [],
  });
}

/* Keep the test's base joints available to the existing cup hold. */
function passiveJoints(
  part: IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanPreparedPart {
  return {
    ...part,
    tracks: part.tracks.map(
      (track: IAutoMovieMotionHumanPreparedTrack): IAutoMovieMotionHumanPreparedTrack =>
        track.type === "joint" ? { ...track, driven: false } : track,
    ),
  };
}

/* A caller's selected clock can step at entry and stay raised at its end. */
function checkCollapsed(body: IAutoMovieMotionHumanBody): void {
  const context: GestureContext =
    motionActionContext<IAutoMovieMotionHumanGesture.IParams>(body, {
      kind: "chinLift",
    });
  const phases: IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanGesture.Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "prepare", length: 0, fixed: true },
        { name: "strokeStart", length: 0.625, fixed: true },
        { name: "strokeEnd", length: 0, fixed: true },
        { name: "retract", length: 0, fixed: true },
      ],
    });
  const bound: IAutoMovieMotionHumanGesture.IBoundStroke =
    AutoMovieMotionHumanGesture.prepareStroke(context, context.params).bind(
      phases,
    );
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: { ...phases, events: () => [] },
      base: bound.part,
      parts: [],
    });
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const raised: number = (body.upright.joints.head?.[0] ?? 0) + EXTENSION;
  for (const t of [phases.end, 0, 0.25, phases.end])
    TestValidator.predicate(
      `collapsed stance transport keeps the raised head at ${t} s`,
      nclose(
        read(t, [], ["head"], context.entry.posture).joints.head![0],
        raised,
        EPS,
      ),
    );
}

/* The evaluator reads the outgoing motion's natural end even after an early cut. */
function terminal(
  body: IAutoMovieMotionHumanBody,
  segment: IAutoMovieMotionHumanSegment,
  frames: readonly IAutoMovieMotionFrameSample[],
): IAutoMovieMotionHumanPosture {
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, segment.motion);
  return read(
    segment.motion.end,
    frames,
    ["root", "head"],
    segment.context.entry.posture,
  );
}

/* The platform begins moving when the initial stance has settled. */
function deckFrame(t: number): IAutoMovieRigidTransform {
  const local: number = Math.max(0, t - ORIGIN);
  const half: number = (local * Math.PI) / 180;
  return {
    position: { x: 0.12 * local, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) },
  };
}

function head(pose: IAutoMoviePose): number {
  return pose.joints.find(({ bone }) => bone === "head")?.flexion ?? 0;
}
