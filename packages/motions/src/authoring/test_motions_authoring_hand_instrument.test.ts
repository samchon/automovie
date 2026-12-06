import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { ZERO } from "../internal/reference-frames/ZERO";

/**
 * Check the instrument score, fingering and displayed hand contacts.
 *
 * Scenarios:
 * 1. Score measurement assigns notes to hands, digits, strings and frets.
 * 2. Piano playback matches the fingertip, key drive and contact to the score clock.
 * 3. Site fingering keeps each hand's assignments and rejects an unavailable digit.
 * 4. Harp and guitar contacts follow their open and fretted string positions.
 * 5. A chord reaches two separate targets while keeping the digits clear.
 */
export async function test_motions_authoring_hand_instrument(): Promise<void> {
  await checkScoreMeasurement();
  await checkKeyPlayback();
  await checkSiteFingering();
  await checkStringContacts();
  await checkChordClearance();
}

type Instant = "start" | "approach" | "beat" | "lift" | "back" | "end";

/**
 * Measure the pitches, assignment constraints and score duration.
 *
 * Scenarios:
 *
 * 1. A simultaneous pair of keys retains the authored hand and pad, and an
 *    overlapping note receives its own digit.
 * 2. An open-string score binds the MIDI site. Shared guitar pitches select
 *    distinct strings, including fret zero with no stopping digit.
 * 3. A missing site, an unavailable simultaneous digit and a pitch outside
 *    the fretted tuning return typed failures.
 *
 */
async function checkScoreMeasurement(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: REST,
      props: [
        instrument([
          site("key60", ZERO, "button"),
          site("key64", ZERO, "button"),
          site("string69", ZERO, "bar"),
          site("bass", ZERO, "bar"),
          site("treble", ZERO, "bar"),
        ]),
      ],
    },
  );
  const keys = { type: "keys", prop: "instrument", travel: TRAVEL } as const;
  const notes: readonly IAutoMovieMotionHumanHand.IVoiceNote[] = [
    {
      pitch: 60,
      time: 0.125,
      duration: 0.375,
      side: "right",
      digit: "indexPad",
    },
    { pitch: 64, time: 0.125, duration: 0.625, side: "right" },
  ];
  const measured = AutoMovieMotionHumanHand.measureVoice(context, {
    instrument: keys,
    notes,
  });
  TestValidator.predicate("two sustained notes bind distinct right digits and retain the pad",
    measured.success && nclose(measured.duration, 0.625) &&
    measured.notes[0]!.side === "right" && measured.notes[0]!.digit === "indexPad" &&
    measured.notes[0]!.site === "key60" && measured.notes[1]!.site === "key64" &&
    measured.notes[1]!.side === "right" && !measured.notes[1]!.digit!.startsWith("index"),
  );
  const harp = AutoMovieMotionHumanHand.measureVoice(context, {
    instrument: { type: "strings", prop: "instrument" },
    sides: ["left"],
    notes: [{ pitch: 69, time: 0, duration: 0.75 }],
  });
  TestValidator.predicate("an open string uses its MIDI label and an available digit",
    harp.success && harp.notes[0]!.site === "string69" && harp.notes[0]!.side === "left" &&
    harp.notes[0]!.digit !== undefined && harp.notes[0]!.fret === undefined,
  );
  const fretted: IAutoMovieMotionHumanHand.IVoiceInstrument = {
    type: "fretted",
    prop: "instrument",
    sound: "none",
    frets: 12,
    strings: [
      { site: "bass", pitch: 40 },
      { site: "treble", pitch: 45 },
    ],
  };
  const shape = AutoMovieMotionHumanHand.measureVoice(context, {
    instrument: fretted,
    notes: [
      { pitch: 42, time: 0, duration: 0.5, digit: "middleTip" },
      { pitch: 45, time: 0, duration: 0.5 },
    ],
  });
  TestValidator.predicate("the stopped note is two semitones above the bass and the treble stays open",
    shape.success && shape.notes[0]!.site === "bass" && shape.notes[0]!.fret === 2 &&
    shape.notes[0]!.digit === "middleTip" && shape.notes[1]!.site === "treble" &&
    shape.notes[1]!.fret === 0 && shape.notes[1]!.digit === undefined,
  );
  TestValidator.equals(
    "an absent key reports its MIDI site",
    failure(
      AutoMovieMotionHumanHand.measureVoice(context, {
        instrument: keys,
        notes: [{ ...notes[0]!, pitch: 61 }],
      }),
    ),
    ["affordance", "instrument.prop"],
  );
  TestValidator.equals(
    "a tip and pad of the occupied digit cannot overlap",
    failure(
      AutoMovieMotionHumanHand.measureVoice(context, {
        instrument: keys,
        notes: [notes[0]!, { ...notes[1]!, digit: "indexTip" }],
      }),
    ),
    ["reach", "notes[1]"],
  );
  TestValidator.equals(
    "a pitch below all open strings is outside the tuning",
    failure(
      AutoMovieMotionHumanHand.measureVoice(context, {
        instrument: fretted,
        notes: [{ ...notes[0]!, pitch: 39, side: "left" }],
      }),
    ),
    ["parameter", "notes[0].pitch"],
  );
}

/**
 * Play a piano key and read the displayed fingertip through the evaluator.
 *
 * Scenarios:
 *
 * 1. A four-millimetre key is depressed at the authored beat and the
 *    fingertip stays there through its fixed hold. The drive and contact
 *    publish on the same score clock and replay out of order.
 * 2. A score whose note release exceeds the return instant refuses.
 *
 */
async function checkKeyPlayback(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const top: IAutoMovieVector3 = { x: -0.24, y: 1.02, z: 0.34 };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: REST,
      props: [instrument([site("key60", top, "button")])],
    },
  );
  const phases: IAutoMovieMotionHumanPhases<Instant> = clock(context);
  const request = {
    phases,
    start: "start",
    time: "beat",
    end: "back",
    instrument: { type: "keys", prop: "instrument", travel: TRAVEL },
    notes: [
      { pitch: 60, time: 0, duration: 0.5, side: "right", digit: "indexTip" },
    ],
  } as const;
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.voice(
    context,
    request,
  );
  const at: number = phases.time("beat");
  const release: number = at + 0.5;
  const sample: (time: number) => IAutoMoviePose = displayed(
    context,
    phases,
    part,
  );
  const tip = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "right",
    "indexTip",
  );
  const down: IAutoMovieVector3 = { ...top, y: top.y - TRAVEL };
  const approach: number = (phases.time("start") + at) / 2;
  TestValidator.predicate("the displayed tip uses one hover offset at the approach key",
    AutoMovieEngineVector3.distance(
      tip(sample(approach)).point,
      { ...top, y: top.y + 0.015 },
    ) <= CONTACT_BOUND,
  );
  for (const time of [release, at, at + 0.25, at]) {
    TestValidator.predicate(
      `the displayed tip is on the down key at ${time}`,
      AutoMovieEngineVector3.distance(tip(sample(time)).point, down) <= CONTACT_BOUND,
    );
  }
  TestValidator.predicate("the attack, hold and key drive share the score",
    part.events.length === 1 && part.events[0]!.name === "note1" &&
    nclose(part.events[0]!.time, at) && part.contacts.length === 1 &&
    nclose(part.contacts[0]!.start, at / phases.end) &&
    nclose(part.contacts[0]!.end, release / phases.end) &&
    part.drives.length === 1 && part.drives[0]!.articulation === "key60",
  );
  TestValidator.equals(
    "the release cannot overrun the return",
    refusal((): unknown =>
      AutoMovieMotionHumanHand.voice(context, {
        ...request,
        notes: [{ ...request.notes[0], duration: 4 }],
      }),
    ),
    ["parameter", "time"],
  );
}

/**
 * Assign digits independently on each hand's site sequence.
 *
 * Scenarios:
 *
 * 1. Repeated coincident sites cost zero wrist travel with a repeated digit.
 *    A fixed contact pins that digit for its hand, and identical free paths
 *    use the smallest finger.
 * 2. A separate authored hand and pad retain their original input slot.
 * 3. Empty sequences and repeated calls give stable results. A fixed digit
 *    missing from the rig is refused.
 */
async function checkSiteFingering(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const position: IAutoMovieVector3 = { x: -0.16, y: 1.02, z: 0.34 };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: REST,
      offset: 3,
      props: [
        instrument([
          site("one", position, "button"),
          site("two", position, "button"),
        ]),
      ],
    },
  );
  const one = { type: "site", entity: "instrument", site: "one" } as const;
  const two = { type: "site", entity: "instrument", site: "two" } as const;
  const free = { target: one };
  const contacts: readonly IAutoMovieMotionHumanHand.ISiteContact[] = [
    free,
    { target: two, side: "left", digit: "ringPad" },
    { target: two, digit: "indexTip" },
    free,
  ];
  const request = { type: "sites", contacts } as const;
  const expected: readonly IAutoMovieMotionHumanHand.IAssignment[] = [
    { note: 0, side: "right", digit: "indexTip" },
    { note: 1, side: "left", digit: "ringPad" },
    { note: 2, side: "right", digit: "indexTip" },
    { note: 3, side: "right", digit: "indexTip" },
  ];
  TestValidator.equals(
    "the fixed right index minimizes total wrist travel",
    AutoMovieMotionHumanHand.fingering(context, request),
    expected,
  );
  TestValidator.equals(
    "the right and left contacts replay in their input order",
    AutoMovieMotionHumanHand.fingering(context, request),
    expected,
  );
  TestValidator.equals(
    "both coincident free presses take the left thumb",
    AutoMovieMotionHumanHand.fingering(context, {
      type: "sites",
      side: "left",
      contacts: [free, { target: two }],
    }),
    [
      { note: 0, side: "left", digit: "thumbTip" },
      { note: 1, side: "left", digit: "thumbTip" },
    ],
  );
  TestValidator.equals(
    "no contacts produce no assignments",
    AutoMovieMotionHumanHand.fingering(context, { type: "sites", contacts: [] }),
    [],
  );
  const missing: IAutoMovieMotionHumanBody = {
    ...body,
    topology: {
      ...body.topology,
      reachableBones: body.topology.reachableBones.filter(
        (bone) => bone !== "rightIndexProximal",
      ),
    },
  };
  TestValidator.equals(
    "an unavailable authored digit refuses",
    refusal((): unknown =>
      AutoMovieMotionHumanHand.fingering({ ...context, body: missing }, request),
    ),
    ["parameter", "digit"],
  );
}

/**
 * Play the string variants and read their contact positions.
 *
 * Scenarios:
 *
 * 1. A harp pluck touches its named open string on the beat.
 * 2. A stopped string takes its contact halfway between the frets calculated
 *    from its open length. An open guitar string uses the other hand when
 *    plucked or strummed.
 *
 */
async function checkStringContacts(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const right: IAutoMovieVector3 = { x: -0.24, y: 1.02, z: 0.34 };
  const left: IAutoMovieVector3 = { ...right, x: -right.x };
  const length: number = 0.64;
  const fromNut: number = length * (
    (1 - 1 / 2 ** (1 / 12)) + (1 - 1 / 2 ** (2 / 12))
  ) / 2;
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: REST,
      props: [
        instrument([
          site("string69", right, "bar"),
          site(
            "stopped",
            { ...right, x: right.x + length / 2 - fromNut },
            "bar",
          ),
          site("open", { ...left, x: left.x - length / 4 }, "bar"),
        ]),
      ],
    },
  );
  const phases: IAutoMovieMotionHumanPhases<Instant> = clock(context);
  const base = { phases, start: "start", time: "beat", end: "back" } as const;
  const at: number = phases.time("beat");
  const notes: readonly IAutoMovieMotionHumanHand.IVoiceNote[] = [
    { pitch: 69, time: 0, duration: 0.5, side: "right", digit: "indexTip" },
  ];
  const open: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.voice(
    context,
    {
      ...base,
      instrument: { type: "strings", prop: "instrument" },
      notes,
    },
  );
  const rightTip = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "right",
    "indexTip",
  );
  TestValidator.predicate("the plucking tip touches the harp string on the beat",
    AutoMovieEngineVector3.distance(rightTip(displayed(context, phases, open)(at)).point, right) <= CONTACT_BOUND &&
    open.contacts.length === 1 && open.contacts[0]!.start === open.contacts[0]!.end,
  );
  const fret: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.voice(
    context,
    {
      ...base,
      instrument: {
        type: "fretted",
        prop: "instrument",
        frets: 12,
        stop: "right",
        sound: "none",
        strings: [{ site: "stopped", pitch: 40 }],
      },
      notes: [{ ...notes[0]!, pitch: 42 }],
    },
  );
  TestValidator.predicate("the stopping tip reaches the second fret at string depression",
    AutoMovieEngineVector3.distance(
      rightTip(displayed(context, phases, fret)(at)).point,
      { ...right, y: right.y - 0.002 },
    ) <= CONTACT_BOUND && fret.contacts[0]!.region === "indexTipRight",
  );
  const leftTip = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "left",
    "indexTip",
  );
  for (const sound of ["pluck", "strum"] as const) {
    const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.voice(
      context,
      {
        ...base,
        instrument: {
          type: "fretted",
          prop: "instrument",
          frets: 12,
          stop: "right",
          sound,
          strings: [{ site: "open", pitch: 40 }],
        },
        notes: [{ pitch: 40, time: 0, duration: 0.5 }],
      },
    );
    TestValidator.predicate(`the opposite hand's index reaches the open string for ${sound}`,
      AutoMovieEngineVector3.distance(leftTip(displayed(context, phases, part)(at)).point, left) <= CONTACT_BOUND &&
      part.contacts.length === 1 && part.contacts[0]!.region === "indexTipLeft",
    );
  }
}

/**
 * Press two authored chord targets and observe their displayed separation.
 *
 * Scenarios:
 *
 * 1. Two tips press along their distinct surface normals and remain apart
 *    from the top through the shared down and lift keys. Their placed
 *    phalanx capsules remain clear at those keys and between them.
 * 2. Reusing a physical digit and moving a target beyond finger reach refuse.
 *
 */
async function checkChordClearance(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { posture: REST },
  );
  const phases: IAutoMovieMotionHumanPhases<Instant> = clock(context);
  const first = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "left",
    "indexTip",
  );
  const second = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "left",
    "middleTip",
  );
  const top = [first(context.entry.pose), second(context.entry.pose)] as const;
  const travel: number = 0.0005;
  const keys: readonly IAutoMovieMotionHumanHand.IChordKey[] = top.map(
    (frame: IAutoMovieMotionHumanHand.IFrame, index: number): IAutoMovieMotionHumanHand.IChordKey => ({
      digit: index === 0 ? "indexTip" : "middleTip",
      target: {
        type: "world",
        transform: {
          position: frame.point,
          rotation: AutoMovieEngineMath.rotationBetween(
            UP,
            AutoMovieEngineVector3.scale(frame.normal, -1),
          ),
        },
      },
      travel,
    }),
  );
  const request = {
    phases,
    side: "left",
    start: "start",
    time: "beat",
    holdEnd: "lift",
    end: "back",
    keys,
  } as const;
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.chord(
    context,
    request,
  );
  const sample: (time: number) => IAutoMoviePose = displayed(
    context,
    phases,
    part,
  );
  const at: number = phases.time("beat");
  const lift: number = phases.time("lift");
  const restSpread: number = AutoMovieEngineVector3.distance(
    top[0].point,
    top[1].point,
  );
  const clear: (pose: IAutoMoviePose) => boolean = prepareChordClearance(body);
  for (const [time, depth] of [
    [lift, 1],
    [0, 0],
    [at, 1],
    [at / 2, 0.5],
    [at, 1],
  ] as const) {
    const shown: IAutoMoviePose = sample(time);
    const tips: readonly IAutoMovieVector3[] = [
      first(shown).point,
      second(shown).point,
    ];
    TestValidator.predicate(`the fingertips follow their distinct targets at ${time}`,
      tips.every((tip: IAutoMovieVector3, i: number): boolean =>
        AutoMovieEngineVector3.distance(tip, AutoMovieEngineVector3.addScaled(top[i]!.point, top[i]!.normal, travel * depth)) <= CONTACT_BOUND,
      ) && AutoMovieEngineVector3.distance(tips[0]!, tips[1]!) >= restSpread - 2 * travel - 2 * CONTACT_BOUND &&
      clear(shown),
    );
  }
  TestValidator.equals(
    "the same finger cannot press twice",
    refusal((): unknown =>
      AutoMovieMotionHumanHand.chord(context, {
        ...request,
        keys: [keys[0]!, { ...keys[1]!, digit: "indexPad" }],
      }),
    ),
    ["parameter", "keys[1].digit"],
  );
  TestValidator.equals(
    "a chord cannot publish an unreachable target",
    refusal((): unknown =>
      AutoMovieMotionHumanHand.chord(context, {
        ...request,
        keys: [
          keys[0]!,
          {
            ...keys[1]!,
            target: {
              type: "world",
              transform: { ...WORLD, position: { x: 10, y: 2, z: 0 } },
            },
          },
        ],
      }),
    ),
    ["reach", "keys[1].target"],
  );
}

/** Compare placed capsule axes independently of the command's clearance certification. */
function prepareChordClearance(body: IAutoMovieMotionHumanBody): (pose: IAutoMoviePose) => boolean {
  const parts: ICapsule[] = [];
  for (const segment of body.colliders.segments) {
    const digit: string | undefined = /^left(Index|Middle)/.exec(
      segment.bone,
    )?.[1];
    if (digit === undefined) continue;
    const owner = AutoMovieEngineRigidTransform.prepareCompose({
      position: segment.offset,
      rotation: segment.rotation,
    });
    for (const shape of segment.shapes) {
      if (shape.kind !== "capsule") continue;
      const frame = AutoMovieEngineRigidTransform.preparePoint(
        owner(shape.transform),
      );
      parts.push({
        digit,
        bone: segment.bone as AutoMovieHumanoidBone,
        radius: shape.radius,
        first: frame({ x: 0, y: -shape.halfLength, z: 0 }),
        last: frame({ x: 0, y: shape.halfLength, z: 0 }),
      });
    }
  }
  TestValidator.predicate("both played digits have physical capsule geometry",
    parts.some((part: ICapsule): boolean => part.digit === "Index") &&
    parts.some((part: ICapsule): boolean => part.digit === "Middle"),
  );
  const fk = body.poseResolution.prepareBones(
    parts.map((part: ICapsule): AutoMovieHumanoidBone => part.bone),
  );
  return (pose: IAutoMoviePose): boolean => {
    const bones = fk.map(pose);
    const placed: ICapsule[] = parts.map((part: ICapsule): ICapsule => {
      const bone: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[part.bone]]!;
      const frame: IAutoMovieRigidTransform = {
        position: bone.worldPosition,
        rotation: bone.worldRotation,
      };
      const point = AutoMovieEngineRigidTransform.preparePoint(frame);
      return { ...part, first: point(part.first), last: point(part.last) };
    });
    return placed.every((a: ICapsule, index: number): boolean =>
      placed.slice(index + 1).every((b: ICapsule): boolean =>
        a.digit === b.digit ||
        AutoMovieEngineMath.segmentSegmentDistance(a.first, a.last, b.first, b.last) >= a.radius + b.radius - 1e-6,
      ),
    );
  };
}

interface ICapsule {
  digit: string;
  bone: AutoMovieHumanoidBone;
  radius: number;
  first: IAutoMovieVector3;
  last: IAutoMovieVector3;
}

function displayed(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  part: IAutoMovieMotionHumanPreparedPart,
): (time: number) => IAutoMoviePose {
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [part],
  });
  const sample = AutoMovieMotionHumanEvaluator.prepareRead(
    context.body,
    motion,
  );
  const show = AutoMovieMotionHumanPosture.prepareDisplay(
    context.body,
    context.entry.pose,
  );
  const inputs: readonly IAutoMovieMotionFrameSample[] = part.inputs.map(
    (): IAutoMovieMotionFrameSample => ({
      transform: WORLD,
      velocity: ZERO,
      angularVelocity: ZERO,
      acceleration: ZERO,
    }),
  );
  return (time: number): IAutoMoviePose => show(
    sample(time, inputs, undefined, context.entry.posture),
  );
}

function clock(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPhases<Instant> {
  return AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: 1, fixed: true },
      { name: "beat", length: 0.5, fixed: true },
      { name: "lift", length: 0.5, fixed: true },
      { name: "back", length: 0.5, fixed: true },
    ],
  });
}

function site(id: string, translation: IAutoMovieVector3, kind: "button" | "bar"): IAutoMovieAffordance {
  return {
    id,
    kind,
    frame: {
      translation,
      rotation: WORLD.rotation,
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
    ...(kind === "button" ? { travel: TRAVEL } : { length: 0.64 }),
  };
}

function instrument(affordances: readonly IAutoMovieAffordance[]): IAutoMovieMotionHumanProp {
  return {
    subject: "instrument",
    frame: WORLD,
    points: {},
    affordances,
    shapes: [],
    fixed: true,
  };
}

function failure(result: ReturnType<typeof AutoMovieMotionHumanHand.measureVoice>): readonly string[] {
  return result.success ? [] : [result.kind, result.axis];
}

function refusal(call: () => unknown): readonly string[] {
  const error: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    call,
  );
  return error === null ? [] : [error.kind, error.axis];
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const WORLD = {
  position: ZERO,
  rotation: AutoMovieEngineQuaternion.identity(),
};
const TRAVEL: number = 0.004;
const CONTACT_BOUND: number = 0.001;
const REST: IAutoMovieMotionHumanPosture = {
  root: ZERO,
  yaw: 0,
  pitch: 0,
  roll: 0,
  limbs: {},
  joints: {
    leftUpperArm: [35, 22, 0],
    leftLowerArm: [75, 0, 0],
    rightUpperArm: [35, 22, 0],
    rightLowerArm: [75, 0, 0],
  },
};
