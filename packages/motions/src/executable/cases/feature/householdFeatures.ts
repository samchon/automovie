import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import {
  AutoMovieArchetypeCleaning,
  AutoMovieArchetypePourVessel,
} from "@automovie/archetypes";

import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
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
 * down onto the board, an inhaler's mouthpiece reaches the mouth, and a
 * medicine cup's lip stays on the mouth from the raise through the tip.
 */
export function householdFeatures(): readonly IMotionFeatureCase[] {
  const laundry = (event: string): IMotionFeatureCase.IEvent =>
    at(event, "loadLaundry");
  return [
    {
      // Played through its playing, which names the action `loadLaundry`.
      name: "household-load-laundry",
      performers: [PERFORMER],
      props: [cloth()],
      composition: taken().play(
        AutoMovieMotionHumanHousehold.loadLaundryPlaying({
          bundle: "item",
          side: "right",
          baseSite: "face",
          receiving: world(
            { x: -0.15, y: 0.9, z: 0.4 },
            AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(180),
          ),
          approachSeconds: 0.8,
          dwellSeconds: 0.3,
          retractSeconds: 0.6,
        }),
      ).node,
      promises: [
        { type: "order", instants: [laundry("loaded"), laundry("released")] },
        {
          type: "meet",
          a: { type: "site", prop: "item", site: "face" },
          b: { type: "world", point: { x: -0.15, y: 0.9, z: 0.4 } },
          during: { type: "at", instants: [laundry("loaded")] },
        },
        held(laundry("loaded")),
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
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        {
          type: "travel",
          point: { type: "site", prop: "item", site: "grip" },
          from: at("scrubStart"),
          to: at("scrubEnd"),
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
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
          maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        held(at("cut")),
        held({ type: "film", bound: "end" }),
      ],
    },
    {
      name: "household-use-inhaler",
      performers: [PERFORMER],
      props: [slim(0.09, 0.015, AutoMovieGeometryQuaternion.identity())],
      composition: taken().play({
        name: "work",
        template: AutoMovieMotionHumanHousehold.useInhaler,
        params: {
          inhaler: "item",
          side: "right",
          mouth: { type: "site", site: "mouth" },
          sealed: atMouth(mouthpiece(0.015), UPRIGHT),
          lowered: lowered(atMouth(mouthpiece(0.015), UPRIGHT)),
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
    medicine(),
  ];
}

/**
 * A medicine cup taken by its handle is raised until its lip, on the rim
 * opposite the handle, rests on the mouth, tipped 30 degrees toward the face
 * about that lip, and lowered: the lip is on the mouth at the raise and at the
 * tip, and the cup stays in hand.
 */
function medicine(): IMotionFeatureCase {
  const model = requireArchetypeFixture(
    AutoMovieArchetypePourVessel.create({ kind: "cup", id: "cup" }),
  );
  const lip: IAutoMovieVector3 = model.affordances.find(
    (site) => site.id === "lip",
  )!.frame.translation;
  // Turned half round so the lip faces the mouth, then stood up in its frame.
  const facing: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    UPRIGHT,
    AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
  );
  const tipped: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-30),
    facing,
  );
  return {
    name: "household-take-medicine",
    performers: [PERFORMER],
    props: [AutoMovieMotionHumanObject.prop("item", model, { at: SHELF, yaw: 0 })],
    composition: taken("handle").play({
      name: "work",
      template: AutoMovieMotionHumanHousehold.takeMedicine,
      params: {
        cup: "item",
        side: "right",
        mouth: { type: "site", site: "mouth" },
        atLips: atMouth(lip, facing),
        tipped: atMouth(lip, tipped),
        lowered: lowered(atMouth(lip, facing)),
        raiseSeconds: 0.8,
        tipSeconds: 0.4,
        dwellSeconds: 0.5,
        lowerSeconds: 0.7,
      },
    }).node,
    promises: [
      { type: "order", instants: [at("atLips"), at("tipped"), at("lower")] },
      {
        type: "meet",
        a: { type: "site", prop: "item", site: "lip" },
        b: { type: "region", region: "mouth" },
        during: { type: "at", instants: [at("atLips"), at("tipped")] },
      },
      held({ type: "film", bound: "end" }),
    ],
  };
}

/** Stand, then take the object from the bench beside the right hand. */
function taken(handle: string = "grip"): AutoMovieMotionHumanChain {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 0.3 },
    })
    .play({
      name: "pickUp",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop: "item", handle, hand: "right" },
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
function at(event: string, action: string = "work"): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action };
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
          rotation: AutoMovieGeometryQuaternion.identity(),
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
 * that sets a point of an object, turned by `rotation`, on the mouth.
 */
function atMouth(
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieRigidTransform {
  const turned: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    rotation,
    point,
  );
  return {
    position: { x: -turned.x, y: -turned.y, z: -turned.z },
    rotation,
  };
}

/** The object lowered to the chest, ahead of and below the mouth. */
function lowered(sealed: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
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
  rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity(),
): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: { position, rotation } };
}

function pose(
  x: number,
  y: number,
  z: number,
  rotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity(),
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

/** An object's +Y stood up in the mouth's frame, where up is -Z. */
const UPRIGHT: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({
  x: 1,
  y: 0,
  z: 0,
})(-90);

/** A long object laid level, its +Y ahead. */
const LAID: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({
  x: 1,
  y: 0,
  z: 0,
})(90);
