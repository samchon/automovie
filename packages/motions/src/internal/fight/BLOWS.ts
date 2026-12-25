import { v } from "../statement/v";
import { HEADINGS } from "../whole-body/HEADINGS";
import type { IBlow } from "./IBlow";

const STRAIGHT = v(0, 0.05, 1);
const LEFT = HEADINGS.outward;
const RIGHT = HEADINGS.inward;

/** Blows by their names, for a fighter with the left foot ahead. All numbers are chosen. */
export const BLOWS = {
  jab: { own: "lead", end: "Knuckles", on: "chin", distance: 1.09, back: v(0.086, -0.064, -0.481), along: STRAIGHT, speed: 6, drives: 0.14, chest: [-12, -35], elbow: 16 },
  cross: { own: "rear", end: "Knuckles", on: "chin", distance: 1.155, back: v(-0.128, -0.064, -0.535), along: STRAIGHT, speed: 8, drives: 0.14, chest: [-25, 40], elbow: 18, push: 0.128 },
  leadHook: { own: "lead", end: "Knuckles", on: "rightJaw", distance: 0.909, back: v(0.321, -0.086, -0.214), along: v(-0.95, 0, 0.3), speed: 7, drives: 0.14, chest: [20, -45], elbow: 85 },
  rearHook: { own: "rear", end: "Knuckles", on: "leftJaw", distance: 0.93, back: v(-0.321, -0.086, -0.235), along: v(0.95, 0, 0.3), speed: 7.5, drives: 0.15, chest: [-25, 45], elbow: 85 },
  leadUppercut: { own: "lead", end: "Knuckles", on: "chin", distance: 0.877, back: v(0.053, -0.428, -0.214), along: v(0, 0.92, 0.4), speed: 7, drives: 0.16, chest: [15, -25], elbow: 80, sinks: 0.128 },
  rearUppercut: { own: "rear", end: "Knuckles", on: "chin", distance: 0.898, back: v(-0.107, -0.449, -0.267), along: v(0, 0.92, 0.4), speed: 7.5, drives: 0.17, chest: [-30, 35], elbow: 80, sinks: 0.128 },
  chainPunch: { own: "lead", end: "Knuckles", on: "sternum", distance: 0.994, back: v(0, -0.053, -0.374), along: HEADINGS.ahead, speed: 5, drives: 0.13, chest: [0, -8] },
  rearChainPunch: { own: "rear", end: "Knuckles", on: "sternum", distance: 0.994, back: v(0, -0.053, -0.374), along: HEADINGS.ahead, speed: 5, drives: 0.13, chest: [0, 8] },
  backfist: { own: "lead", end: "HandBack", on: "leftJaw", distance: 1.016, back: v(-0.321, -0.021, -0.267), along: v(0.85, 0, 0.5), speed: 5.5, drives: 0.14, chest: [-10, -40] },
  hammerfist: { own: "rear", end: "FistBottom", on: "sternum", distance: 0.909, back: v(-0.053, 0.481, -0.16), along: v(0, -0.85, 0.5), speed: 6, drives: 0.16, chest: [-20, 25], elbow: 60 },
  palmHeel: { own: "rear", end: "Palm", on: "chin", distance: 1.069, back: v(-0.128, -0.086, -0.481), along: STRAIGHT, speed: 7, drives: 0.14, chest: [-25, 40], elbow: 18, shape: "flat" },
  horizontalElbow: { own: "rear", end: "Elbow", on: "leftJaw", distance: 0.748, back: v(-0.321, -0.107, -0.267), along: v(0.9, 0, 0.4), speed: 6, drives: 0.15, chest: [-30, 50], elbow: 130, push: 0.16 },
  risingElbow: { own: "rear", end: "Elbow", on: "chin", distance: 0.791, back: v(-0.086, -0.374, -0.214), along: v(0, 0.9, 0.45), speed: 6, drives: 0.16, chest: [-15, 45], elbow: 130, push: 0.16 },
  leadRisingElbow: { own: "lead", end: "Elbow", on: "chin", distance: 0.791, back: v(0.086, -0.374, -0.214), along: v(0, 0.9, 0.45), speed: 6, drives: 0.16, chest: [15, -45], elbow: 130, push: 0.16 },
  descendingElbow: { own: "rear", end: "Elbow", on: "chin", distance: 0.748, back: v(-0.053, 0.107, -0.128), along: v(0, -0.8, 0.6), speed: 4, drives: 0.12, chest: [-15, 45], elbow: 130, push: 0.16, sinks: 0.032 },
  spinningElbow: { own: "rear", end: "Elbow", on: "rightJaw", distance: 0.77, back: v(0.374, -0.053, -0.321), along: v(-0.9, 0, 0.3), speed: 6, drives: 0.18, chest: [-170, -260], elbow: 130, kicks: true, faces: [-150, -240] },
  spinningBackfist: { own: "rear", end: "HandBack", on: "rightJaw", distance: 1.123, back: v(0.535, -0.053, -0.428), along: v(-0.9, 0, 0.2), speed: 8, drives: 0.18, chest: [-170, -265], kicks: true, faces: [-150, -240] },
  headbutt: { own: "lead", end: "forehead", on: "noseBridge", distance: 0.813, back: v(0, 0.032, -0.299), along: v(0, -0.1, 1), speed: 3, drives: 0.18, push: 0.192 },
  sideKick: { own: "lead", end: "Heel", on: "abdomen", distance: 1.176, back: v(0, -0.107, -0.535), along: STRAIGHT, speed: 7, drives: 0.18, kicks: true, faces: [-65, -85] },
  backKick: { own: "rear", end: "Heel", on: "abdomen", distance: 1.39, back: v(0, -0.267, -0.535), along: STRAIGHT, speed: 7, drives: 0.2, kicks: true, faces: [-165, -180] },
  hookKick: { own: "lead", end: "Heel", on: "leftRibs", distance: 1.016, back: v(-0.481, 0, -0.107), along: LEFT, speed: 8, drives: 0.16, kicks: true, faces: [-90, -65] },
  crescentKick: { own: "rear", end: "Sole", on: "leftRibs", distance: 1.197, back: v(-0.535, -0.107, -0.16), along: v(1, 0, 0.1), speed: 8, drives: 0.18, kicks: true, faces: [5, 25] },
  meiaLuaDeFrente: { own: "rear", end: "Sole", on: "leftRibs", distance: 1.197, back: v(-0.588, -0.321, -0.321), along: v(1, 0.1, 0.1), speed: 7, drives: 0.22, kicks: true, faces: [0, 30] },
  armada: { own: "rear", end: "Heel", on: "rightRibs", distance: 1.176, back: v(0.535, -0.053, -0.107), along: v(-1, 0, 0.1), speed: 8, drives: 0.2, kicks: true, faces: [-230, -310] },
  axeKick: { own: "rear", end: "Heel", on: "sternum", distance: 1.262, back: v(0, 0.353, -0.107), along: v(0, -0.93, 0.3), speed: 6, drives: 0.16, kicks: true, faces: [5, 10] },
  stomp: { own: "rear", end: "Sole", on: "leftFootTop", distance: 0.802, back: v(0, 0.374, -0.16), along: HEADINGS.down, speed: 4, drives: 0.2, kicks: true, faces: [0, 0], push: 0.043 },
  legSweep: { own: "lead", end: "Sole", on: "rightFoot", distance: 0.748, back: v(0.428, 0, -0.107), along: RIGHT, speed: 5, drives: 0.18, kicks: true, faces: [15, -15], push: 0.021, sinks: 0.214 },
  spinningHookKick: { own: "rear", end: "Heel", on: "rightRibs", distance: 1.197, back: v(0.535, 0, -0.16), along: RIGHT, speed: 9, drives: 0.18, kicks: true, faces: [-190, -260] },
  roundKick: { own: "rear", end: "Shin", on: "abdomen", distance: 1.229, back: v(-0.374, -0.321, -0.449), along: v(0.55, 0.1, 0.83), speed: 9, drives: 0.17, kicks: true, faces: [15, 65] },
  switchKick: { own: "lead", end: "Shin", on: "abdomen", distance: 1.229, back: v(0.374, -0.321, -0.449), along: v(-0.55, 0.1, 0.83), speed: 9, drives: 0.17, kicks: true, switches: true, faces: [-15, -65] },
  pushKick: { own: "lead", end: "ToePads", on: "abdomen", distance: 1.155, back: v(0, -0.16, -0.535), along: v(0, 0.1, 1), speed: 5, drives: 0.2, kicks: true, faces: [-10, -20] },
  teep: { own: "rear", end: "ToePads", on: "abdomen", distance: 1.411, back: v(0, -0.16, -0.535), along: v(0, 0.1, 1), speed: 5, drives: 0.2, kicks: true, faces: [5, 20] },
  leadKnee: { own: "lead", end: "Knee", on: "abdomen", distance: 0.791, back: v(0, -0.428, -0.321), along: v(0, 0.75, 0.65), speed: 6, drives: 0.17, kicks: true, faces: [0, -15], push: 0.16 },
  rearKnee: { own: "rear", end: "Knee", on: "abdomen", distance: 1.016, back: v(0, -0.428, -0.374), along: v(0, 0.75, 0.65), speed: 6, drives: 0.18, kicks: true, faces: [0, 15], push: 0.128 },
} as const satisfies Record<string, IBlow>;
