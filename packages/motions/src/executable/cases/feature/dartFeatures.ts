import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieBody,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanDarts } from "../../../templates/activity/sport/AutoMovieMotionHumanDarts";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { rigidCaptureProp } from "../internal/rigidCaptureProp";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface IDartStage {
  dart?: IAutoMovieBody;
}

/**
 * A dart stays in the throwing hand up to the release and is at the bull a
 * stated time later, thrown with either hand by the arm of the sport and once by
 * joint angles of the author's own.
 */
export function dartFeatures(stage: IDartStage = {}): readonly IMotionFeatureCase[] {
  return [
    ...(["right", "left"] as const).map((side) => thrown(stage, side, side, { point: "tip" }, [
      // The point looks at the board, which hangs nearly level with the hand.
      { type: "faces", point: { type: "site", prop: "dart", site: "tip" }, toward: AHEAD, during: when("ready"), maximum: 20 },
      { type: "faces", point: { type: "site", prop: "dart", site: "tip" }, toward: AHEAD, during: when("release"), maximum: 20 },
      // Drawn back over a bent elbow, the hand is before the face and above the shoulder.
      bends(side, "ready", 90, 150),
      above(side, "ready", 0.1),
      { type: "apart", a: { type: "joint", bone: `${side}Hand` }, b: { type: "joint", bone: "head" }, during: when("ready"), maximum: 0.35 },
      // The forearm swings ahead over an elbow that stays up, and ends nearly straight.
      { type: "travel", point: { type: "joint", bone: `${side}Hand` }, from: at("ready"), to: at("release"), along: AHEAD, minimum: 0.1 },
      bends(side, "relax", -5, 40),
      above(side, "relax", 0),
    ])),
    thrown(stage, "authored", "right", {
      ready: { rightUpperArm: [60, 0, 0], rightLowerArm: [100, 0, 0] },
      released: { rightUpperArm: [60, 0, 0], rightLowerArm: [30, 0, 0] },
      followed: { rightUpperArm: [50, 0, 0], rightLowerArm: [10, 0, 0] },
    }, [bends("right", "ready", 95, 105), bends("right", "relax", 5, 15)]),
  ];
}

/** Seconds from the hand to the board. */
const FLIGHT = 0.4;

function thrown(
  stage: IDartStage,
  name: string,
  side: AutoMovieHumanSide,
  arm: AutoMovieMotionHumanDarts.IArmKeys | (AutoMovieMotionHumanDarts.IPointed & { ready?: never; released?: never; followed?: never }),
  promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  const part = side === "left" ? "leftHand" : "rightHand";
  return {
    name: `darts-throw-${name}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get props() {
      return [dart(stage.dart ?? DEFAULT_DART_BODY, side), board()];
    },
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "stand",
        location: here(),
        ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
      })
      .play({
        id: "take",
        location: here(),
        ...AutoMovieMotionHumanHandling.pickUp({ prop: "dart", handle: "grip", hand: side, lift: 0, reach: 0.35, gripClosed: 0 }),
      })
      .play({
        id: "throw",
        location: here(),
        ...AutoMovieMotionHumanDarts.throwDart({
          dart: "dart",
          side,
          board: { type: "site", entity: "board", site: "bull" },
          flight: FLIGHT,
          prepare: 0.6,
          deliver: 0.15,
          follow: 0.2,
          recover: 0.6,
          tolerance: 0,
          ...arm,
        }),
      }),
    promises: [
      { type: "order", instants: [at("ready"), at("release"), at("relax")] },
      {
        type: "meet", a: { type: "socket", socket: side === "left" ? "gripLeft" : "gripRight" }, b: DART,
        during: when("ready"), within: 0.05,
      },
      { type: "contact", part, kind: "grip", with: "dart", open: true, during: when("ready") },
      { type: "contact", part, with: "dart", open: false, during: when("relax") },
      {
        type: "meet", a: DART, b: { type: "site", prop: "board", site: "bull" },
        during: { type: "at", instants: [{ type: "after", of: at("release"), seconds: FLIGHT }] },
      },
      ...promises,
    ],
  };
}

function bends(side: AutoMovieHumanSide, event: string, minimum: number, maximum: number): IMotionFeaturePromise {
  return { type: "bend", bone: `${side}LowerArm`, axis: "flexion", during: when(event), minimum, maximum };
}

function above(side: AutoMovieHumanSide, event: string, minimum: number): IMotionFeaturePromise {
  return {
    type: "past", point: { type: "joint", bone: `${side}Hand` }, of: { type: "joint", bone: `${side}UpperArm` },
    along: { x: 0, y: 1, z: 0 }, during: when(event), minimum,
  };
}

function when(event: string): IMotionFeatureCase.IAt {
  return { type: "at", instants: [at(event)] };
}

const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const DART: IMotionFeaturePoint = { type: "site", prop: "dart", site: "grip" };

/** An event of the throw. */
function at(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "throw" };
}

/**
 * A 0.15 m dart at the throwing hand's reach, its point along +Z, taken by its
 * barrel from above.
 */
function dart(body: IAutoMovieBody, side: AutoMovieHumanSide): IAutoMovieMotionPerformance.IProp {
  return rigidCaptureProp(
    {
      id: "dart",
      location: here(),
      frame: {
        position: { x: side === "left" ? 0.22 : -0.22, y: 0.95, z: 0.15 },
        rotation: IDENTITY,
      },
      points: {},
    },
    "dart",
    body,
    [
      {
        id: "barrel",
        material: "brass",
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: QUARTER_X,
        },
        kind: "capsule",
        radius: 0.004,
        halfLength: 0.07,
      },
    ],
    [
      toolCaseContact(
        "grip",
        "handle",
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
        { grip: "precision", aperture: 0.008, length: 0.05 },
      ),
      toolCaseContact(
        "tip",
        "surface",
        { x: 0, y: 0, z: 0.075 },
        { x: 0, y: 0, z: 1 },
        { x: 1, y: 0, z: 0 },
      ),
    ],
  );
}

/**
 * A board on the wall with its bull 1.73 m up and 2.37 m ahead, the throwing
 * distance and height of the sport's rules.
 */
function board(): IAutoMovieMotionPerformance.IProp {
  const location = here();
  const contact: IAutoMovieAffordance = toolCaseContact(
    "bull",
    "surface",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: -1 },
    { x: 1, y: 0, z: 0 },
  );
  return {
    id: "board", location,
    frame: {
      position: { x: 0, y: 1.73, z: 2.37 },
      rotation: IDENTITY,
    },
    fixed: true,
    points: {},
    subject: {
      type: "supplied-model", id: "board", location,
      source: {
        type: "rig",
        entity: {
          profile: null,
          rig: {
            id: "board",
            bones: [{
              bone: "board", parent: null, joint: { type: "fixed" },
              rest: { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
            }],
          },
          bodies: [], slots: [], effectors: [],
          sites: [{ id: contact.id, link: "board", affordance: contact }],
        },
      },
    },
  };
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const QUARTER_X: IAutoMovieQuaternion = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };

/** Synthetic authored tungsten/brass steel-tip dart body mass (24 g). */
const DEFAULT_DART_BODY: IAutoMovieBody = {
  mass: 0.024,
  centerOfMass: { x: 0, y: 0, z: 0.01 },
};
