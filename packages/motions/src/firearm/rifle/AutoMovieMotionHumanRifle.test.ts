import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";
import { nclose } from "@automovie/config";
import {
  AutoMovieArchetypeHandgun,
  AutoMovieArchetypeStagePercussionRifle,
} from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
} from "../../index";
import { humanFixtureBody } from "../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../internal/test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanRifle } from "./AutoMovieMotionHumanRifle";

/** Seconds agreement tolerance for authored vs planned cues. */
const SECONDS: number = 1e-6;

/** Target mark 10 m downrange at standing shoulder height. */
const MARK: IAutoMovieVector3 = { x: 0, y: 1.45, z: 10 };

/** Downrange point target. */
const DOWNRANGE: IAutoMovieMotionTarget = {
  kind: "point",
  at: MARK,
  frame: "world",
};

/** Read a named event second from a prepared plan, or -1 if absent. */
function at(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  return plan.events.find((event) => event.name === name)?.time ?? -1;
}

/**
 * Natural anatomical trigger-hand offset placing `grip` (`(0, -0.03, 0.315)`)
 * in the hand's grip frame with the barrel continuing along the forearm (`-X`
 * for right hand, `+X` for left hand) and top `+Y` toward thumb `+Z`.
 */
function gripOffset(side: AutoMovieHumanSide): IAutoMovieRigidTransform {
  return side === "right"
    ? {
        position: { x: 0.315, y: 0, z: 0.03 },
        rotation: { x: 0.5, y: -0.5, z: -0.5, w: 0.5 },
      }
    : {
        position: { x: -0.315, y: 0, z: 0.03 },
        rotation: { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
      };
}

/** Support-hand offset cradling the fore-stock balance point (`(0, -0.02, 0.455)`). */
function foreEndOffset(side: AutoMovieHumanSide): IAutoMovieRigidTransform {
  return side === "left"
    ? {
        position: { x: 0, y: -0.02, z: -0.455 },
        rotation: { x: 0, y: 0, z: 1, w: 0 },
      }
    : {
        position: { x: 0, y: -0.02, z: -0.455 },
        rotation: { x: 0, y: 0, z: 1, w: 0 },
      };
}

let BODY_M: IAutoMovieMotionHumanBody;
let BODY_F: IAutoMovieMotionHumanBody;

beforeAll(async (): Promise<void> => {
  BODY_M = await humanFixtureBody("m-average");
  BODY_F = await humanFixtureBody("f-average");
});

/** Build a standing soldier holding a stage percussion rifle in `hand`. */
function rifleman<P extends object>(
  params: P,
  options: {
    bodyName?: "m-average" | "f-average";
    hand?: AutoMovieHumanSide;
    bothHands?: boolean;
    seed?: string;
    subject?: string;
  } = {},
): IAutoMovieMotionHumanActionContext<P> {
  const body: IAutoMovieMotionHumanBody =
    options.bodyName === "f-average" ? BODY_F : BODY_M;
  const hand: AutoMovieHumanSide = options.hand ?? "right";
  const other: AutoMovieHumanSide = hand === "right" ? "left" : "right";
  const rifle: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "rifle",
    AutoMovieArchetypeStagePercussionRifle.create(),
    { at: { x: -0.2, y: 1.0, z: 0.25 }, yaw: 0, fixed: false },
  );
  const holds: Partial<Record<AutoMovieHumanSide, string>> = options.bothHands
    ? { [hand]: rifle.subject, [other]: rifle.subject }
    : { [hand]: rifle.subject };
  const carried: Partial<Record<AutoMovieHumanSide, IAutoMovieRigidTransform>> =
    options.bothHands
      ? { [hand]: gripOffset(hand), [other]: foreEndOffset(other) }
      : { [hand]: gripOffset(hand) };
  return motionActionContext(body, params, {
    props: [rifle],
    holds,
    carried,
    ...(options.seed === undefined ? {} : { seed: options.seed }),
    ...(options.subject === undefined ? {} : { subject: options.subject }),
  });
}

/** Sample resolved world bones of a prepared plan at action second `t`. */
function sampler(
  context: IAutoMovieMotionHumanActionContext,
  plan: IAutoMovieMotionHumanPrepared,
): (t: number) => IAutoMovieResolvedBones {
  const read = AutoMovieMotionHumanEvaluator.prepareRead(context.body, plan);
  const display = motionActionContext.prepareDisplay(context.body);
  return (t: number): IAutoMovieResolvedBones =>
    display(read(t, [], undefined, context.entry.posture)).bones;
}

/** Copy a resolved bone's world position. */
function joint(
  bones: IAutoMovieResolvedBones,
  bone: AutoMovieHumanoidBone,
): IAutoMovieVector3 {
  const { x, y, z } = bones[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
  return { x, y, z };
}

/** Compute the rifle's world butt and muzzle points from the holding hand's actual entry offset. */
function prepareRifleLine(
  context: IAutoMovieMotionHumanActionContext,
  hand: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => {
  butt: IAutoMovieVector3;
  muzzle: IAutoMovieVector3;
  elevationDeg: number;
} {
  const entryGrip = AutoMovieMotionHumanObject.prepareGrip(context.body, {
    side: hand,
  });
  const entryBones = context.body.poseResolution.resolveMap(context.entry.pose);
  const entryHandFrame = entryGrip(entryBones);
  const entryPropFrame = context.prop("rifle").frame(context.entry.time);
  const localOffset = AutoMovieMotionHumanObject.prepareClosure(entryHandFrame)(
    entryPropFrame,
  );
  return (bones: IAutoMovieResolvedBones) => {
    const handFrame = entryGrip(bones);
    const riflePos: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      handFrame.position,
      AutoMovieEngineQuaternion.rotateVector(
        handFrame.rotation,
        localOffset.position,
      ),
    );
    const rifleRot = AutoMovieEngineQuaternion.multiply(
      handFrame.rotation,
      localOffset.rotation,
    );
    const butt: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      riflePos,
      AutoMovieEngineQuaternion.rotateVector(rifleRot, { x: 0, y: -0.04, z: 0 }),
    );
    const muzzle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      riflePos,
      AutoMovieEngineQuaternion.rotateVector(rifleRot, { x: 0, y: 0, z: 1.102 }),
    );
    const dir: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(muzzle, butt),
    );
    const elevationDeg: number =
      (Math.asin(Math.max(-1, Math.min(1, dir.y))) * 180) / Math.PI;
    return { butt, muzzle, elevationDeg };
  };
}

describe("AutoMovieMotionHumanRifle two-handed percussion-rifle drill", () => {
  test("makeReady reaches diagonal ready carriage at 0.65 s and engages both hands", () => {
    // Warm up JIT once before measuring steady-state prepare latency.
    requireMotionValue(
      AutoMovieMotionHumanRifle.makeReady(
        rifleman<AutoMovieMotionHumanRifle.IMakeReady>({
          rifle: "rifle",
          target: DOWNRANGE,
        }),
      ),
    );

    for (const bodyName of ["m-average", "f-average"] as const) {
      const context = rifleman<AutoMovieMotionHumanRifle.IMakeReady>(
        { rifle: "rifle", target: DOWNRANGE },
        { bodyName },
      );
      const t0: number = performance.now();
      const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
        AutoMovieMotionHumanRifle.makeReady(context),
      );
      const elapsedMs: number = performance.now() - t0;
      assert.ok(
        elapsedMs < 250,
        `${bodyName} makeReady prepare took ${elapsedMs.toFixed(1)} ms`,
      );
      assert.equal(plan.decisive, "ready");
      assert.ok(
        nclose(at(plan, "ready"), 0.65, SECONDS) &&
          nclose(plan.end, 1.15, SECONDS),
        `${bodyName}: ready at 0.65 s, held 0.5 s to 1.15 s`,
      );
      assert.deepStrictEqual(plan.yields, ["head"]);
      const rightCarry = plan.contacts.find(
        (c) =>
          c.part === "rightHand" &&
          c.kind === "grip" &&
          c.support.kind === "prop" &&
          c.support.subject === "rifle",
      );
      const leftBrace = plan.contacts.find(
        (c) =>
          c.part === "leftHand" &&
          c.kind === "grip" &&
          c.support.kind === "prop" &&
          c.support.subject === "rifle",
      );
      assert.ok(rightCarry !== undefined, `${bodyName}: right hand grips rifle`);
      assert.ok(leftBrace !== undefined, `${bodyName}: left hand braces foreEnd`);
      assert.ok(
        plan.holds.some((h) => h.side === "right" && h.prop === "rifle"),
        `${bodyName}: trigger hand retains custody hold`,
      );
      const readLine = prepareRifleLine(context, "right");
      const bones = sampler(context, plan)(0.9);
      const { elevationDeg } = readLine(bones);
      assert.ok(
        elevationDeg > 15 && elevationDeg < 55,
        `${bodyName}: ready carriage barrel elevated (${elevationDeg.toFixed(1)} deg)`,
      );
    }
  });

  test("presentRifle seats butt at shoulder pocket and lays barrel on target line", () => {
    const context = rifleman<AutoMovieMotionHumanRifle.IPresentRifle>({
      rifle: "rifle",
      target: DOWNRANGE,
      hold: 0.8,
    });
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanRifle.presentRifle(context),
    );
    assert.equal(plan.decisive, "presented");
    assert.ok(
      nclose(at(plan, "presented"), 0.6, SECONDS) &&
        nclose(plan.end, 1.4, SECONDS),
      "presented at 0.6 s, held 0.8 s to 1.4 s",
    );
    const readLine = prepareRifleLine(context, "right");
    const sample = sampler(context, plan);
    const bones = sample(1.0);
    const shoulder = joint(bones, "rightUpperArm");
    const { butt, muzzle, elevationDeg } = readLine(bones);
    const buttToShoulder: number = AutoMovieEngineVector3.distance(butt, shoulder);
    assert.ok(
      buttToShoulder < 0.25,
      `butt seated near right shoulder pocket (${buttToShoulder.toFixed(3)} m)`,
    );
    assert.ok(
      Math.abs(elevationDeg) < 10,
      `presented barrel is level toward mark (${elevationDeg.toFixed(1)} deg)`,
    );
    assert.ok(muzzle.z > butt.z + 0.9, "muzzle points downrange along +Z");

    // O(1) stateless evaluation: forward, reverse, and shuffled reads match identically.
    const tCheck: number = 1.0;
    const forward = joint(sample(tCheck), "rightHand");
    sample(0.1);
    sample(1.35);
    const reversed = joint(sample(tCheck), "rightHand");
    assert.deepStrictEqual(
      forward,
      reversed,
      "time(t) is stateless across shuffled reads",
    );
  });

  test("supports left-handed shooters and two-handed entry holds", () => {
    const leftCtx = rifleman<AutoMovieMotionHumanRifle.IPresentRifle>(
      { rifle: "rifle", hand: "left", target: DOWNRANGE },
      { hand: "left" },
    );
    const leftPlan = requireMotionValue(
      AutoMovieMotionHumanRifle.presentRifle(leftCtx),
    );
    assert.ok(
      leftPlan.holds.some((h) => h.side === "left" && h.prop === "rifle"),
      "left hand carries rifle",
    );
    assert.ok(
      leftPlan.contacts.some(
        (c) => c.part === "rightHand" && c.kind === "grip",
      ),
      "right hand braces foreEnd for left-handed shooter",
    );

    const twoHandCtx = rifleman<AutoMovieMotionHumanRifle.IPresentRifle>(
      { rifle: "rifle", target: DOWNRANGE },
      { bothHands: true },
    );
    const twoHandPlan = requireMotionValue(
      AutoMovieMotionHumanRifle.presentRifle(twoHandCtx),
    );
    assert.ok(
      twoHandPlan.holds.some((h) => h.side === "right" && h.prop === "rifle") &&
        twoHandPlan.holds.some((h) => h.side === "left" && h.prop === "rifle"),
      "both entered holds continue past the act",
    );
  });

  test("fireRifle fires with shouldered recoil and misfireRifle snaps without recoil", () => {
    const fireCtx = rifleman<AutoMovieMotionHumanRifle.IFireRifle>({
      rifle: "rifle",
      target: DOWNRANGE,
      outcome: "fire",
    });
    const shot: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanRifle.fireRifle(fireCtx),
    );
    assert.equal(shot.decisive, "break");
    assert.ok(
      nclose(at(shot, "break"), 0.12, SECONDS) &&
        nclose(at(shot, "risen"), 0.2, SECONDS) &&
        nclose(shot.end, 0.48, SECONDS),
      "break at 0.12 s, risen at 0.20 s, recovered at 0.48 s",
    );
    assert.equal(at(shot, "misfire"), -1, "a fired shot emits no misfire event");
    const fireLine = prepareRifleLine(fireCtx, "right");
    const fireSample = sampler(fireCtx, shot);
    const atBreak = fireLine(fireSample(0.12));
    const atRisen = fireLine(fireSample(0.2));
    const atEnd = fireLine(fireSample(0.48));
    assert.ok(
      atRisen.elevationDeg - atBreak.elevationDeg > 3,
      `muzzle rises in recoil (${(atRisen.elevationDeg - atBreak.elevationDeg).toFixed(1)} deg)`,
    );
    assert.ok(
      Math.abs(atEnd.elevationDeg - atBreak.elevationDeg) < 2,
      "muzzle returns to line of aim by end",
    );

    const misfireCtx = rifleman<AutoMovieMotionHumanRifle.IMisfireRifle>({
      rifle: "rifle",
      target: DOWNRANGE,
    });
    const click: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanRifle.misfireRifle(misfireCtx),
    );
    assert.equal(click.decisive, "misfire");
    assert.ok(
      nclose(at(click, "misfire"), 0.12, SECONDS) &&
        nclose(click.end, 0.48, SECONDS),
      "misfire at 0.12 s, steady through 0.48 s",
    );
    assert.equal(at(click, "break"), -1, "misfire emits no break event");
    assert.equal(at(click, "risen"), -1, "misfire emits no risen event");
    const misfireLine = prepareRifleLine(misfireCtx, "right");
    const misfireSample = sampler(misfireCtx, click);
    const misfireAtClick = misfireLine(misfireSample(0.12));
    const misfireAfter = misfireLine(misfireSample(0.2));
    assert.ok(
      misfireAfter.elevationDeg - misfireAtClick.elevationDeg < 1.5,
      "misfire produces no upward recoil kick",
    );
  });

  test("seeded misfire outcome replays deterministically and respects rate bounds", () => {
    const neverCtx = rifleman<AutoMovieMotionHumanRifle.IFireRifle>(
      { rifle: "rifle", target: DOWNRANGE, outcome: "seeded", misfireRate: 0 },
      { seed: "volley-seed-1" },
    );
    assert.equal(
      requireMotionValue(AutoMovieMotionHumanRifle.fireRifle(neverCtx)).decisive,
      "break",
    );

    const alwaysCtx = rifleman<AutoMovieMotionHumanRifle.IFireRifle>(
      { rifle: "rifle", target: DOWNRANGE, outcome: "seeded", misfireRate: 1 },
      { seed: "volley-seed-1" },
    );
    assert.equal(
      requireMotionValue(AutoMovieMotionHumanRifle.fireRifle(alwaysCtx)).decisive,
      "misfire",
    );

    const outcomesA: (string | undefined)[] = [];
    const outcomesB: (string | undefined)[] = [];
    for (let i: number = 0; i < 12; ++i) {
      const ctxA = rifleman<AutoMovieMotionHumanRifle.IFireRifle>(
        { rifle: "rifle", target: DOWNRANGE, outcome: "seeded", misfireRate: 0.5 },
        { seed: "replay-check", subject: `s${i}` },
      );
      const ctxB = rifleman<AutoMovieMotionHumanRifle.IFireRifle>(
        { rifle: "rifle", target: DOWNRANGE, outcome: "seeded", misfireRate: 0.5 },
        { seed: "replay-check", subject: `s${i}` },
      );
      outcomesA.push(
        requireMotionValue(AutoMovieMotionHumanRifle.fireRifle(ctxA)).decisive,
      );
      outcomesB.push(
        requireMotionValue(AutoMovieMotionHumanRifle.fireRifle(ctxB)).decisive,
      );
    }
    assert.deepStrictEqual(outcomesA, outcomesB, "same seed replays identically");
    assert.ok(
      outcomesA.includes("break") && outcomesA.includes("misfire"),
      "50% rate produces both shots and misfires across the roster",
    );
  });

  test("kneeling front rank can present and fire outward", () => {
    const body = BODY_M;
    const rifle: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "rifle",
      AutoMovieArchetypeStagePercussionRifle.create(),
      { at: { x: -0.2, y: 0.9, z: 0.25 }, yaw: 0, fixed: false },
    );
    const kneelPerf = new AutoMovieMotionHumanPerformance({
      seed: "square-kneel",
      performers: [
        {
          subject: "front",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("front")
        .play({
          name: "kneel",
          template: AutoMovieMotionHumanEveryday.kneel,
          params: { kind: "one", rise: false, hold: 0.5 },
        })
        .node,
    });
    assert.deepStrictEqual(kneelPerf.errors, []);
    const kneeledPosture = kneelPerf.posture("front")(kneelPerf.end);
    const kneeledPose = kneelPerf.pose("front")(kneelPerf.end);
    const kneelTarget: IAutoMovieMotionTarget = {
      kind: "point",
      at: { x: 0, y: 1.0, z: 10 },
      frame: "world",
    };
    const ctx = motionActionContext<AutoMovieMotionHumanRifle.IPresentRifle>(
      body,
      { rifle: "rifle", target: kneelTarget },
      {
        posture: kneeledPosture,
        pose: kneeledPose,
        base: { kind: "kneeling" },
        props: [rifle],
        holds: { right: "rifle" },
        carried: { right: gripOffset("right") },
      },
    );
    const presented = requireMotionValue(
      AutoMovieMotionHumanRifle.presentRifle(ctx),
    );
    assert.equal(presented.decisive, "presented");
    const readLine = prepareRifleLine(ctx, "right");
    const bones = sampler(ctx, presented)(1.0);
    const { butt, muzzle } = readLine(bones);
    assert.ok(
      butt.y < 1.25 && muzzle.z > butt.z + 0.85,
      `kneeling front rank presents outward (butt.y=${butt.y.toFixed(2)} m, dz=${(muzzle.z - butt.z).toFixed(2)} m)`,
    );
  });

  test("prepareVolleyTrack produces 120 BPM drum cadence, drill commands, and exact seeded misfires", () => {
    const soldiers: string[] = Array.from(
      { length: 120 },
      (_unused: unknown, i: number): string => `soldier-${i + 1}`,
    );
    const orders = [
      { word: "halt", time: 4.0, caution: 0.8 },
      { word: "makeReady", time: 5.5, caution: 0.8 },
      { word: "present", time: 7.5, caution: 0.8 },
      { word: "fire", time: 9.5, caution: 0.6 },
    ] as const;

    const trackA = requireMotionValue(
      AutoMovieMotionHumanRifle.prepareVolleyTrack({
        beats: 8,
        orders,
        soldiers,
        misfireCount: 5,
        seed: "waterloo-1815",
      }),
    );
    const trackB = requireMotionValue(
      AutoMovieMotionHumanRifle.prepareVolleyTrack({
        beats: 8,
        orders,
        soldiers,
        misfireCount: 5,
        seed: "waterloo-1815",
      }),
    );
    const trackC = requireMotionValue(
      AutoMovieMotionHumanRifle.prepareVolleyTrack({
        beats: 8,
        orders,
        soldiers,
        misfireCount: 5,
        seed: "austerlitz-1805",
      }),
    );

    const beatsOnly = trackA.drum.filter((c) => c.name === "beat");
    assert.equal(beatsOnly.length, 8);
    assert.ok(nclose(beatsOnly[0]!.time, 0, SECONDS));
    assert.ok(nclose(beatsOnly[1]!.time, 0.5, SECONDS));
    assert.ok(nclose(beatsOnly[7]!.time, 3.5, SECONDS));
    assert.deepStrictEqual(
      trackA.commands.map((c) => c.name),
      [
        "haltCaution",
        "halt",
        "makeReadyCaution",
        "makeReady",
        "presentCaution",
        "present",
        "fireCaution",
        "fire",
      ],
    );
    assert.equal(trackA.misfires.size, 5, "exact five seeded misfires selected");
    assert.deepStrictEqual(
      [...trackA.misfires],
      [...trackB.misfires],
      "same seed selects identical misfires",
    );
    assert.notDeepStrictEqual(
      [...trackA.misfires],
      [...trackC.misfires],
      "different seed selects a different misfire subset",
    );
  });

  test("ensemble command-track latency chains makeReady -> presentRifle -> fireRifle cleanly", () => {
    const body = BODY_M;
    const volley = requireMotionValue(
      AutoMovieMotionHumanRifle.prepareVolleyTrack({
        beats: 4,
        orders: [
          { word: "makeReady", time: 1.0, caution: 0.4 },
          { word: "present", time: 2.8, caution: 0.4 },
          { word: "fire", time: 4.6, caution: 0.4 },
        ],
        soldiers: ["elite-1", "militia-1"],
        misfireCount: 1,
        seed: "ensemble-test",
      }),
    );

    const rifleProps: IAutoMovieMotionHumanProp[] = [
      {
        ...AutoMovieMotionHumanObject.prop(
          "rifle-e",
          AutoMovieArchetypeStagePercussionRifle.create({ id: "rifle-e" }),
          { at: { x: 0, y: 0, z: 0 }, yaw: 0, fixed: false },
        ),
        held: { subject: "elite-1", side: "right", site: "grip" },
      },
      {
        ...AutoMovieMotionHumanObject.prop(
          "rifle-m",
          AutoMovieArchetypeStagePercussionRifle.create({ id: "rifle-m" }),
          { at: { x: 0, y: 0, z: 0 }, yaw: 0, fixed: false },
        ),
        held: { subject: "militia-1", side: "right", site: "grip" },
      },
    ];

    const soldierChain = (subject: string, rifle: string) =>
      AutoMovieMotionHumanChain.subject(subject)
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.5 },
        })
        .play({
          name: "makeReady",
          template: AutoMovieMotionHumanRifle.makeReady,
          params: { rifle, target: DOWNRANGE, hold: 0.2 },
        })
        .sync({ of: "officer", event: "makeReady", latency: "reaction" })
        .play({
          name: "presentRifle",
          template: AutoMovieMotionHumanRifle.presentRifle,
          params: { rifle, target: DOWNRANGE, hold: 0.3 },
        })
        .sync({ of: "officer", event: "present", latency: "reaction" })
        .play({
          name: "fireRifle",
          template: AutoMovieMotionHumanRifle.fireRifle,
          params: {
            rifle,
            target: DOWNRANGE,
            outcome: volley.misfires.has(subject) ? "misfire" : "fire",
          },
        })
        .sync({ of: "officer", event: "fire", latency: "reaction" })
        .node;

    const prepared = AutoMovieMotionHumanPerformance.prepare({
      seed: "ensemble-test",
      performers: [
        {
          subject: "elite-1",
          body,
          at: { x: -0.9, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "elite" },
        },
        {
          subject: "militia-1",
          body,
          at: { x: 0.9, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "novice" },
        },
      ],
      props: rifleProps,
      cues: {
        drum: [...volley.drum],
        officer: [...volley.commands],
      },
      composition: {
        type: "parallel",
        parts: [
          soldierChain("elite-1", "rifle-e"),
          soldierChain("militia-1", "rifle-m"),
        ],
      },
    });
    assert.ok(
      prepared.success,
      `ensemble volley prepared cleanly: ${prepared.success ? "" : prepared.errors.map((e) => e.reason).join("; ")}`,
    );
    const entries = prepared.value.schedule.entries;
    const eliteReady = entries.find(
      (e) => e.subject === "elite-1" && e.start >= 1.0,
    );
    const militiaReady = entries.find(
      (e) => e.subject === "militia-1" && e.start >= 1.0,
    );
    assert.ok(eliteReady !== undefined && militiaReady !== undefined);
    assert.ok(
      eliteReady.start > 1.0 && militiaReady.start > 1.0,
      "reaction latency shifts execution start after the officer's word of command",
    );
  });

  test("refuses invalid parameters, missing rifle affordances, unheld rifle, and bad track counts", () => {
    const negHold = rifleman<AutoMovieMotionHumanRifle.IMakeReady>({
      rifle: "rifle",
      hold: -0.5,
    });
    const negHoldErr = readMotionFinding(
      AutoMovieMotionHumanRifle.makeReady(negHold),
    );
    assert.deepStrictEqual(
      [negHoldErr?.kind, negHoldErr?.axis],
      ["parameter", "hold"],
    );

    const badRate = rifleman<AutoMovieMotionHumanRifle.IFireRifle>({
      rifle: "rifle",
      outcome: "seeded",
      misfireRate: 1.5,
    });
    const badRateErr = readMotionFinding(
      AutoMovieMotionHumanRifle.fireRifle(badRate),
    );
    assert.deepStrictEqual(
      [badRateErr?.kind, badRateErr?.axis],
      ["parameter", "misfireRate"],
    );

    const body = BODY_M;
    const pistol: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "pistol",
      requireArchetypeFixture(
        AutoMovieArchetypeHandgun.create({ frame: "compact" }),
      ),
      { at: { x: 0.2, y: 0.9, z: 0.2 }, yaw: 0, fixed: false },
    );
    const pistolCtx =
      motionActionContext<AutoMovieMotionHumanRifle.IPresentRifle>(
        body,
        { rifle: "pistol", target: DOWNRANGE },
        { props: [pistol], holds: { right: "pistol" } },
      );
    const pistolErr = readMotionFinding(
      AutoMovieMotionHumanRifle.presentRifle(pistolCtx),
    );
    assert.deepStrictEqual(
      [pistolErr?.kind, pistolErr?.axis],
      ["affordance", "rifle"],
      "handgun lacking rifle butt/foreEnd affordances is refused",
    );

    const rifle: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "rifle",
      AutoMovieArchetypeStagePercussionRifle.create(),
      { at: { x: 0.2, y: 0.9, z: 0.2 }, yaw: 0, fixed: false },
    );
    const unheldCtx =
      motionActionContext<AutoMovieMotionHumanRifle.IPresentRifle>(
        body,
        { rifle: "rifle", target: DOWNRANGE },
        { props: [rifle] },
      );
    const unheldErr = readMotionFinding(
      AutoMovieMotionHumanRifle.presentRifle(unheldCtx),
    );
    assert.equal(unheldErr?.kind, "affordance", "unheld rifle refuses");

    const badTrack = AutoMovieMotionHumanRifle.prepareVolleyTrack({
      beats: 4,
      orders: [{ word: "fire", time: 2.0 }],
      soldiers: ["s1", "s2"],
      misfireCount: 5,
    });
    const badTrackErr = readMotionFinding(badTrack);
    assert.deepStrictEqual(
      [badTrackErr?.kind, badTrackErr?.axis],
      ["parameter", "misfireCount"],
    );
  });

  test("presentRifle and fireRifle admit shorter-arm and forward-flexed post-pickup stances", async () => {
    const fSmall: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    for (const body of [fSmall, BODY_F, BODY_M]) {
      const rifle: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
        "rifle",
        AutoMovieArchetypeStagePercussionRifle.create(),
        { at: { x: -0.18, y: 0.98, z: 0.02 }, yaw: 0, fixed: false },
      );
      const baseCtx = motionActionContext(body, {}, { props: [rifle] });
      const flexedPosture = {
        ...baseCtx.entry.posture,
        joints: {
          ...baseCtx.entry.posture.joints,
          spine: [4.75, 0, -12] as [number, number, number],
          chest: [4.75, 0, -18] as [number, number, number],
        },
      };
      const presentCtx = motionActionContext<AutoMovieMotionHumanRifle.IPresentRifle>(
        body,
        { rifle: "rifle", hand: "right", target: DOWNRANGE, hold: 0.5 },
        {
          posture: flexedPosture,
          props: [rifle],
          holds: { right: "rifle" },
          carried: { right: gripOffset("right") },
        },
      );
      requireMotionValue(AutoMovieMotionHumanRifle.presentRifle(presentCtx));
      for (const outcome of ["fire", "misfire"] as const) {
        const fireCtx = motionActionContext<AutoMovieMotionHumanRifle.IFireRifle>(
          body,
          { rifle: "rifle", hand: "right", target: DOWNRANGE, outcome, hold: 0.2 },
          {
            posture: flexedPosture,
            props: [rifle],
            holds: { right: "rifle" },
            carried: { right: gripOffset("right") },
          },
        );
        requireMotionValue(AutoMovieMotionHumanRifle.fireRifle(fireCtx));
      }
    }
  });
});
