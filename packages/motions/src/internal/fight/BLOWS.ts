import { v } from "../statement/v";
import { HEADINGS } from "../whole-body/HEADINGS";
import type { IBlow } from "./IBlow";

const STRAIGHT = v(0, 0.05, 1);
const LEFT = HEADINGS.outward;
const RIGHT = HEADINGS.inward;

/** Blows by their names, for a fighter with the left foot ahead. All numbers are chosen. */
export const BLOWS = {
  jab: { own: "lead", end: "Knuckles", on: "chin", distance: 1.09, ends: v(0, 0.55, 0.89), back: v(0.086, -0.064, -0.481), along: STRAIGHT, drives: 0.14, chest: [-12, -35], faces: [-5, -14], elbow: 16 },
  cross: { own: "rear", end: "Knuckles", on: "chin", distance: 1.155, ends: v(0, 0.55, 0.955), back: v(-0.128, -0.064, -0.535), along: STRAIGHT, drives: 0.14, chest: [-25, 40], faces: [-10, 16], elbow: 18, push: 0.128 },
  leadHook: { own: "lead", end: "Knuckles", on: "rightJaw", distance: 0.909, ends: v(-0.08, 0.55, 0.709), back: v(0.321, -0.086, -0.214), along: v(-0.95, 0, 0.3), drives: 0.14, chest: [20, -45], faces: [8, -18], elbow: 85 },
  rearHook: { own: "rear", end: "Knuckles", on: "leftJaw", distance: 0.93, ends: v(0.08, 0.55, 0.73), back: v(-0.321, -0.086, -0.235), along: v(0.95, 0, 0.3), drives: 0.15, chest: [-25, 45], faces: [-10, 18], elbow: 85 },
  leadUppercut: { own: "lead", end: "Knuckles", on: "chin", distance: 0.877, ends: v(0, 0.55, 0.677), back: v(0.053, -0.428, -0.214), along: v(0, 0.92, 0.4), drives: 0.16, chest: [15, -25], faces: [6, -10], elbow: 80, sinks: 0.128 },
  rearUppercut: { own: "rear", end: "Knuckles", on: "chin", distance: 0.898, ends: v(0, 0.55, 0.698), back: v(-0.107, -0.449, -0.267), along: v(0, 0.92, 0.4), drives: 0.17, chest: [-30, 35], faces: [-12, 14], elbow: 80, sinks: 0.128 },
  chainPunch: { own: "lead", end: "Knuckles", on: "sternum", distance: 0.994, ends: v(0, 0.35, 0.794), back: v(0, -0.053, -0.374), along: HEADINGS.ahead, drives: 0.13, chest: [0, -8], faces: [0, -3] },
  rearChainPunch: { own: "rear", end: "Knuckles", on: "sternum", distance: 0.994, ends: v(0, 0.35, 0.794), back: v(0, -0.053, -0.374), along: HEADINGS.ahead, drives: 0.13, chest: [0, 8], faces: [0, 3] },
  backfist: { own: "lead", end: "HandBack", on: "leftJaw", distance: 1.016, ends: v(0.08, 0.55, 0.816), back: v(-0.321, -0.021, -0.267), along: v(0.85, 0, 0.5), drives: 0.14, chest: [-10, -40], faces: [-4, -16] },
  hammerfist: { own: "rear", end: "FistBottom", on: "sternum", distance: 0.909, ends: v(0, 0.35, 0.709), back: v(-0.053, 0.481, -0.16), along: v(0, -0.85, 0.5), drives: 0.16, chest: [-20, 25], faces: [-8, 10], elbow: 60 },
  palmHeel: { own: "rear", end: "Palm", on: "chin", distance: 1.069, ends: v(0, 0.55, 0.869), back: v(-0.128, -0.086, -0.481), along: STRAIGHT, drives: 0.14, chest: [-25, 40], faces: [-10, 16], elbow: 18, shape: "flat" },
  horizontalElbow: { own: "rear", end: "Elbow", on: "leftJaw", distance: 0.748, ends: v(0.08, 0.55, 0.548), back: v(-0.321, -0.107, -0.267), along: v(0.9, 0, 0.4), drives: 0.15, chest: [-30, 50], faces: [-12, 20], elbow: 130, push: 0.16 },
  risingElbow: { own: "rear", end: "Elbow", on: "chin", distance: 0.791, ends: v(0, 0.55, 0.591), back: v(-0.086, -0.374, -0.214), along: v(0, 0.9, 0.45), drives: 0.16, chest: [-15, 45], faces: [-6, 18], elbow: 130, push: 0.16 },
  leadRisingElbow: { own: "lead", end: "Elbow", on: "chin", distance: 0.791, ends: v(0, 0.55, 0.591), back: v(0.086, -0.374, -0.214), along: v(0, 0.9, 0.45), drives: 0.16, chest: [15, -45], faces: [6, -18], elbow: 130, push: 0.16 },
  descendingElbow: { own: "rear", end: "Elbow", on: "chin", distance: 0.748, ends: v(0, 0.55, 0.548), back: v(-0.053, 0.107, -0.128), along: v(0, -0.8, 0.6), drives: 0.12, chest: [-15, 45], faces: [-6, 18], elbow: 130, push: 0.16, sinks: 0.032 },
  spinningElbow: { own: "rear", end: "Elbow", on: "rightJaw", distance: 0.77, ends: v(-0.08, 0.55, 0.57), back: v(0.374, -0.053, -0.321), along: v(-0.9, 0, 0.3), drives: 0.18, chest: [-170, -260], elbow: 130, kicks: true, faces: [-150, -240], draws: -320 },
  spinningBackfist: { own: "rear", end: "HandBack", on: "rightJaw", distance: 1.123, ends: v(-0.08, 0.55, 0.923), back: v(0.535, -0.053, -0.428), along: v(-0.9, 0, 0.2), drives: 0.18, chest: [-170, -265], kicks: true, faces: [-150, -240], draws: -320 },
  headbutt: { own: "lead", end: "forehead", on: "noseBridge", distance: 0.813, ends: v(0, 0.62, 0.613), back: v(0, 0.032, -0.299), along: v(0, -0.1, 1), drives: 0.18, faces: [0, 0], push: 0.192 },
  sideKick: { own: "lead", end: "Heel", on: "abdomen", distance: 1.176, ends: v(0, 0.1, 0.976), back: v(0, -0.107, -0.535), along: STRAIGHT, drives: 0.18, kicks: true, faces: [-65, -85], draws: -42.5 },
  backKick: { own: "rear", end: "Heel", on: "abdomen", distance: 1.39, ends: v(0, 0.1, 1.19), back: v(0, -0.267, -0.535), along: STRAIGHT, drives: 0.2, kicks: true, faces: [-165, -180], draws: -90 },
  hookKick: { own: "lead", end: "Heel", on: "leftRibs", distance: 1.016, ends: v(0.1, 0.25, 0.816), back: v(-0.481, 0, -0.107), along: LEFT, drives: 0.16, kicks: true, faces: [-90, -65], draws: -32.5 },
  crescentKick: { own: "rear", end: "Sole", on: "leftRibs", distance: 1.197, ends: v(0.1, 0.25, 0.997), back: v(-0.535, -0.107, -0.16), along: v(1, 0, 0.1), drives: 0.18, kicks: true, faces: [5, 25], draws: 12.5 },
  meiaLuaDeFrente: { own: "rear", end: "Sole", on: "leftRibs", distance: 1.197, ends: v(0.1, 0.25, 0.997), back: v(-0.588, -0.321, -0.321), along: v(1, 0.1, 0.1), drives: 0.22, kicks: true, faces: [0, 30], draws: 15 },
  armada: { own: "rear", end: "Heel", on: "rightRibs", distance: 1.176, ends: v(-0.1, 0.25, 0.976), back: v(0.535, -0.053, -0.107), along: v(-1, 0, 0.1), drives: 0.2, kicks: true, faces: [-230, -310], draws: -320 },
  axeKick: { own: "rear", end: "Heel", on: "sternum", distance: 1.262, ends: v(0, 0.35, 1.062), back: v(0, 0.353, -0.107), along: v(0, -0.93, 0.3), drives: 0.16, kicks: true, faces: [5, 10], draws: 5 },
  stomp: { own: "rear", end: "Sole", on: "leftFootTop", distance: 0.802, ends: v(0.08, -0.85, 0.602), back: v(0, 0.374, -0.16), along: HEADINGS.down, drives: 0.2, kicks: true, faces: [0, 0], draws: 0, push: 0.043 },
  legSweep: { own: "lead", end: "Sole", on: "rightFoot", distance: 0.748, ends: v(-0.08, -0.85, 0.548), back: v(0.428, 0, -0.107), along: RIGHT, drives: 0.18, kicks: true, faces: [15, -15], draws: -7.5, push: 0.021, sinks: 0.214 },
  spinningHookKick: { own: "rear", end: "Heel", on: "rightRibs", distance: 1.197, ends: v(-0.1, 0.25, 0.997), back: v(0.535, 0, -0.16), along: RIGHT, drives: 0.18, kicks: true, faces: [-190, -260], draws: -320 },
  roundKick: { own: "rear", end: "Shin", on: "abdomen", distance: 1.229, ends: v(0, 0.1, 1.029), back: v(-0.374, -0.321, -0.449), along: v(0.55, 0.1, 0.83), drives: 0.17, kicks: true, faces: [15, 65], draws: 32.5 },
  switchKick: { own: "lead", end: "Shin", on: "abdomen", distance: 1.229, ends: v(0, 0.1, 1.029), back: v(0.374, -0.321, -0.449), along: v(-0.55, 0.1, 0.83), drives: 0.17, kicks: true, switches: true, faces: [-15, -65], draws: -32.5 },
  pushKick: { own: "lead", end: "ToePads", on: "abdomen", distance: 1.155, ends: v(0, 0.1, 0.955), back: v(0, -0.16, -0.535), along: v(0, 0.1, 1), drives: 0.2, kicks: true, faces: [-10, -20], draws: -10 },
  teep: { own: "rear", end: "ToePads", on: "abdomen", distance: 1.411, ends: v(0, 0.1, 1.211), back: v(0, -0.16, -0.535), along: v(0, 0.1, 1), drives: 0.2, kicks: true, faces: [5, 20], draws: 10 },
  leadKnee: { own: "lead", end: "Knee", on: "abdomen", distance: 0.791, ends: v(0, 0.1, 0.591), back: v(0, -0.428, -0.321), along: v(0, 0.75, 0.65), drives: 0.17, kicks: true, faces: [0, -15], draws: -7.5, push: 0.16 },
  rearKnee: { own: "rear", end: "Knee", on: "abdomen", distance: 1.016, ends: v(0, 0.1, 0.816), back: v(0, -0.428, -0.374), along: v(0, 0.75, 0.65), drives: 0.18, kicks: true, faces: [0, 15], draws: 7.5, push: 0.128 },
} as const satisfies Record<string, IBlow>;
