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
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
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
      name: "household-load-laundry",
      location: { file: "packages/motions/src/executable/cases/feature/householdFeatures.ts", line: 39, column: 7 },
      performers: [PERFORMER],
      props: [cloth()],
      composition: taken().play({
        id: "loadLaundry",
        location: { file: "packages/motions/src/executable/cases/feature/householdFeatures.ts", line: 43, column: 9 },
        ...AutoMovieMotionHumanHousehold.loadLaundry({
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
      }),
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
      location: { file: "packages/motions/src/executable/cases/feature/householdFeatures.ts", line: 76, column: 7 },
      performers: [PERFORMER],
      props: [sponge()],
      composition: taken().play({
        id: "work",
        location: { file: "packages/motions/src/executable/cases/feature/householdFeatures.ts", line: 81, column: 9 },
        ...AutoMovieMotionHumanHousehold.washDish({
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
        }),
      }),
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
      location: { file: "packages/motions/src/executable/cases/feature/householdFeatures.ts", line: 122, column: 7 },
      performers: [PERFORMER],
      props: [slim(0.28, 0.012, LAID)],
      composition: taken().play({
        id: "work",
        location: { file: "packages/motions/src/executable/cases/feature/householdFeatures.ts", line: 127, column: 9 },
        ...AutoMovieMotionHumanHousehold.chopOnBoard({
          knife: "item",
          side: "right",
          board: world({ x: -0.12, y: 0.87, z: 0.22 }),
          raised: pose(0, 0.1, 0, LAID),
          cut: pose(0, 0.012, 0.02, LAID),
          clear: pose(0, 0.04, 0.02, LAID),
          raiseSeconds: 0.5,
          cutSeconds: 0.25,
          liftSeconds: 0.35,
        }),
      }),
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
      location: { file: "packages/motions/src/executable/cases/feature/householdFeatures.ts", line: 156, column: 7 },
      performers: [PERFORMER],
      props: [slim(0.09, 0.015, AutoMovieGeometryQuaternion.identity())],
      composition: taken().play({
        id: "work",
        location: { file: "packages/motions/src/executable/cases/feature/householdFeatures.ts", line: 161, column: 9 },
        ...AutoMovieMotionHumanHousehold.useInhaler({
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
        }),
      }),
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
    location: { file: "packages/motions/src/executable/cases/feature/householdFeatures.ts", line: 214, column: 5 },
    performers: [PERFORMER],
    props: [AutoMovieMotionHumanObject.prop({
      id: "item",
      location: { file: "packages/motions/src/executable/cases/feature/householdFeatures.ts", line: 218, column: 7 },
      subject: model,
      frame: { position: SHELF, rotation: AutoMovieGeometryQuaternion.identity() },
    })],
    composition: taken("handle").play({
      id: "work",
      location: { file: "packages/motions/src/executable/cases/feature/householdFeatures.ts", line: 224, column: 7 },
      ...AutoMovieMotionHumanHousehold.takeMedicine({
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
      }),
    }),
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
function taken(handle: string = "grip"): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("a")
    .play({
      id: "stand",
      location: { file: "packages/motions/src/executable/cases/feature/householdFeatures.ts", line: 256, column: 7 },
      ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
    })
    .play({
      id: "pickUp",
      location: { file: "packages/motions/src/executable/cases/feature/householdFeatures.ts", line: 261, column: 7 },
      ...AutoMovieMotionHumanHandling.pickUp({ prop: "item", handle, hand: "right" }),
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
  return AutoMovieMotionHumanObject.prop({
    id: "item",
    location: { file: "packages/motions/src/executable/cases/feature/householdFeatures.ts", line: 286, column: 5 },
    subject: requireArchetypeFixture(
      AutoMovieArchetypeCleaning.create({ kind: "cloth" }),
    ),
    frame: { position: SHELF, rotation: AutoMovieGeometryQuaternion.identity() },
  });
}

function sponge(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop({
    id: "item",
    location: { file: "packages/motions/src/executable/cases/feature/householdFeatures.ts", line: 297, column: 5 },
    subject: requireArchetypeFixture(
      AutoMovieArchetypeCleaning.create({ kind: "sponge" }),
    ),
    frame: { position: SHELF, rotation: AutoMovieGeometryQuaternion.identity() },
  });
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
