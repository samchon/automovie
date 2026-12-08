import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanWorkout,
} from "../index";
import {
  workoutTemplatePlanFixtures,
} from "../internal/test/motions/authoring/workoutTemplatePlanFixtures";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";

/**
 * Pin the four support stations of each staged floor hold.
 *
 * Scenarios:
 *
 * 1. Plank bears on toe tips. Downward dog bears on whole soles.
 * 2. The four windows remain open from entry through the fixed hold.
 * 3. The terminal pose declares a leaning base and admits no cut.
 *
 */
describe("exercise workout template plan floor", () => {
  const { IDENTITY, time } = workoutTemplatePlanFixtures;

  /** Fit the plan at fixed stations taken from the fixture's staged pose. */
  function station(
    bones: IAutoMovieResolvedBones,
    frame: IAutoMovieHumanoidSurfaces.IFrame,
  ): IAutoMovieMotionFrameTargetWorld {
    const placed: IAutoMovieHumanoidSurfaces.IPlaceResult =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(frame)(
        bones[AutoMovieEngineBoneIndex[frame.bone]]!,
      );
    return {
      type: "world",
      transform: {
        position: placed.point,
        rotation: AutoMovieEngineMath.rotationBetween(
          { x: 0, y: 1, z: 0 },
          AutoMovieEngineVector3.scale(placed.normal, -1),
        ),
      },
    };
  }

  test("Pin the four support stations of each staged floor hold", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const rest: ReturnType<typeof AutoMovieMotionHumanPose.prepareRest> =
      AutoMovieMotionHumanPose.prepareRest(context, {
        support: {
          type: "world",
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
        },
      });
    for (const kind of ["plank", "downwardDog"] as const) {
      const plank: boolean = kind === "plank";
      const posture: IAutoMovieMotionHumanPosture = {
        ...entry,
        pitch: plank ? 68 : 140,
        limbs: {},
        joints: {
          leftUpperArm: plank ? [68, 5, 0] : [175, 5, 0],
          rightUpperArm: plank ? [68, 5, 0] : [175, 5, 0],
          leftLowerArm: [5, 0, 0],
          rightLowerArm: [5, 0, 0],
          leftHand: plank ? [-90, 0, 0] : [-50, 0, 0],
          rightHand: plank ? [-90, 0, 0] : [-50, 0, 0],
          leftToes: plank ? [70, 0, 0] : [0, 0, 0],
          rightToes: plank ? [70, 0, 0] : [0, 0, 0],
          leftUpperLeg: plank ? [0, 0, 0] : [105, 0, 0],
          rightUpperLeg: plank ? [0, 0, 0] : [105, 0, 0],
          leftFoot: plank ? [0, 0, 0] : [35, 0, 0],
          rightFoot: plank ? [0, 0, 0] : [35, 0, 0],
        },
      };
      const staged: IAutoMovieMotionHumanActionContext = motionActionContext(
        body,
        {},
        {
          supports: [],
          posture: { ...posture, root: { ...posture.root, y: rest(posture) } },
        },
      );
      const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
        staged.entry.pose,
      );
      const { regions, sockets }: IAutoMovieHumanoidSurfaces.ISurfaces = body.surfaces;
      const params: AutoMovieMotionHumanWorkout.IFloorHold = {
        kind,
        approach: 0.25,
        hold: 2,
        palms: {
          left: station(bones, regions.palmLeft),
          right: station(bones, regions.palmRight),
        },
        feet: {
          left: station(bones, plank ? sockets.toeLeft : sockets.soleLeft),
          right: station(bones, plank ? sockets.toeRight : sockets.soleRight),
        },
      };
      const plan: IAutoMovieMotionHumanPrepared =
        AutoMovieMotionHumanWorkout.floorHold({ ...staged, params });
      assert.ok(nclose(time(plan, "supported"), 0.25) &&
          nclose(time(plan, "held"), 2.25) &&
          nclose(plan.end, 2.25), `${kind} fixed floor hold cue`);
      assert.deepEqual(plan.contacts.map(({ part, kind, socket }) => [
          part,
          kind,
          typeof socket === "object" ? socket.type : socket,
        ]), [
          ["leftHand", "bear", undefined],
          ["rightHand", "bear", undefined],
          ["leftFoot", "plant", plank ? "toe" : "point"],
          ["rightFoot", "plant", plank ? "toe" : "point"],
        ], `${kind} palm and foot modes`);
      assert.ok(plan.contacts.every(
          ({ start, end }) => nclose(start, 0) && nclose(end, 1),
        ), `${kind} supports bear throughout`);
      assert.deepEqual([plan.ends?.kind, plan.interrupts], ["leaning", {}], `${kind} terminal supported pose`);
    }
  });
});

/**
 * Pin the fixed ring hang through both fixture sites.
 *
 * Scenarios:
 *
 * 1. Each hand grips its own ring at 0.5 s and retains it to 1.5 s.
 * 2. The hold and its terminal cut keep both rings under a different film
 *    offset, seed and action tempo.
 * 3. A dead hang uses two sites on the same bar. A zero ring hold refuses.
 *
 */
describe("exercise workout template plan rings", () => {
  const { IDENTITY, time } = workoutTemplatePlanFixtures;

  const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

  test("Pin the fixed ring hang through both fixture sites", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const entry: IAutoMovieMotionHumanPosture = motionActionContext(
      body,
      {},
    ).entry.posture;
    const staged: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        posture: {
          ...entry,
          root: { ...entry.root, y: entry.root.y + 0.2 },
          joints: {
            ...entry.joints,
            leftUpperArm: [170, 0, 0],
            rightUpperArm: [170, 0, 0],
          },
          limbs: {},
        },
        supports: [],
      },
    );
    const props: readonly IAutoMovieMotionHumanProp[] = SIDES.map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanProp => {
        const grip: IAutoMovieAffordance = {
          id: "grip",
          kind: "bar",
          extent: null,
          frame: {
            translation: AutoMovieMotionHumanHandFrame.prepareOfPose(
              body, side, "grip",
            )(staged.entry.pose).point,
            rotation: IDENTITY,
            scale: { x: 1, y: 1, z: 1 },
          },
        };
        return {
          subject: `${side}Ring`,
          fixed: true,
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
          points: {},
          affordances: [grip],
        };
      },
    );
    const params: AutoMovieMotionHumanWorkout.IHang = {
      left: { type: "site", entity: "leftRing", site: "grip" },
      right: { type: "site", entity: "rightRing", site: "grip" },
      approach: 0.5,
      hold: 1,
    };
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IHang> =
      motionActionContext(body, params, {
        pose: staged.entry.pose,
        posture: staged.entry.posture,
        supports: [],
        props,
        offset: 3,
        seed: "rings",
        tempo: 2,
      });
    const plan: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanWorkout.hangRings(context);
    assert.ok(nclose(time(plan, "supported"), 0.5) &&
        nclose(time(plan, "held"), 1.5) &&
        nclose(plan.end, 1.5), "ring events are fixed and action-local");
    assert.deepEqual(plan.decisive, "supported", "the hang begins at supported");
    for (const side of SIDES) {
      const grip = plan.contacts.find(({ part }) => part === `${side}Hand`);
      assert.deepEqual([grip?.kind, grip?.support], ["grip", { kind: "prop", subject: `${side}Ring`, point: "grip" }], `${side} ring grip`);
      assert.ok(grip !== undefined && nclose(grip.start * plan.end, 0.5) &&
          nclose(grip.end * plan.end, 1.5), `${side} ring window`);
    }
    assert.deepEqual(plan.interrupts.any, [
      {
        window: { start: "held", end: 1 },
        kind: "inertialize",
        entry: 0,
        keep: ["grip"],
      },
    ], "terminal cut keeps both grips");
    const bar: IAutoMovieMotionHumanProp = {
      ...props[0]!,
      subject: "bar",
      affordances: props.map(({ subject, affordances }) => ({
        ...affordances![0]!,
        id: subject,
      })),
    };
    const deadHang: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWorkout.deadHang(
      motionActionContext<AutoMovieMotionHumanWorkout.IHang>(
        body,
        {
          ...params,
          left: { type: "site", entity: "bar", site: "leftRing" },
          right: { type: "site", entity: "bar", site: "rightRing" },
        },
        {
          pose: staged.entry.pose,
          posture: staged.entry.posture,
          supports: [],
          props: [bar],
        },
      ),
    );
    assert.deepEqual(deadHang.contacts.filter(({ kind }) => kind === "grip").map(
        ({ support }) => support,
      ), [
        { kind: "prop", subject: "bar", point: "leftRing" },
        { kind: "prop", subject: "bar", point: "rightRing" },
      ], "the dead hang retains two grips on one bar");
    const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanWorkout.hangRings({
          ...context,
          params: { ...params, hold: 0 },
        }),
    );
    assert.deepEqual([refused?.kind, refused?.axis], ["parameter", "hold"], "zero ring hold");
  });
});

describe("exercise beat footwork plan figures", () => {
  /** A figure's clock and which foot bears on each landing. */
  interface IFigure {
    params: AutoMovieMotionHumanWorkout.IDance;
    beats: readonly number[];
    feet: readonly AutoMovieHumanSide[];
    end: number;
  }

  const EPSILON: number = 1e-12;

  /**
   * Pin each solo figure's departures, footfalls and settling cut.
   *
   * Scenarios:
   * 1. Step-touch reverses direction after two beats and the other foot leads.
   * 2. A left-leading box alternates feet through six beats of an uneven score,
   *    including the second departure at 0.875 s.
   * 3. Both figures land on every score cue without moving the exit before the
   *    final landing.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name both figures, the timing sources and the contact and cut behavior.
   * @evidence contracts/development/testing.md#behavioral-verification The public dance template prepares each figure from one standing body and its beat inputs. The plan exposes contact windows, event times and the cut.
   * @evidence contracts/development/testing.md#independent-expectations Each row states its expected beat clock and foot order. The preceding half-beat determines departure independently of the plan.
   */
  test("Pin each solo figure's departures, footfalls and settling cut", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const irregular: readonly number[] = [0.5, 1.25, 1.75, 2.25, 2.75, 3.5];
    const cases: readonly IFigure[] = [
      {
        params: { kind: "stepTouch", count: 4 },
        beats: [0.5, 1, 1.5, 2],
        feet: ["right", "left", "left", "right"],
        end: 2.5,
      },
      {
        params: {
          kind: "boxStep",
          count: 6,
          side: "left",
          lock: { of: "score", mode: "exact" },
        },
        beats: irregular,
        feet: ["left", "right", "left", "right", "left", "right"],
        end: 4.25,
      },
    ];
    for (const { params, beats, feet, end } of cases) {
      const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWorkout.dance(
        {
          ...motionActionContext(body, params, { offset: 10, tempo: 2 }),
          cue: (): readonly IAutoMovieScheduleCue[] =>
            irregular.map(
              (time: number): IAutoMovieScheduleCue => ({
                name: "beat",
                time: 10 + time,
              }),
            ),
        },
      );
      assert.deepStrictEqual(plan.decisive, "beat1", `${params.kind} decisive event`);
      assert.deepStrictEqual(plan.interrupts.stand?.[0]?.window.start, "relax", `${params.kind} cut starts at relax`);
      assert.ok(nclose(plan.end, end, EPSILON), `${params.kind} settles for the last interval`);
      for (const [index, seconds] of beats.entries()) {
        const departure: number = ((beats[index - 1] ?? 0) + seconds) / 2;
        const foot: IAutoMovieMotionHumanPreparedContact["part"] = `${feet[index]!}Foot`;
        assert.ok(plan.contacts.some(({ part, end: until, kind }) =>
            part === foot && kind === "plant" && nclose(until * end, departure, EPSILON),
          ), `${params.kind} foot ${index + 1} leaves on the preceding half-beat`);
        const names: readonly string[] = [
          `beat${index + 1}`,
          `footfall${index + 1}`,
        ];
        assert.ok(names.every((name: string): boolean =>
            nclose(plan.events.find((event) => event.name === name)?.time ?? -1, seconds, EPSILON),
          ) && plan.contacts.some(({ part, start, kind }) =>
            part === foot && kind === "plant" && nclose(start * end, seconds, EPSILON),
          ), `${params.kind} landing ${index + 1} has its beat, footfall and bearing window`);
      }
    }
  });

  /**
   * Pin the hips of the planted bounce and sway on their beats.
   *
   * Scenarios:
   * 1. A bounce at 120 bpm authored with a 60 mm `dance.bounce` lowers the
   *    hips 60 mm on each half-second beat and raises them back to standing
   *    height at each lead-in between beats, the hips never travelling over
   *    the floor.
   * 2. A sway authored with a 70 mm `dance.sway` carries the hips 70 mm to the
   *    right on the first beat, to the left on the second and so on, upright
   *    over the feet at each lead-in.
   * 3. In both, each foot bears one plant from entry to the end, and the plan
   *    reports the authored excursion as the default it used.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each figure's hip travel, its timing, the planted feet and the reported default.
   * @evidence contracts/development/testing.md#behavioral-verification The public dance template prepares each figure under an authored override and the evaluator reads its displayed hips.
   * @evidence contracts/development/testing.md#independent-expectations The expected depths, sides and beat seconds follow from the tempo and the authored excursions, which differ from the table's defaults, not from the plan.
   */
  test("Pin the hips of the planted bounce and sway on their beats", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const TOLERANCE: number = 0.002;
    const EXCURSION: Readonly<Record<"bounce" | "sway", number>> = { bounce: 0.06, sway: 0.07 };
    const beats: readonly number[] = [0.5, 1, 1.5, 2];
    for (const kind of ["bounce", "sway"] as const) {
      const authored: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IDance> =
        motionActionContext(body, { kind, count: beats.length }, { tempo: 2 });
      const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IDance> = {
        ...AutoMovieMotionHumanAuthoring.over(authored, [
          AutoMovieMotionHumanDefaults.override(authored, {
            overrides: [{ key: `dance.${kind}`, value: EXCURSION[kind], citation: "dance fixture" }],
          }),
        ]),
        params: authored.params,
      };
      const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWorkout.dance(context);
      assert.ok(plan.defaults.some(({ key, value, overridden }) =>
          key === `dance.${kind}` && value === EXCURSION[kind] && overridden,
        ), `${kind} reports the authored dance.${kind} it used`);
      const entry: IAutoMovieMotionHumanPosture = authored.entry.posture;
      const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
        AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
      function hips(t: number): IAutoMovieMotionHumanPosture["root"] {
        return read(t, [], undefined, entry).root;
      }
      for (const foot of ["leftFoot", "rightFoot"] as const)
        assert.ok(plan.contacts.filter(({ part }) => part === foot).length === 1 &&
            plan.contacts.some(({ part, kind: contact, start, end }) =>
              part === foot && contact === "plant" && nclose(start, 0) && nclose(end, 1),
            ), `${kind} keeps the ${foot} planted throughout`);
      for (const [index, beat] of beats.entries()) {
        const lead: number = beat - 0.25;
        const down: IAutoMovieMotionHumanPosture["root"] = hips(beat);
        const up: IAutoMovieMotionHumanPosture["root"] = hips(lead);
        assert.ok(nclose(up.y, entry.root.y, TOLERANCE) &&
            nclose(up.x, entry.root.x, TOLERANCE) &&
            nclose(up.z, entry.root.z, TOLERANCE), `${kind} is upright over the feet at lead-in ${index + 1}: hips ${JSON.stringify(up)} against ${JSON.stringify(entry.root)}`);
        // The performer faces +Z, so their left is +X; the right leads.
        const across: number = kind === "sway" ? (index % 2 === 0 ? -1 : 1) * EXCURSION.sway : 0;
        const drop: number = EXCURSION.bounce;
        assert.ok(nclose(down.x - entry.root.x, across, TOLERANCE) &&
            nclose(down.z, entry.root.z, TOLERANCE), `${kind} beat ${index + 1} carries the hips ${across} m across: hips ${JSON.stringify(down)} against ${JSON.stringify(entry.root)}`);
        if (kind === "bounce")
          assert.ok(nclose(entry.root.y - down.y, drop, TOLERANCE), `bounce beat ${index + 1} lowers the hips ${drop} m, not ${entry.root.y - down.y} m`);
      }
    }
  });
});

describe("exercise workout template plan standing", () => {
  const { IDENTITY, time } = workoutTemplatePlanFixtures;

  /** One repetition's first arrival, release and ending in local seconds. */
  const ROWS: readonly (readonly [
    kind: AutoMovieMotionHumanWorkout.Standing,
    arrival: string,
    when: number,
    release: number,
    end: number,
  ])[] = [
    ["arabesque", "reachEnd1", 1.5, 4.5, 6],
    ["armCircles", "front1", 0.65, 1.7, 2],
    ["backSquat", "bottom1", 2.6, 3.8, 4.6],
    ["bentOverRow", "top1", 1.7, 2.9, 3.7],
    ["calfRaise", "top1", 0.6, 1.7, 1.7],
    ["chestStretch", "reachEnd1", 1.5, 21.5, 23],
    ["chestTrap", "contact1", 0.3, 0.9, 0.9],
    ["closedHold", "reachEnd1", 1, 6, 7],
    ["curl", "top1", 1.7, 2.9, 3.7],
    ["deadlift", "bottom1", 1.5, 2.7, 2.7],
    ["frontRaise", "top1", 1.7, 2.9, 3.7],
    ["frontSquat", "bottom1", 2.6, 3.8, 4.6],
    ["gobletSquat", "bottom1", 2.6, 3.8, 4.6],
    ["goodMorning", "bottom1", 2.6, 3.8, 4.6],
    ["header", "contact1", 0.42, 0.72, 0.72],
    ["kettlebellSwing", "float1", 1.2, 1.7, 2.5],
    ["lateralRaise", "top1", 1.7, 2.9, 3.7],
    ["legSwings", "front1", 0.4, 1.3, 1.3],
    ["lowBlock", "blocked1", 0.6, 1.2, 1.6],
    ["overheadPress", "lockout1", 1.8, 2.8, 3.6],
    ["powerClean", "extension1", 1.45, 4.55, 5.55],
    ["risingBlock", "blocked1", 0.6, 1.2, 1.6],
    ["romanianDeadlift", "bottom1", 2.6, 3.8, 4.6],
    ["shrug", "top1", 1.4, 2.2, 3],
    ["streetRock", "up1", 0.75, 1, 1.5],
    ["thighTrap", "contact1", 0.3, 0.9, 0.9],
    ["tricepsExtension", "lockout1", 1.7, 2.9, 3.7],
    ["tricepsStretch", "reachEnd1", 1.5, 21.5, 23],
  ];

  /**
   * Pin the sequence of the standing workout's authored cues and supports.
   *
   * Scenarios:
   *
   * 1. Every row has its own first arrival and the expected release and end
   *    seconds for one repetition. The single-leg rows bear on the left foot.
   * 2. Two curls number their own cues and retain the right-hand load.
   *    Reading the first flexion after the second replays the same key.
   * 3. A chest stretch keeps a fixed hold when the action tempo changes.
   *    Staying on the last pose removes the release phase.
   * 4. Zero and fractional counts, a negative hold and an absent grip refuse.
   * 5. A calf raise pivots about the balls of both feet. The unloaded clean
   *    has separate extension, catch and rack cues.
   *
   */
  test("Pin the sequence of the standing workout's authored cues and supports", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const [kind, arrival, when, release, end] of ROWS) {
      const plan: IAutoMovieMotionHumanPrepared =
        AutoMovieMotionHumanWorkout.workout(
          motionActionContext(body, { kind, count: 1 }),
        );
      assert.ok(nclose(time(plan, arrival), when) &&
          nclose(time(plan, "release"), release) &&
          nclose(time(plan, "relax"), end) &&
          nclose(plan.end, end), `${kind} authored seconds`);
      assert.deepStrictEqual(plan.contacts.filter(({ kind }) => kind === "plant").map(
          ({ part }) => part,
        ), kind === "arabesque" || kind === "legSwings" || kind === "thighTrap"
          ? ["leftFoot"]
          : ["leftFoot", "rightFoot"], `${kind} planted feet`);
      assert.ok(plan.contacts
          .filter(({ kind }) => kind === "plant")
          .every(({ start, end }) => nclose(start, 0) && nclose(end, 1)), `${kind} support lasts the exercise`);
    }

    const calf: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWorkout.workout(
      motionActionContext(body, { kind: "calfRaise", count: 1 }),
    );
    assert.deepStrictEqual(calf.contacts.filter(({ kind }) => kind === "plant").map(
        ({ socket }) => socket,
      ), ["ball", "ball"], "the heel lift keeps the two ball contacts");
    const clean: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWorkout.workout(
      motionActionContext(body, { kind: "powerClean", count: 1 }),
    );
    for (const [cue, seconds] of [
      ["extension1", 1.45], ["catch1", 1.75], ["rack1", 2.75], ["start1", 4.25],
    ] as const)
      assert.ok(nclose(time(clean, cue), seconds), `${cue} at its original stage`);
    assert.deepStrictEqual(clean.holds, [], "the clean names no held equipment");

    const mountain: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWorkout.mountainPose(
      motionActionContext(body, { sway: 0 }, { tempo: 2, offset: 5 }),
    );
    assert.ok(nclose(mountain.end, 10), "mountain keeps its ten-second stand");
    assert.deepStrictEqual(mountain.events.map(({ name }) => name), ["settled"], "mountain keeps the stand's cue");

    const dumbbell: IAutoMovieMotionHumanProp = {
      subject: "dumbbell",
      fixed: false,
      frame: { position: { x: 0.3, y: 0.8, z: 0 }, rotation: IDENTITY },
      points: {},
    };
    const loaded: AutoMovieMotionHumanWorkout.ILoaded = {
      kind: "curl",
      count: 2,
      load: { prop: dumbbell.subject, hand: "right" },
    };
    const curlContext: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.ILoaded> =
      motionActionContext(body, loaded, {
        props: [dumbbell],
        holds: { right: dumbbell.subject },
      });
    const curl: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanWorkout.workout(curlContext);
    assert.deepStrictEqual(curl.events.map(({ name }) => name), [
        "enter",
        "curl1",
        "top1",
        "lower1",
        "down1",
        "curl2",
        "top2",
        "lower2",
        "down2",
        "release",
        "relax",
      ], "the second curl repeats the authored cue order");
    assert.ok(curl.contacts.some(({ part, kind, support, start, end }) =>
        part === "rightHand" && kind === "grip" && support.kind === "prop" &&
        support.subject === dumbbell.subject && nclose(start, 0) && nclose(end, 1),
      ), "the named load remains with the right hand");
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, curl);
    const first: IAutoMovieMotionHumanPosture =
      read(1.7, [], ["rightArm"], curlContext.entry.posture);
    read(3.8, [], ["rightArm"], curlContext.entry.posture);
    const replay: IAutoMovieMotionHumanPosture =
      read(1.7, [], ["rightArm"], curlContext.entry.posture);
    assert.ok(nclose(first.joints.rightLowerArm?.[0] ?? -1, 140) &&
        nclose(replay.joints.rightLowerArm?.[0] ?? -1, 140), "the first curl replays its authored 140 degree elbow flexion");
    const stretch: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanWorkout.workout(
        motionActionContext(
          body,
          { kind: "chestStretch", hold: 2, stay: true },
          {
            offset: 10,
            tempo: 2,
            seed: "other",
          },
        ),
      );
    assert.ok(nclose(time(stretch, "reachEnd1"), 3) &&
        nclose(stretch.end, 5) &&
        !stretch.events.some(({ name }) => name === "release"), "tempo doubles entry time and leaves the hold at two seconds");

    for (const [params, kind, axis] of [
      [{ kind: "curl", count: 0 }, "parameter", "count"],
      [{ kind: "curl", count: 1.5 }, "parameter", "count"],
      [{ kind: "chestStretch", hold: -0.01 }, "parameter", "hold"],
      [loaded, "affordance", "prop"],
    ] as const) {
      const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
        AutoMovieMotionHumanRefusal,
        () =>
          AutoMovieMotionHumanWorkout.workout(motionActionContext(body, params)),
      );
      assert.deepStrictEqual([refusal?.kind, refusal?.axis], [kind, axis], `${axis} refusal`);
    }
  });
});
