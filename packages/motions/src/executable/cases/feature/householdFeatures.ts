import { AutoMovieArchetypeCleaning } from "@automovie/archetypes";
import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanHousehold } from "../../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A held household object keeps its grip through its work: the laundry leaves
 * the hand where it is set down, a sponge scrubs out and back, a knife comes
 * down onto the board, and an inhaler's mouthpiece reaches the mouth.
 */
export function householdFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "household-load-laundry",
      performers: [PERFORMER],
      props: [cloth()],
      composition: taken().play({
        name: "work",
        template: AutoMovieMotionHumanHousehold.loadLaundry,
        params: {
          bundle: "item",
          side: "right",
          baseSite: "face",
          receiving: world(
            { x: -0.15, y: 0.9, z: 0.4 },
            AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(180),
          ),
          approachSeconds: 0.8,
          dwellSeconds: 0.3,
          retractSeconds: 0.6,
        },
      }).node,
      promises: [
        { type: "order", instants: [at("loaded"), at("released")] },
        {
          type: "meet",
          a: { type: "site", prop: "item", site: "face" },
          b: { type: "world", point: { x: -0.15, y: 0.9, z: 0.4 } },
          during: { type: "at", instants: [at("loaded")] },
        },
        held(at("loaded")),
        {
          type: "contact",
          part: "rightHand",
          with: "item",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    },
    {
      name: "household-wash-dish",
      performers: [PERFORMER],
      props: [sponge()],
      composition: taken().play({
        name: "work",
        template: AutoMovieMotionHumanHousehold.washDish,
        params: {
          sponge: "item",
          side: "right",
          dish: world({ x: -0.15, y: 0.87, z: 0.35 }),
          contact: pose(0, 0, -0.04),
          far: pose(0, 0, 0.04),
          clear: pose(0, 0.05, -0.04),
          approachSeconds: 0.7,
          outSeconds: 0.4,
          backSeconds: 0.4,
          liftSeconds: 0.5,
        },
      }).node,
      promises: [
        {
          type: "order",
          instants: [at("scrubStart"), at("scrubTurn"), at("scrubEnd")],
        },
        {
          type: "travel",
          point: { type: "site", prop: "item", site: "grip" },
          from: at("scrubStart"),
          to: at("scrubTurn"),
          measure: "floor",
          minimum: AutoMovieCoreFilmTolerance.REFINEMENT,
        },
        {
          type: "travel",
          point: { type: "site", prop: "item", site: "grip" },
          from: at("scrubStart"),
          to: at("scrubEnd"),
          measure: "distance",
          maximum: AutoMovieCoreFilmTolerance.SITE,
        },
        held(at("scrubTurn")),
        held({ type: "film", bound: "end" }),
      ],
    },
    {
      name: "household-chop-on-board",
      performers: [PERFORMER],
      props: [slim(0.28, 0.012, LAID)],
      composition: taken().play({
        name: "work",
        template: AutoMovieMotionHumanHousehold.chopOnBoard,
        params: {
          knife: "item",
          side: "right",
          board: world({ x: -0.12, y: 0.87, z: 0.22 }),
          raised: pose(0, 0.1, 0, LAID),
          cut: pose(0, 0.012, 0.02, LAID),
          clear: pose(0, 0.04, 0.02, LAID),
          raiseSeconds: 0.5,
          cutSeconds: 0.25,
          liftSeconds: 0.35,
        },
      }).node,
      promises: [
        { type: "order", instants: [at("raised"), at("cut")] },
        {
          type: "travel",
          point: { type: "site", prop: "item", site: "grip" },
          from: at("raised"),
          to: at("cut"),
          measure: "height",
          maximum: -AutoMovieCoreFilmTolerance.REFINEMENT,
        },
        held(at("cut")),
        held({ type: "film", bound: "end" }),
      ],
    },
    {
      name: "household-use-inhaler",
      performers: [PERFORMER],
      props: [slim(0.09, 0.015, AutoMovieCoreQuaternion.identity())],
      composition: taken().play({
        name: "work",
        template: AutoMovieMotionHumanHousehold.useInhaler,
        params: {
          inhaler: "item",
          side: "right",
          mouth: { type: "site", site: "mouth" },
          sealed: atMouth(mouthpiece(0.015)),
          lowered: lowered(mouthpiece(0.015)),
          press: { type: "pose", digit: "index", flexion: [20, 15, 5] },
          raiseSeconds: 0.8,
          pressSeconds: 0.25,
          releaseSeconds: 0.3,
          lowerSeconds: 0.7,
        },
      }).node,
      promises: [
        { type: "order", instants: [at("sealed"), at("actuated")] },
        {
          type: "meet",
          a: { type: "site", prop: "item", site: "mouthpiece" },
          b: { type: "region", region: "mouth" },
          during: { type: "at", instants: [at("sealed"), at("actuated")] },
        },
        held({ type: "film", bound: "end" }),
      ],
    },
  ];
}

/** Stand, then take the object from the bench beside the right hand. */
function taken(): AutoMovieMotionHumanChain {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 0.3 },
    })
    .play({
      name: "pickUp",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop: "item", handle: "grip", hand: "right" },
    });
}

/** The right hand grips the object at an instant. */
function held(instant: IMotionFeatureCase.Instant): IMotionFeaturePromise {
  return {
    type: "contact",
    part: "rightHand",
    kind: "grip",
    with: "item",
    open: true,
    during: { type: "at", instants: [instant] },
  };
}

/** An event of the household action. */
function at(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "work" };
}

function cloth(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    "item",
    requireArchetypeFixture(
      AutoMovieArchetypeCleaning.create({ kind: "cloth" }),
    ),
    { at: SHELF, yaw: 0 },
  );
}

function sponge(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    "item",
    requireArchetypeFixture(
      AutoMovieArchetypeCleaning.create({ kind: "sponge" }),
    ),
    { at: SHELF, yaw: 0 },
  );
}

/**
 * A slim object: a capsule along its +Y, its `grip` on its right side and its
 * `mouthpiece` jutting from its near side as an inhaler's does.
 */
function slim(
  length: number,
  radius: number,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionHumanProp {
  const x: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  return {
    subject: "item",
    frame: { position: SHELF, rotation },
    points: {},
    shapes: [
      {
        id: "body",
        material: "wood",
        transform: {
          position: { x: 0, y: length / 2, z: 0 },
          rotation: AutoMovieCoreQuaternion.identity(),
        },
        kind: "capsule",
        radius,
        halfLength: Math.max(0, length / 2 - radius),
      },
    ],
    affordances: [
      toolCaseContact(
        "mouthpiece",
        "surface",
        mouthpiece(radius),
        { x: 0, y: 0, z: -1 },
        x,
      ),
      toolCaseContact(
        "grip",
        "handle",
        { x: -radius, y: length / 2, z: 0 },
        { x: -1, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { grip: "power", aperture: 2 * radius, length: Math.min(0.1, length) },
      ),
    ],
  };
}

/** An inhaler's mouthpiece juts 30 mm past its canister. */
function mouthpiece(radius: number): IAutoMovieVector3 {
  return { x: 0, y: radius, z: -radius - 0.03 };
}

/**
 * The pose in the mouth's frame (+Y out of the face, +X to the left, +Z down)
 * that sets a point of an upright object on the mouth.
 */
function atMouth(point: IAutoMovieVector3): IAutoMovieRigidTransform {
  const rotation: IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90);
  const turned: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    rotation,
    point,
  );
  return {
    position: { x: -turned.x, y: -turned.y, z: -turned.z },
    rotation,
  };
}

/** The object lowered to the chest, ahead of and below the mouth. */
function lowered(point: IAutoMovieVector3): IAutoMovieRigidTransform {
  const sealed: IAutoMovieRigidTransform = atMouth(point);
  return {
    rotation: sealed.rotation,
    position: {
      x: sealed.position.x,
      y: sealed.position.y + 0.15,
      z: sealed.position.z + 0.25,
    },
  };
}

function world(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity(),
): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: { position, rotation } };
}

function pose(
  x: number,
  y: number,
  z: number,
  rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity(),
): IAutoMovieRigidTransform {
  return { position: { x, y, z }, rotation };
}

/** The one person. */
const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};

/** The bench beside the right hand. */
const SHELF: IAutoMovieVector3 = { x: -0.25, y: 0.95, z: 0.3 };

/** A long object laid level, its +Y ahead. */
const LAID: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle({
  x: 1,
  y: 0,
  z: 0,
})(90);
