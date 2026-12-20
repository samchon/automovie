import {
  AutoMovieArchetypeLadder,
  AutoMovieArchetypePullUpBar,
  AutoMovieArchetypeTree,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion, AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanBar } from "../../../templates/activity/exercise/AutoMovieMotionHumanBar";
import { AutoMovieMotionHumanLadderTreeClimb } from "../../../templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb";
import { AutoMovieMotionHumanLedge } from "../../../templates/locomotion/climbing/AutoMovieMotionHumanLedge";
import { AutoMovieMotionHumanTerrain } from "../../../templates/locomotion/terrain/AutoMovieMotionHumanTerrain";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Hanging by the hands and letting go. A held hang keeps both grips on the
 * rim for its whole length and ends hanging; a drop keeps them until it
 * releases, then lands on both feet and stands.
 *
 * The rim is a bar the performer first takes and stays hanging from.
 */
export function climbFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "climb-ledge-hang",
      location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 36, column: 7 },
      performers: [PERFORMER],
      props: [rim()],
      composition: hung().play({
        id: "hang",
        location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 41, column: 9 },
        ...AutoMovieMotionHumanLedge.hang({ grips: GRIPS, hold: 1 }),
      }),
      promises: [
        { type: "order", instants: ["hanging"] },
        ...HANDS.map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            kind: "grip",
            with: SUBJECT,
            open: true,
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          }),
        ),
        { type: "end", base: "hanging" },
      ],
    },
    {
      // A scramble carries the body from the floor onto a ledge it faces.
      name: "climb-scramble-ledge",
      location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 62, column: 7 },
      performers: [PERFORMER],
      props: [ledge()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "scramble",
        location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 67, column: 9 },
        ...AutoMovieMotionHumanTerrain.scramble({ on: { kind: "prop", subject: "ledge", point: "top" } }),
      }),
      promises: [
        { type: "order", instants: ["handsFree", "stance3"] },
        {
          type: "travel",
          point: { type: "joint", bone: "hips" },
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          measure: "height",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        ...(["leftFoot", "rightFoot"] as const).map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            open: true,
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          }),
        ),
        { type: "end", base: "standing" },
      ],
    },
    {
      // A climb carries the body up the rungs and ends holding the ladder.
      name: "climb-ladder-up",
      location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 94, column: 7 },
      performers: [{ ...PERFORMER, at: { x: 0, y: 0, z: 0.35 }, yaw: 180 }],
      props: [
        AutoMovieMotionHumanObject.prop({
          id: "ladder",
          location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 99, column: 11 },
          subject: requireArchetypeFixture(
            AutoMovieArchetypeLadder.create({ kind: "fixed" }),
          ),
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
          fixed: true,
        }),
      ],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "climb",
        location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 109, column: 9 },
        ...AutoMovieMotionHumanLadderTreeClimb.climbLadder({ ladder: "ladder", rungs: 3, seconds: 12 }),
      }),
      promises: [
        { type: "order", instants: ["move1", "move2"] },
        {
          type: "travel",
          point: { type: "joint", bone: "hips" },
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          measure: "height",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        ...HANDS.map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            kind: "grip",
            with: "ladder",
            open: true,
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          }),
        ),
      ],
    },
    // Up a three-rung ladder onto the landing at its top, ending standing
    // there with both hands free.
    {
      name: "climb-ladder-access",
      location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 138, column: 7 },
      performers: [{ ...PERFORMER, at: { x: 0, y: 0, z: 0.35 }, yaw: 180 }],
      props: [ladder(), deck()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "climb",
        location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 143, column: 9 },
        ...AutoMovieMotionHumanLadderTreeClimb.climbLadderAccess({
          ladder: "ladder",
          rungs: 3,
          landing: { prop: "deck", point: "top" },
          seconds: 16,
        }),
      }),
      promises: [
        { type: "order", instants: ["move1", "move2"] },
        {
          type: "travel",
          point: { type: "joint", bone: "hips" },
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          measure: "height",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        ...HANDS.map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            with: "ladder",
            open: false,
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          }),
        ),
        { type: "end", base: "standing" },
      ],
    },
    {
      // A tree climb carries the body from the ground up onto a branch.
      name: "climb-tree-up",
      location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 176, column: 7 },
      performers: [{ ...PERFORMER, at: { x: 0, y: 0, z: 0.6 }, yaw: 180 }],
      props: [
        AutoMovieMotionHumanObject.prop({
          id: "tree",
          location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 181, column: 11 },
          subject: AutoMovieArchetypeTree.create({
              location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 183, column: 15 },
              kind: "whiteOak",
              branches: 2,
              branchHeight: 1.8,
            }),
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
          fixed: true,
        }),
      ],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "climb",
        location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 194, column: 9 },
        ...AutoMovieMotionHumanLadderTreeClimb.climbTree({ tree: "tree", to: 0, seconds: 12 }),
      }),
      promises: [
        {
          type: "travel",
          point: { type: "joint", bone: "hips" },
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          measure: "height",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        ...(["leftFoot", "rightFoot"] as const).map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            open: true,
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          }),
        ),
      ],
    },
    ...(["left", "right"] as const).map(
      (lead): IMotionFeatureCase => {
        const leadHand = lead === "left" ? "leftHand" : "rightHand";
        const followHand = lead === "left" ? "rightHand" : "leftHand";
        return {
          name: `climb-ledge-shimmy-${lead}`,
          location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 222, column: 11 },
          performers: [PERFORMER],
          props: [rim()],
          composition: hung().play({
            id: "shimmy",
            location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 227, column: 13 },
            ...AutoMovieMotionHumanLedge.shimmy({
              grips: GRIPS,
              next: { left: ALONG, right: ALONG },
              lead,
              shift: 0.3,
              leadReach: 0.6,
              transfer: 0.3,
              followReach: 0.6,
              hold: 0.5,
            }),
          }),
          promises: [
            {
              type: "order",
              instants: ["leadRelease", "leadGrip", "followRelease", "arrived"],
            },
            {
              // The leading hand lets go and reaches the next grip, so it travels.
              type: "travel",
              point: { type: "joint", bone: leadHand },
              from: "leadRelease",
              to: "leadGrip",
              minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
            },
            {
              type: "travel",
              point: { type: "joint", bone: followHand },
              from: "followRelease",
              to: "arrived",
              minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
            },
            ...HANDS.map(
              (part): IMotionFeaturePromise => ({
                type: "contact",
                part,
                kind: "grip",
                with: SUBJECT,
                open: true,
                during: { type: "at", instants: ["arrived"] },
              }),
            ),
            {
              // The following hand stays on its old grip until it lets go.
              type: "contact",
              part: followHand,
              kind: "grip",
              with: SUBJECT,
              open: true,
              during: { type: "at", instants: ["leadRelease"] },
            },
            { type: "end", base: "hanging" },
          ],
        };
      },
    ),
    // Seated on a table's edge with the palms beside the seat, a slide off
    // takes the seat and hands away from it and stands on both feet.
    {
      name: "climb-slide-off",
      location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 287, column: 7 },
      performers: [PERFORMER],
      props: [{ ...ledge(), frame: TABLE_BEHIND }],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "seat",
          location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 293, column: 11 },
          ...AutoMovieMotionHumanTerrain.support({
            on: { kind: "prop", subject: "ledge", point: "top" },
            stances: [
              { contacts: FEET },
              { contacts: [...SEATED, ...FEET] },
              { contacts: SEATED },
            ],
            ends: { kind: "seated" },
          }),
        })
        .play({
          id: "slide",
          location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 306, column: 11 },
          ...AutoMovieMotionHumanTerrain.slideOff({ on: { kind: "prop", subject: "ledge", point: "top" } }),
        }),
      promises: [
        ...(["leftFoot", "rightFoot"] as const).map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            open: true,
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          }),
        ),
        ...(["seat", "leftHand", "rightHand"] as const).map(
          (part): IMotionFeaturePromise => ({
            type: "contact",
            part,
            open: false,
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          }),
        ),
        { type: "end", base: "standing" },
      ],
    },
    // A mantle and a climb-up put both feet on top before either hand lets go,
    // and end crouched and standing.
    ...(
      [
        ["mantle", AutoMovieMotionHumanLedge.mantle, "left", CROUCH, "crouched"],
        [
          "climb-up",
          AutoMovieMotionHumanLedge.climbUp,
          "right",
          UPRIGHT,
          "standing",
        ],
      ] as const
    ).map(
      ([label, template, lead, finishPose, end]): IMotionFeatureCase => ({
        name: `climb-ledge-${label}`,
        location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 345, column: 9 },
        performers: [PERFORMER],
        props: [rim()],
        composition: hung().play({
          id: "ascend",
          location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 350, column: 11 },
          ...template({
            grips: GRIPS,
            feet: { left: onTop(0.14), right: onTop(-0.14) },
            lead,
            pull: 0.5,
            step: 0.25,
            follow: 0.25,
            transfer: 0.25,
            settle: 0.25,
            pressPose: PRESS,
            stepPose: CROUCH,
            transferPose: CROUCH,
            finishPose,
          }),
        }),
        promises: [
          {
            type: "order",
            instants: ["pressed", "leadFootDown", "bothFeetDown", "handsFree"],
          },
          ...HANDS.map(
            (part): IMotionFeaturePromise => ({
              type: "contact",
              part,
              kind: "grip",
              with: SUBJECT,
              open: true,
              during: { type: "at", instants: ["bothFeetDown"] },
            }),
          ),
          ...(["leftFoot", "rightFoot"] as const).map(
            (part): IMotionFeaturePromise => ({
              type: "contact",
              part,
              open: true,
              during: { type: "at", instants: ["handsFree"] },
            }),
          ),
          { type: "end", base: end },
        ],
      }),
    ),
    ...(
      [
        [
          "ledge-drop-down",
          (): ReturnType<typeof hung> => hung(),
          AutoMovieMotionHumanLedge.dropDown,
        ],
        [
          "branch-drop",
          (): ReturnType<typeof hung> => hung(),
          AutoMovieMotionHumanLadderTreeClimb.dropFromBranch,
        ],
      ] as const
    ).map(
      ([label, start, template]): IMotionFeatureCase => ({
        name: `climb-${label}`,
        location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 409, column: 9 },
        performers: [PERFORMER],
        props: [rim()],
        composition: start().play({
          id: "drop",
          location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 414, column: 11 },
          ...template({ holdSeconds: 0.5 }),
        }),
        promises: [
          { type: "order", instants: ["release", "land", "arrive"] },
          ...HANDS.map(
            (part): IMotionFeaturePromise => ({
              type: "contact",
              part,
              kind: "grip",
              with: SUBJECT,
              open: true,
              during: { type: "between", from: "hang", to: "release" },
            }),
          ),
          ...(["leftFoot", "rightFoot"] as const).map(
            (part): IMotionFeaturePromise => ({
              type: "contact",
              part,
              kind: "plant",
              open: true,
              during: { type: "at", instants: ["arrive"] },
            }),
          ),
          { type: "end", base: "standing" },
        ],
      }),
    ),
  ];
}

/** A fixed ladder of four rungs, the fourth at the landing's height. */
function ladderModel() {
  return requireArchetypeFixture(
    AutoMovieArchetypeLadder.create({ kind: "fixed", rungs: 4 }),
  );
}

function ladder(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "ladder",
    location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 455, column: 5 },
    subject: ladderModel(),
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: true,
  });
}

/** The landing, level with the top rung, its near edge at the ladder. */
function deck(): IAutoMovieMotionPerformance.IProp {
  const location: IAutoMovieCompilerLocation = { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 464, column: 3 };
  const contact: IAutoMovieAffordance = toolCaseContact(
    "top",
    "surface",
    { x: 0, y: 0, z: -0.5 },
    { x: 0, y: 1, z: 0 },
    { x: 1, y: 0, z: 0 },
    { width: 1, depth: 1 },
  );
  return {
    id: "deck", location,
    frame: {
      position: {
        x: 0,
        y: ladderModel().affordance("rung4").frame.translation.y,
        z: 0,
      },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {},
    fixed: true,
    subject: {
      type: "supplied-model", id: "deck", location,
      source: {
        type: "rig",
        entity: {
          profile: null,
          rig: {
            id: "deck",
            bones: [{
              bone: "deck", parent: null, joint: { type: "fixed" },
              rest: AutoMovieGeometryTransform.identity(),
            }],
          },
          bodies: [], slots: [], effectors: [],
          sites: [{ id: contact.id, link: "deck", affordance: contact }],
        },
      },
    },
  };
}

/** A ledge whose level top starts ahead of the performer, at knee height. */
function ledge(): IAutoMovieMotionPerformance.IProp {
  const location: IAutoMovieCompilerLocation = { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 508, column: 3 };
  const contact: IAutoMovieAffordance = toolCaseContact(
    "top",
    "ledge",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 1, y: 0, z: 0 },
  );
  return {
    id: "ledge", location,
    frame: {
      position: { x: 0, y: 0.5, z: 0.4 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {
      top: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
    },
    subject: {
      type: "supplied-model", id: "ledge", location,
      source: {
        type: "rig",
        entity: {
          profile: null,
          rig: {
            id: "ledge",
            bones: [{
              bone: "ledge", parent: null, joint: { type: "fixed" },
              rest: AutoMovieGeometryTransform.identity(),
            }],
          },
          bodies: [], slots: [], effectors: [],
          sites: [{ id: contact.id, link: "ledge", affordance: contact }],
        },
      },
    },
  };
}

/** The performer takes the rim and stays hanging from it. */
function hung() {
  return AutoMovieMotionHumanChain.subject("a").play({
    id: "takeRim",
    location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 550, column: 5 },
    ...AutoMovieMotionHumanBar.pullUp({ bar: RIM, count: 1, stay: true }),
  });
}

function rim(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: SUBJECT,
    location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 558, column: 5 },
    subject: requireArchetypeFixture(AutoMovieArchetypePullUpBar.create({ kind: "gym" })),
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: true,
  });
}

/** The rim prop's subject. */
const SUBJECT: string = "apparatus";

const RIM = { type: "site", entity: SUBJECT, site: "bar" } as const;

/** Both hands keep the rim where the performer took it. */
const GRIPS = { left: RIM, right: RIM } as const;

/**
 * The next grip: the rim's place moved 0.2 m along the world's x axis, the
 * direction the bar runs across the performer.
 */
const ALONG = {
  type: "offset",
  of: RIM,
  transform: {
    position: { x: 0.2, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
  axes: "world",
} as const;

const HANDS = ["leftHand", "rightHand"] as const;

const FEET = [
  { part: "leftFoot", kind: "bear" },
  { part: "rightFoot", kind: "bear" },
] as const;

/** The seat and both palms on the table, back from its edge. */
const SEATED = (["seat", "leftHand", "rightHand"] as const).map((part) => ({
  part,
  kind: "bear" as const,
  target: "on" as const,
  inset: -0.5,
}));

/** The table stands behind the performer, its edge toward them. */
const TABLE_BEHIND = {
  position: { x: 0, y: 0.6, z: -0.2 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** A sole's place on top of the rim, past it from the performer. */
function onTop(x: number) {
  return {
    type: "offset",
    of: RIM,
    transform: {
      position: { x, y: 0, z: 0.34 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    axes: "world",
  } as const;
}

/** The shoulders over the rim, elbows bent. */
const PRESS: IAutoMovieMotionHumanExerciseKey.IKey = {
  pitch: 30,
  roll: 0,
  yaw: 0,
  lift: 0,
  joints: {
    leftUpperArm: [10, 15, 0],
    rightUpperArm: [10, 15, 0],
    leftLowerArm: [35, 0, 0],
    rightLowerArm: [35, 0, 0],
  },
};

/** The press with both legs folded under. */
const CROUCH: IAutoMovieMotionHumanExerciseKey.IKey = {
  ...PRESS,
  joints: {
    ...PRESS.joints,
    leftUpperLeg: [90, 8, 0],
    rightUpperLeg: [90, 8, 0],
    leftLowerLeg: [100, 0, 0],
    rightLowerLeg: [100, 0, 0],
  },
};

const UPRIGHT: IAutoMovieMotionHumanExerciseKey.IKey = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  lift: 0,
  joints: {},
};

const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};
