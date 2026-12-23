import type { AutoMovieHumanSide, AutoMovieHumanoidRegion, IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanExpression as Expression } from "../../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import { AutoMovieMotionHumanTouch as Touch } from "../../../templates/interaction/touch/AutoMovieMotionHumanTouch";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import {
  actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingOrder, actingPast,
} from "./actingCase";
import { strokedTouch } from "./strokedTouch";

/**
 * What a person does to their own body: pats, rubs, scratches, covers and hugs,
 * rolls of the neck and the shoulders, and raises of the arms.
 */
export function selfFeatures(): readonly IMotionFeatureCase[] {
  return [...strokes(), ...holds(), ...rolls(), ...raises()];
}

/** The hand goes to and fro on the skin, or off it and down again, as often as asked. */
function strokes(): readonly IMotionFeatureCase[] {
  const [first, last] = [actingEvent("ready"), actingEvent("strokeEnd")];
  return [
    // The palm comes down once on arrival and once at the end of each cycle.
    actingCase("self-pat-belly", Touch.touch({
      ...UNHURRIED, hold: 0.9,
      hands: [strokedTouch("right", "palm", at("abdomen"), strokedTouch.off(at("abdomen"), { x: 0, y: 0, z: 0.06 }), 2)],
    }), [
      actingOrder("ready", "strokeEnd"),
      {
        type: "touches", a: spot("palmRight"), b: spot("abdomen"), count: 3, during: actingDuring("start", "end"),
      },
    ]),
    actingCase("self-rub-nape", Touch.touch({
      ...UNHURRIED, hold: 1.8,
      hands: [strokedTouch("right", "palm", at("nape"), strokedTouch.off(at("nape"), { x: 0, y: -0.03, z: 0 }), 3)],
    }), [
      actingOrder("ready", "strokeEnd"),
      {
        type: "meet", a: spot("palmRight"), b: spot("nape"), on: "surface", within: 0.01,
        during: actingDuring("ready", "strokeEnd"),
      },
      {
        type: "extreme", point: spot("palmRight"), along: { x: 0, y: 1, z: 0 }, which: "lowest",
        instants: strokedTouch.outs(first, last, 3),
      },
    ]),
    // The finger draws from the middle of the forearm to the wrist and back.
    actingCase("self-scratch-forearm", Touch.touch({
      ...UNHURRIED, hold: 1.6,
      hands: [{ ...strokedTouch("right", "indexTip", at("forearmLeft"), at("wristLeft"), 4), shape: "point" }],
    }), [
      actingOrder("ready", "strokeEnd"),
      actingMeets("indexTipRight", "forearmLeft", { type: "at", instants: strokedTouch.backs(first, last, 4) }),
      actingMeets("indexTipRight", "wristLeft", { type: "at", instants: strokedTouch.outs(first, last, 4) }),
    ]),
    // The back of the hand crosses the forehead once, from the left to the right.
    actingCase("self-wipe-brow", Touch.touch({
      ...UNHURRIED, hold: 0.8,
      hands: [strokedTouch(
        "right", "handBack",
        strokedTouch.off(at("forehead"), { x: 0.03, y: 0, z: 0 }), strokedTouch.off(at("forehead"), { x: -0.03, y: 0, z: 0 }), 1,
      )],
    }), [
      actingOrder("ready", "strokeEnd"),
      {
        type: "meet", a: spot("handBackRight"), b: spot("forehead"), on: "surface", within: 0.01,
        during: actingDuring("ready", "strokeEnd"),
      },
      {
        type: "travel", point: spot("handBackRight"), from: first, to: strokedTouch.outs(first, last, 1)[0]!,
        along: { x: -1, y: 0, z: 0 }, minimum: 0.05,
      },
    ]),
    actingCase("self-slap-thigh", Touch.touch({
      approach: 0.3, hold: 0.08, withdraw: 0.4,
      hands: [{ side: "right", surface: "palm", shape: "flat", target: at("thighFrontRight") }],
    }), [
      actingOrder("ready", "relax"),
      actingMeets("palmRight", "thighFrontRight", actingDuring("ready", "relax")),
      {
        type: "touches", a: spot("palmRight"), b: spot("thighFrontRight"), count: 1, during: actingDuring("start", "end"),
      },
    ]),
  ];
}

/** Both hands lie where they were laid for the whole hold. */
function holds(): readonly IMotionFeatureCase[] {
  const both = (
    name: string, region: (side: AutoMovieHumanSide) => AutoMovieHumanoidRegion, more: readonly IMotionFeaturePromise[],
  ): IMotionFeatureCase => {
    const laid = (side: AutoMovieHumanSide): Touch.IHand =>
      ({ side, surface: "palm", shape: "flat", target: at(region(side)) });
    return actingCase(name, Touch.touch({
      approach: 0.6, hold: 1, withdraw: 0.6, hands: [laid("left"), laid("right")],
    }), [
      actingOrder("ready", "relax"),
      ...SIDES.map((side) => actingMeets(sided("palm", side), region(side), actingDuring("ready", "relax"))),
      ...more,
    ]);
  };
  return [
    // Each palm lies on the other arm, so the forearms cross over the chest.
    both("self-hug", (side) => side === "left" ? "upperArmRight" : "upperArmLeft", [
      actingPast("palmRight", "left", "palmLeft", actingDuring("ready", "relax")),
      actingPast("forearmLeft", "ahead", "sternum", actingDuring("ready", "relax")),
    ]),
    both("self-cover-ears", (side) => sided("ear", side), []),
  ];
}

/** The head or the shoulders go round twice and come back to where they were. */
function rolls(): readonly IMotionFeatureCase[] {
  const rolled = (
    kind: "neckRoll" | "shoulderRoll", orbit: Expression.IOrbit, circles: readonly IMotionFeaturePromise[],
    joints: readonly Parameters<typeof actingBends>[0][],
  ): IMotionFeatureCase => actingCase(`self-${kind === "neckRoll" ? "neck" : "shoulder"}-roll`, Expression.selfAction({
    kind, approach: 0.35, settle: 0.15, recover: 0.35, orbits: [orbit, orbit],
  }), [
    actingOrder("strokeStart", "rollPeak1", "rollPeak2", "strokeEnd"),
    ...circles,
    ...joints.flatMap((bone) => (["flexion", "abduction"] as const).map((axis) =>
      actingBends(bone, axis, "strokeEnd", 0, "strokeStart"))),
  ]);
  return [
    // Down, over the left and over the right shoulder, seen from above.
    rolled("neckRoll", {
      enter: { duration: 0.4, angles: { neck: [15, 0, 0] } },
      peak: { duration: 0.4, angles: { neck: [-8, 12, 0] } },
      leave: { duration: 0.8, peak: 0.4, angles: { neck: [-8, -12, 0] } },
    }, [{
      type: "circles", point: spot("crown"), about: spot("sternum"), along: { x: 0, y: 1, z: 0 }, count: 2,
      during: actingDuring("strokeStart", "strokeEnd"),
    }], ["neck"]),
    // Ahead, up and back, seen from the side.
    rolled("shoulderRoll", {
      enter: { duration: 0.3, angles: { leftShoulder: [10, -2, 0], rightShoulder: [10, -2, 0] } },
      peak: { duration: 0.3, angles: { leftShoulder: [0, 14, 0], rightShoulder: [0, 14, 0] } },
      leave: { duration: 0.6, peak: 0.3, angles: { leftShoulder: [-10, -2, 0], rightShoulder: [-10, -2, 0] } },
    }, SIDES.map((side): IMotionFeaturePromise => ({
      type: "circles", point: { type: "joint", bone: side === "left" ? "leftUpperArm" : "rightUpperArm" },
      about: { type: "joint", bone: "chest" }, along: { x: 1, y: 0, z: 0 }, count: 2,
      during: actingDuring("strokeStart", "strokeEnd"),
    })), ["leftShoulder", "rightShoulder"]),
  ];
}

/** The arms go over the head and stay there, or a fist goes up as often as asked. */
function raises(): readonly IMotionFeatureCase[] {
  const raised = actingDuring("strokeStart", "recover");
  const pumps = [1, 2, 3].map((n) => actingEvent(`pump${n}`));
  const pump: Expression.IPulse = {
    duration: 0.5, peak: 0.25, angles: { rightUpperArm: [70, 10, 0], rightLowerArm: [120, 0, 0] },
  };
  return [
    actingCase("self-stretch", Expression.selfAction({
      kind: "stretch", approach: 1.2, hold: 1.5, recover: 1.2, angles: overhead([170, 10, -50]),
    }), [
      actingOrder("strokeStart", "recover"),
      ...SIDES.flatMap((side): readonly IMotionFeaturePromise[] => [
        actingPast(sided("palm", side), "above", "crown", raised),
        // The fingers point up within 45 degrees.
        {
          type: "past", point: spot(sided("middleTip", side)), of: spot(sided("palm", side)),
          along: { x: 0, y: 1, z: 0 }, as: "share", minimum: Math.SQRT1_2, during: raised,
        },
      ]),
    ]),
    // The arms make a V: each fist is over the head and outside its shoulder.
    actingCase("self-victory", Expression.selfAction({
      kind: "victory", approach: 0.5, hold: 1.2, recover: 0.7, angles: overhead([0, 145, 0]),
    }), [
      actingOrder("strokeStart", "recover"),
      ...SIDES.flatMap((side): readonly IMotionFeaturePromise[] => [
        actingPast(sided("palm", side), "above", "crown", raised),
        actingPast(sided("palm", side), side, sided("shoulder", side), raised),
        {
          type: "bend", bone: side === "left" ? "leftIndexIntermediate" : "rightIndexIntermediate",
          axis: "flexion", during: raised, minimum: 60,
        },
      ]),
    ]),
    // The fist rises between the chin and the crown at every pump, and falls between two.
    actingCase("self-fist-pump", Expression.selfAction({
      kind: "fistPump", hand: "right", approach: 0.2, settle: 0.15, recover: 0.35, pulses: [pump, pump, pump],
    }), [
      actingOrder("strokeStart", "pump1", "pump2", "pump3", "strokeEnd"),
      { type: "extreme", point: spot("palmRight"), along: { x: 0, y: 1, z: 0 }, which: "highest", instants: pumps },
      actingPast("palmRight", "above", "chin", { type: "at", instants: pumps }),
      actingPast("crown", "above", "palmRight", { type: "at", instants: pumps }),
      // The other arm hangs.
      actingPast("elbowLeft", "above", "palmLeft", actingDuring("strokeStart", "strokeEnd")),
    ]),
  ];
}

/** Both arms at the same angles of the shoulder, nearly straight. */
function overhead(shoulder: readonly [number, number, number]): Extract<Expression.ISelfAction, { kind: "stretch" | "victory" }>["angles"] {
  return {
    leftUpperArm: [...shoulder], rightUpperArm: [...shoulder],
    leftLowerArm: [10, 0, 0], rightLowerArm: [10, 0, 0],
  };
}

function at(site: AutoMovieHumanoidRegion): IAutoMovieMotionFrameTarget {
  return { type: "site", site };
}

function spot(region: AutoMovieHumanoidRegion): { type: "region"; region: AutoMovieHumanoidRegion } {
  return { type: "region", region };
}

const SIDES = ["left", "right"] as const;

/** Seconds to the skin and back from it. */
const UNHURRIED = { approach: 0.5, withdraw: 0.5 } as const;
