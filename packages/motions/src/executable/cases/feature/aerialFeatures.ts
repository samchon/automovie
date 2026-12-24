import { AutoMovieArchetypePlyoBox } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanAerial } from "../../../templates/locomotion/airborne/AutoMovieMotionHumanAerial";
import { actPromises as See } from "../internal/actPromises";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A two-foot jump rises to its height and comes down on the spot it was given, a
 * landing absorbs the arrival and ends standing, and a canopy slows a fall that
 * reaches the ground after it opens.
 */
export function aerialFeatures(): readonly IMotionFeatureCase[] {
  const land = (
    chain: AutoMovieMotionHumanChainCore,
    feet?: "both" | "left" | "right",
  ): AutoMovieMotionHumanChainCore =>
    chain.play({
      id: "land",
      location: here(),
      ...AutoMovieMotionHumanAerial.land(feet === undefined ? { recover: 0.6 } : { recover: 0.6, feet }),
    });
  return [
    {
      name: "aerial-jump-up",
      location: here(),
      performers: [PERFORMER],
      composition: land(
        AutoMovieMotionHumanChain.subject("a").play({
          id: "jump",
          location: here(),
          ...AutoMovieMotionHumanAerial.jump({ apex: 0.3, push: 0.5 }),
        }),
      ),
      promises: [
        { type: "order", instants: ["takeoff", "touchdown"] },
        {
          type: "travel",
          point: { type: "joint", bone: "hips" },
          from: { type: "film", bound: "start" },
          to: "takeoff",
          measure: "floor",
          maximum: Tolerance.FILM_SITE,
        },
        ...rises(APEX),
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "aerial-jump-to-spot",
      location: here(),
      performers: [PERFORMER],
      composition: land(
        AutoMovieMotionHumanChain.subject("a").play({
          id: "jump",
          location: here(),
          ...AutoMovieMotionHumanAerial.jump({
            apex: 0.3,
            push: 0.5,
            to: {
              type: "world",
              transform: { position: SPOT, rotation: UPRIGHT },
            },
          }),
        }),
      ),
      promises: [
        { type: "order", instants: ["takeoff", "touchdown"] },
        {
          type: "meet",
          a: { type: "root" },
          b: { type: "world", point: SPOT },
          during: { type: "at", instants: ["touchdown"] },
          on: "floor",
        },
        ...rises(APEX),
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "aerial-jump-deep-crouch",
      location: here(),
      performers: [PERFORMER],
      composition: land(
        AutoMovieMotionHumanChain.subject("a").play({
          id: "jump",
          location: here(),
          ...AutoMovieMotionHumanAerial.jump({ apex: APEX, push: 0.5, depth: 110, descent: 0.6, arms: false }),
        }),
      ),
      promises: [
        { type: "order", instants: ["takeoff", "touchdown"] },
        ...rises(APEX),
        ...See.crouches("a", 110, {
          type: "at", instants: [{ type: "share", from: { type: "film", bound: "start" }, to: "takeoff", share: 0.6 }],
        }),
        // The arms do not swing: both hands leave the floor below the chest.
        See.past(["a", "sternum"], ["a", "palmLeft"], See.UP, { type: "at", instants: ["takeoff", "apex"] }),
        See.past(["a", "sternum"], ["a", "palmRight"], See.UP, { type: "at", instants: ["takeoff", "apex"] }),
        { type: "end", base: "standing" },
      ],
    },
    {
      // The same jump with the arms swung up in the push.
      name: "aerial-jump-arms",
      location: here(),
      performers: [PERFORMER],
      composition: land(
        AutoMovieMotionHumanChain.subject("a").play({
          id: "jump",
          location: here(),
          ...AutoMovieMotionHumanAerial.jump({ apex: APEX, push: 0.5, arms: true }),
        }),
      ),
      promises: [
        { type: "order", instants: ["takeoff", "touchdown"] },
        ...rises(APEX),
        See.past(["a", "palmLeft"], ["a", "sternum"], See.UP, { type: "at", instants: ["takeoff"] }),
        See.past(["a", "palmRight"], ["a", "sternum"], See.UP, { type: "at", instants: ["takeoff"] }),
        { type: "end", base: "standing" },
      ],
    },
    {
      // A whole turn to the left about the long axis.
      name: "aerial-salto-twist",
      location: here(),
      performers: [PERFORMER],
      composition: land(
        AutoMovieMotionHumanChain.subject("a").play({
          id: "twist",
          location: here(),
          ...AutoMovieMotionHumanAerial.salto({ apex: 0.45, push: 0.5, shape: "straight", somersaults: 0, twists: 1 }),
        }),
      ),
      promises: [
        { type: "order", instants: ["takeoff", "closed", "opened", "touchdown"] },
        ...rises(0.45),
        {
          type: "circles", point: See.joint("a", "leftUpperArm"), about: See.joint("a", "neck"), along: See.UP, count: 1,
          during: { type: "between", from: "takeoff", to: "touchdown" },
        },
        // The left shoulder goes back first.
        See.past(See.joint("a", "rightUpperArm"), See.joint("a", "leftUpperArm"), { x: 0, y: 0, z: 1 }, {
          type: "at", instants: [{ type: "share", from: "takeoff", to: "touchdown", share: 0.25 }],
        }),
        // The head stays over the hips.
        See.past(See.joint("a", "neck"), See.joint("a", "hips"), See.UP, { type: "between", from: "takeoff", to: "touchdown" }, 0.3),
        { type: "end", base: "standing" },
      ],
    },
    ...(["left", "right"] as const).map(
      (foot): IMotionFeatureCase => ({
        name: `aerial-land-${foot}-foot`,
        location: here(),
        performers: [PERFORMER],
        composition: land(
          AutoMovieMotionHumanChain.subject("a").play({
            id: "jump",
            location: here(),
            ...AutoMovieMotionHumanAerial.jump({ apex: 0.3, push: 0.5 }),
          }),
          foot,
        ),
        promises: [
          { type: "order", instants: ["takeoff", "touchdown"] },
          // The bearing foot arrives on its ball, as the push left it, and
          // lies flat once the heel comes down.
          {
            type: "contact",
            part: foot === "left" ? "leftFoot" : "rightFoot",
            kind: "pivot",
            open: true,
            during: { type: "at", instants: ["touchdown"] },
          },
          {
            type: "contact",
            part: foot === "left" ? "leftFoot" : "rightFoot",
            kind: "plant",
            open: true,
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          },
          { type: "end", base: "standing" },
        ],
      }),
    ),
    {
      // A turn to the left about the axis from front to back.
      name: "aerial-salto-side",
      location: here(),
      performers: [PERFORMER],
      composition: land(
        AutoMovieMotionHumanChain.subject("a").play({
          id: "side",
          location: here(),
          ...AutoMovieMotionHumanAerial.salto({
            apex: 0.6, push: 0.5, shape: { both: { hip: 100, knee: 110 } }, somersaults: 1, axis: "sagittal",
          }),
        }),
      ),
      promises: [
        { type: "order", instants: ["takeoff", "closed", "opened", "touchdown"] },
        ...rises(0.6),
        {
          type: "circles", point: { type: "region", region: "crown" }, about: See.joint("a", "hips"), along: { x: 0, y: 0, z: 1 }, count: 1,
          during: { type: "between", from: "takeoff", to: "touchdown" },
        },
        // The head sets off to the left, and both knees are folded while the body is closed.
        See.past(["a", "crown"], See.joint("a", "hips"), { x: 1, y: 0, z: 0 }, {
          type: "at", instants: [{ type: "share", from: "takeoff", to: "touchdown", share: 0.25 }],
        }),
        ...See.crouches("a", 110, { type: "at", instants: ["closed"] }),
        { type: "end", base: "standing" },
      ],
    },
    {
      // A deep landing: the hips go down and come up again by most of what two knees bent by
      // 100 degrees take off a leg, which is 36 hundredths of it, and never bend further.
      name: "aerial-land-deep",
      location: here(),
      performers: [PERFORMER],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "jump", location: here(), ...AutoMovieMotionHumanAerial.jump({ apex: APEX, push: 0.5 }),
      }).play({
        id: "land", location: here(), ...AutoMovieMotionHumanAerial.land({ recover: 1.2, depth: 100 }),
      }),
      promises: [
        { type: "order", instants: ["takeoff", "touchdown", "settled"] },
        {
          type: "swings", point: See.joint("a", "hips"), along: { x: 0, y: -1, z: 0 }, count: 1, least: 0.25,
          during: { type: "between", from: "touchdown", to: "settled" },
        },
        ...(["leftLowerLeg", "rightLowerLeg"] as const).map((bone): IMotionFeaturePromise => ({
          type: "bend", bone, axis: "flexion", maximum: 100 + Tolerance.FILM_REFINEMENT_ANGLE,
          during: { type: "between", from: "touchdown", to: "settled" },
        })),
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "aerial-land-on-box",
      location: here(),
      performers: [PERFORMER],
      props: [socialActCase.fixture("box", AutoMovieArchetypePlyoBox.create({
        location: here(), kind: "wood", height: BOX, width: 0.7, depth: 0.55, mass: 19,
      }), socialActCase.at(SPOT.x, 0, SPOT.z))],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "jump",
        location: here(),
        ...AutoMovieMotionHumanAerial.jump({
          apex: BOX + 0.2, push: 0.5, to: { type: "world", transform: { position: { ...SPOT, y: BOX }, rotation: UPRIGHT } },
        }),
      }).play({
        id: "land", location: here(), ...AutoMovieMotionHumanAerial.land({ recover: 0.6, on: { kind: "prop", subject: "box" } }),
      }),
      promises: [
        { type: "order", instants: ["takeoff", "touchdown"] },
        ...rises(BOX + 0.2),
        ...(["leftFoot", "rightFoot"] as const).map((part): IMotionFeaturePromise => ({
          type: "contact", part, with: "box", open: true,
          during: { type: "between", from: "touchdown", to: { type: "film", bound: "end" } },
        })),
        See.lifts(See.root("a"), { type: "film", bound: "start" }, { type: "film", bound: "end" }, BOX),
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "aerial-canopy-descent",
      location: here(),
      performers: [{ ...PERFORMER, at: { x: 0, y: JUMP_HEIGHT, z: 0 } }],
      composition: land(
        AutoMovieMotionHumanChain.subject("a").play({
          id: "canopyDescent",
          location: here(),
          ...AutoMovieMotionHumanAerial.canopyDescent({
            drag: 0.7, canopy: { height: OPENING, drag: 88, inflation: INFLATION },
          }),
        }),
      ),
      promises: [
        {
          type: "order",
          instants: [
            { type: "film", bound: "start" },
            "deploy",
            "full",
            "touchdown",
          ],
        },
        // It opens at its height and takes its time to fill.
        {
          type: "travel", point: See.root("a"), measure: "height", from: { type: "film", bound: "start" }, to: "deploy",
          minimum: OPENING - JUMP_HEIGHT - 1, maximum: OPENING - JUMP_HEIGHT + 1,
        },
        { type: "last", from: "deploy", to: "full", minimum: INFLATION - Tolerance.FILM_REFINEMENT, maximum: INFLATION + Tolerance.FILM_REFINEMENT },
        // Ten seconds of free fall come within a tenth of the last speed, which weighs 60 to 90
        // kilograms against 0.7 square metres of drag: 37 to 45 metres a second.
        sinks({ type: "film", bound: "start" }, 10, 33, 46),
        // Under 88 square metres it is 3.3 to 4 metres a second.
        sinks("full", 5, 3.2, 4.2),
        { type: "end", base: "standing" },
      ],
    },
  ];
}

/** Both feet are off the floor at the top, and the root is these metres above where it left. */
function rises(metres: number): readonly IMotionFeaturePromise[] {
  return [
    See.flies("a", { type: "at", instants: ["apex"] }),
    {
      type: "travel", point: See.root("a"), measure: "height", from: "takeoff", to: "apex",
      minimum: metres - Tolerance.FILM_SITE, maximum: metres + Tolerance.FILM_SITE,
    },
  ];
}

/** In the second that opens so long after an instant the body falls by metres within a range. */
function sinks(of: IMotionFeatureCase.Instant, seconds: number, least: number, most: number): IMotionFeaturePromise {
  return {
    type: "travel", point: See.root("a"), measure: "height",
    from: { type: "after", of, seconds }, to: { type: "after", of, seconds: seconds + 1 }, minimum: -most, maximum: -least,
  };
}

/** The one person. */
const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};

/** A floor spot 0.6 m ahead and the heading kept there. */
const SPOT: IAutoMovieVector3 = { x: 0, y: 0, z: 0.6 };
const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };

/** Metres above the ground where the canopy descent starts and where the canopy opens, and its seconds to fill. */
const JUMP_HEIGHT: number = 1000;
const OPENING: number = 300;
const INFLATION: number = 2;

/** Metres of the box that is landed on. */
const BOX: number = 0.3;

/** Metres of the plain jumps. */
const APEX: number = 0.3;
