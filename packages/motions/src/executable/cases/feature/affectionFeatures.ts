import type { AutoMovieHumanoidRegion, IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { AutoMovieMotionHumanTouch as Touch } from "../../../templates/interaction/touch/AutoMovieMotionHumanTouch";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { pairCase } from "./pairCase";
import { strokedTouch } from "./strokedTouch";

const { at, during, spot } = pairCase;

/** One person touches another kindly: pats, taps, strokes, holds and kisses. */
export function affectionFeatures(): readonly IMotionFeatureCase[] {
  const [first, last] = [at("a", "ready"), at("a", "strokeEnd")];
  return [
    // The palm comes down once on arrival and once at the end of each cycle.
    pairCase("affection-pat-head", ARM, Touch.touch({
      ...UNHURRIED, hold: 0.9,
      hands: [strokedTouch("right", "palm", on("crown"), strokedTouch.off(on("crown"), { x: 0, y: 0.06, z: 0 }), 2)],
    }), [
      { type: "order", instants: [first, last] },
      { type: "touches", a: spot("a", "palmRight"), b: spot("b", "crown"), count: 3, during: during("start", "end") },
    ]),
    pairCase("affection-tap-shoulder", ARM, Touch.touch({
      ...UNHURRIED, hold: 0.35,
      hands: [{
        ...strokedTouch(
          "right", "indexPad", on("shoulderLeft"), strokedTouch.off(on("shoulderLeft"), { x: 0, y: 0.05, z: -0.03 }), 1,
        ),
        shape: "point",
      }],
    }), [
      { type: "order", instants: [first, last] },
      {
        type: "touches", a: spot("a", "indexPadRight"), b: spot("b", "shoulderLeft"), count: 2, during: during("start", "end"),
      },
    ]),
    pairCase("affection-stroke-arm", ARM, Touch.touch({
      ...UNHURRIED, hold: 2.4,
      hands: [strokedTouch("right", "palm", on("upperArmLeft"), on("forearmLeft"), 3)],
    }), [
      { type: "order", instants: [first, last] },
      {
        type: "meet", a: spot("a", "palmRight"), b: spot("b", "upperArmLeft"),
        during: { type: "at", instants: strokedTouch.backs(first, last, 3) },
      },
      {
        type: "meet", a: spot("a", "palmRight"), b: spot("b", "forearmLeft"),
        during: { type: "at", instants: strokedTouch.outs(first, last, 3) },
      },
    ]),
    pairCase("affection-cup-cheek", ARM, Touch.touch({
      ...UNHURRIED, hold: 1.2, hands: [{ side: "right", surface: "palm", target: on("cheekLeft") }],
    }), [
      { type: "order", instants: [first, at("a", "relax")] },
      { type: "meet", a: spot("a", "palmRight"), b: spot("b", "cheekLeft"), during: during("ready", "relax") },
    ]),
    // The partner looks away, and the palm goes to and fro across their back.
    pairCase("affection-rub-back", { shares: { upperArm: 1, forearm: 0.5 }, turned: true }, Touch.touch({
      ...UNHURRIED, hold: 2.1,
      hands: [strokedTouch("right", "palm", on("upperBack"), strokedTouch.off(on("upperBack"), { x: -0.05, y: 0, z: 0 }), 3)],
    }), [
      { type: "order", instants: [first, last] },
      {
        type: "meet", a: spot("a", "palmRight"), b: spot("b", "upperBack"), on: "surface", within: 0.01,
        during: during("ready", "strokeEnd"),
      },
      {
        type: "extreme", point: spot("a", "palmRight"), along: { x: 1, y: 0, z: 0 }, which: "lowest",
        instants: strokedTouch.outs(first, last, 3),
      },
    ]),
    // A forehead is kissed by the taller of the two.
    pairCase("affection-kiss-forehead", { shares: { chestDepth: 1, footLength: 0.9 }, body: "f-small" }, Touch.kiss({
      approach: 0.7, hold: 0.6, withdraw: 0.7, target: on("forehead"), lean: true,
    }), [
      { type: "order", instants: [first, at("a", "relax")] },
      { type: "meet", a: spot("a", "mouth"), b: spot("b", "forehead"), during: during("ready", "relax") },
    ]),
  ];
}

/** A place on the partner. */
function on(site: AutoMovieHumanoidRegion): IAutoMovieMotionFrameTarget {
  return { type: "site", entity: "b", site };
}

/** The partner's trunk is as far as a bent arm reaches. */
const ARM: pairCase.IApart = { shares: { upperArm: 1, forearm: 0.75 } };

/** Seconds to the partner's skin and back from it. */
const UNHURRIED = { approach: 0.5, withdraw: 0.5 } as const;
