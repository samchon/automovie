import type {
  IAutoMovieFrameOffset,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingRelation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atMoment } from "./atMoment";
import { baseOf } from "./baseOf";
import { createBlockRig } from "./createBlockRig";
import { goalOnLevel } from "./goalOnLevel";
import { goalOnPlace } from "./goalOnPlace";
import { meetAt } from "./meetAt";
import { momentAt } from "./momentAt";
import { offsetFrom } from "./offsetFrom";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { placeStand } from "./placeStand";
import { spanOf } from "./spanOf";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { TRIAL_WORLD } from "./TRIAL_WORLD";
import { turnBy } from "./turnBy";

/** Metres: table height, half-depth, and glass dimensions. */
const TABLE: number = 0.72;
const DEPTH: number = 0.4;
const RADIUS: number = 0.035;
const TALL: number = 0.095;

/** Seconds of the two-holder object handover. */
const SECONDS = { begin: 0, grasp: 1.0, meet: 2.0, give: 2.2, down: 3.2, home: 4.0 } as const;

/** Build a small articulated carrier rig with a single palm site and one wrist hinge. */
function createCarrierRig(id: string): IAutoMovieRig {
  return {
    type: "rig",
    id,
    materials: [{ id: "pad", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [
      { id: "base", mass: null, solids: [] },
      { id: "hand", mass: null, solids: [] },
    ],
    joints: [{
      id: "wrist",
      parent: "base",
      child: "hand",
      frame: TRIAL_ORIGIN,
      motion: {
        type: "axes",
        axes: [{
          id: "bend",
          motion: "turn",
          direction: { x: 1, y: 0, z: 0 },
          range: { least: -90, most: 90 },
          rest: 0,
        }],
      },
    }],
    sites: [{
      id: "palm",
      on: { type: "link", id: "base", frame: TRIAL_ORIGIN },
      surface: { type: "point" },
      material: "pad",
    }],
  };
}

/**
 * Pure-animator object handover from a table to a right carrier, to a left carrier, and back
 * onto a second spot on the table with authored carrier paths and zero balance or gravity laws.
 */
export function createHandoverStaging(): IAutoMovieStaging {
  const onTable = (x: number, z: number): IAutoMovieFrameOffset =>
    offsetFrom(onBody("table", "top"), { x, y: 0, z: z - DEPTH });
  const glassStart: IAutoMovieVector3 = { x: 0, y: TABLE + TALL / 2, z: 0.3 };
  const glassMeet: IAutoMovieVector3 = { x: 0, y: TABLE + 0.2, z: 0.25 };
  const glassEnd: IAutoMovieVector3 = { x: 0.15, y: TABLE + TALL / 2, z: 0.3 };
  const rightRest: IAutoMovieVector3 = { x: -0.22, y: TABLE + 0.08, z: 0.08 };
  const leftRest: IAutoMovieVector3 = { x: 0.22, y: TABLE + 0.08, z: 0.08 };
  const rightOffset: IAutoMovieVector3 = { x: 0, y: -0.02, z: -RADIUS };
  const leftOffset: IAutoMovieVector3 = { x: 0, y: 0.02, z: -RADIUS };
  const shift = (place: IAutoMovieVector3, delta: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: place.x + delta.x,
    y: place.y + delta.y,
    z: place.z + delta.z,
  });
  const grip = (body: string, yOffset: number): IAutoMovieFrameOffset =>
    offsetFrom(onBody(body, "palm"), { x: 0, y: -yOffset, z: RADIUS });
  const holds = (
    id: string,
    body: string,
    yOffset: number,
    from: keyof typeof SECONDS,
    to: keyof typeof SECONDS,
  ): IAutoMovieStagingRelation => ({
    type: "relation",
    id,
    during: spanOf(atMoment(from), atMoment(to)),
    meet: "frames",
    lead: 1,
    a: grip(body, yOffset),
    b: onBody("glass"),
    hold: {},
  });
  const glassRig = createBlockRig({
    id: "glass",
    half: { x: RADIUS, y: TALL / 2, z: RADIUS },
    mass: null,
    sites: [{
      id: "base",
      frame: { position: { x: 0, y: -TALL / 2, z: 0 }, rotation: turnBy("z", 180) },
      patch: { x: RADIUS / 2, z: RADIUS / 2 },
    }],
  });
  const stillAttitude = {
    type: "keyed" as const,
    keys: [{ at: atMoment("begin"), rotation: TRIAL_ORIGIN.rotation }],
  };
  return {
    ...TRIAL_SETTING,
    gravity: { x: 0, y: 0, z: 0 },
    id: "handover",
    end: atMoment("home"),
    bodies: [
      placeStand("table", { x: 0, y: TABLE, z: DEPTH }, { x: 0.6, z: DEPTH }),
      placeBody("rightHand", createCarrierRig("rightHand"), {
        place: { position: rightRest, rotation: TRIAL_ORIGIN.rotation },
      }, true),
      placeBody("leftHand", createCarrierRig("leftHand"), {
        place: { position: leftRest, rotation: TRIAL_ORIGIN.rotation },
      }, true),
      placeBody("glass", glassRig, {
        in: onTable(0, 0.3),
        place: { position: { x: 0, y: TALL / 2, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
      }),
    ],
    statements: [
      ...Object.entries(SECONDS).map(([id, second]) => momentAt(id, second)),
      {
        type: "path",
        id: "rightReach",
        during: spanOf(atMoment("begin"), atMoment("grasp")),
        pace: { type: "eased" },
        course: {
          type: "points",
          frame: onBody("rightHand"),
          in: TRIAL_WORLD,
          points: [
            { place: rightRest },
            { place: shift(glassStart, rightOffset) },
          ],
          attitude: stillAttitude,
        },
      },
      {
        type: "path",
        id: "rightLift",
        during: spanOf(atMoment("grasp", 0.05), atMoment("meet")),
        pace: { type: "eased" },
        course: {
          type: "points",
          frame: onBody("rightHand"),
          in: TRIAL_WORLD,
          points: [
            { place: shift(glassStart, rightOffset) },
            { place: shift(glassMeet, rightOffset) },
          ],
          attitude: stillAttitude,
        },
      },
      {
        type: "path",
        id: "rightReturn",
        during: spanOf(atMoment("give"), atMoment("home")),
        pace: { type: "eased" },
        course: {
          type: "points",
          frame: onBody("rightHand"),
          in: TRIAL_WORLD,
          points: [
            { place: shift(glassMeet, rightOffset) },
            { place: rightRest },
          ],
          attitude: stillAttitude,
        },
      },
      {
        type: "path",
        id: "leftApproach",
        during: spanOf(atMoment("begin"), atMoment("meet")),
        pace: { type: "eased" },
        course: {
          type: "points",
          frame: onBody("leftHand"),
          in: TRIAL_WORLD,
          points: [
            { place: leftRest },
            { place: shift(glassMeet, leftOffset) },
          ],
          attitude: stillAttitude,
        },
      },
      {
        type: "path",
        id: "leftPlace",
        during: spanOf(atMoment("give"), atMoment("down", -0.05)),
        pace: { type: "eased" },
        course: {
          type: "points",
          frame: onBody("leftHand"),
          in: TRIAL_WORLD,
          points: [
            { place: shift(glassMeet, leftOffset) },
            { place: shift(glassEnd, leftOffset) },
          ],
          attitude: stillAttitude,
        },
      },
      {
        type: "path",
        id: "leftReturn",
        during: spanOf(atMoment("down"), atMoment("home")),
        pace: { type: "eased" },
        course: {
          type: "points",
          frame: onBody("leftHand"),
          in: TRIAL_WORLD,
          points: [
            { place: shift(glassEnd, leftOffset) },
            { place: leftRest },
          ],
          attitude: stillAttitude,
        },
      },
      meetAt("tableA", spanOf(atMoment("begin"), atMoment("grasp", 0.05)), onTable(0, 0.3), onBody("glass", "base")),
      holds("rightHolds", "rightHand", rightOffset.y, "grasp", "give"),
      holds("leftHolds", "leftHand", leftOffset.y, "meet", "down"),
      meetAt("tableB", spanOf(atMoment("down", -0.05)), onTable(0.15, 0.3), onBody("glass", "base")),
      goalOnPlace("between", atMoment("meet"), onBody("glass"), glassMeet, 100),
      goalOnLevel("upright", spanOf(atMoment("grasp"), atMoment("down")), onBody("glass")),
      baseOf("rightWrist", "rightHand", spanOf(atMoment("begin"), atMoment("home")), [
        { at: atMoment("begin"), values: [{ of: "wrist", axis: "bend", value: 0, rate: 0 }] },
        { at: atMoment("grasp"), values: [{ of: "wrist", axis: "bend", value: 30, rate: 0 }] },
        { at: atMoment("home"), values: [{ of: "wrist", axis: "bend", value: 0, rate: 0 }] },
      ]),
    ],
  };
}
