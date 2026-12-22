import {
  AutoMovieArchetypeLadder,
  AutoMovieArchetypePullUpBar,
  AutoMovieArchetypeTree,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanBar } from "../../../templates/activity/exercise/AutoMovieMotionHumanBar";
import { AutoMovieMotionHumanLadderTreeClimb } from "../../../templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb";
import { AutoMovieMotionHumanLedge } from "../../../templates/locomotion/climbing/AutoMovieMotionHumanLedge";
import { AutoMovieMotionHumanTerrain } from "../../../templates/locomotion/terrain/AutoMovieMotionHumanTerrain";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { barFeatures } from "./barFeatures";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface IClimbStage {
  bar?: barFeatures.GymBar;
  stay?: barFeatures.HangingEntry;
  ladder?: Omit<AutoMovieArchetypeLadder.IParams, "location" | "id" | "kind" | "rungs"> & { seed?: number };
  tree?: Omit<AutoMovieArchetypeTree.IBranches, "branches" | "branchHeight"> & { seed?: number };
  scramble?: Omit<AutoMovieMotionHumanTerrain.IScramble, "on">;
  slideOff?: {
    seatDurations: readonly [number, number, number];
    seatBear?: number;
    slide: Omit<AutoMovieMotionHumanTerrain.ISlideOff, "on">;
  };
  drop?: Pick<AutoMovieMotionHumanLadderTreeClimb.IBranchDrop, "recover">;
}

/**
 * Hanging by the hands and letting go. A held hang keeps both grips on the
 * rim for its whole length and ends hanging; a drop keeps them until it
 * releases, then lands on both feet and stands.
 *
 * The rim is a bar the performer first takes and stays hanging from.
 */
export function climbFeatures(stage: IClimbStage = {}): readonly IMotionFeatureCase[] {
  const barProp = () => rim(stage.bar ?? DEFAULT_GYM_BAR);
  const stayEntry = () => stage.stay ?? DEFAULT_STAY;
  const startHang = () => hung(stayEntry());
  const gripsOf = () => AutoMovieMotionHumanBar.grips({ bar: RIM, grip: stayEntry().grip, width: stayEntry().width });
  return [
    {
      name: "climb-ledge-hang",
      location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 53, column: 7 },
      performers: [PERFORMER],
      get props() { return [barProp()]; },
      get composition() {
        return startHang().play({
          id: "hang",
          location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 59, column: 11 },
          ...AutoMovieMotionHumanLedge.hang({ grips: gripsOf(), hold: 1 }),
        });
      },
      promises: [
        // The rim is taken by a pull-up, and the held hang follows it.
        {
          type: "order",
          instants: ["top1", "hanging"],
        },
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
      location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 81, column: 7 },
      performers: [PERFORMER],
      props: [ledge()],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "scramble",
          location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 87, column: 11 },
          ...AutoMovieMotionHumanTerrain.scramble({
            ...(stage.scramble ?? DEFAULT_SCRAMBLE),
            on: { kind: "prop", subject: "ledge", point: "top" },
          }),
        });
      },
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
      location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 118, column: 7 },
      performers: [{ ...PERFORMER, at: { x: 0, y: 0, z: 0.35 }, yaw: 180 }],
      get props() {
        const { seed, ...rest } = stage.ladder ?? DEFAULT_LADDER;
        const location = { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 124, column: 9 };
        return [
          AutoMovieMotionHumanObject.prop({
            id: "ladder",
            location,
            subject: AutoMovieArchetypeLadder.create({ ...rest, id: "ladder", kind: "fixed", rungs: 10, location }, seed),
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
            fixed: true,
          }),
        ];
      },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "climb",
        location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 136, column: 9 },
        ...AutoMovieMotionHumanLadderTreeClimb.climbLadder({
          ladder: "ladder",
          rungs: 3,
          holds: { prefix: "rung", rails: ["leftRail", "rightRail"] },
          lead: "right",
          facing: 35,
          grips: "rungs",
          seconds: 12,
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
      location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 165, column: 7 },
      performers: [{ ...PERFORMER, at: { x: 0, y: 0, z: 0.35 }, yaw: 180 }],
      get placement(): NonNullable<IMotionFeatureCase["placement"]> {
        const { seed, ...rest } = stage.ladder ?? DEFAULT_LADDER;
        const location = { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 170, column: 9 };
        const model = AutoMovieArchetypeLadder.create({ ...rest, id: "ladder", kind: "fixed", rungs: 4, location }, seed);
        return {
          model,
          site: "rung4",
          place: (rung4) => ({
            props: [
              AutoMovieMotionHumanObject.prop({
                id: "ladder",
                location,
                subject: model,
                frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
                fixed: true,
              }),
              deck(rung4.y),
            ],
          }),
        };
      },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "climb",
        location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 191, column: 9 },
        ...AutoMovieMotionHumanLadderTreeClimb.climbLadderAccess({
          ladder: "ladder",
          rungs: 3,
          landing: { prop: "deck", point: "top" },
          holds: { prefix: "rung", rails: ["leftRail", "rightRail"] },
          lead: "right",
          facing: 35,
          grips: "rungs",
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
      location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 224, column: 7 },
      performers: [{ ...PERFORMER, at: { x: 0, y: 0, z: 0.6 }, yaw: 180 }],
      get props() {
        const { seed, ...rest } = stage.tree ?? DEFAULT_TREE;
        const location = { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 230, column: 9 };
        return [
          AutoMovieMotionHumanObject.prop({
            id: "tree",
            location,
            subject: AutoMovieArchetypeTree.create(
              {
                ...rest,
                location,
                kind: "whiteOak",
                branches: 2,
                branchHeight: 1.8,
              },
              seed,
            ),
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
            fixed: true,
          }),
        ];
      },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "climb",
        location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 251, column: 9 },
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
          location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 279, column: 11 },
          performers: [PERFORMER],
          get props() { return [barProp()]; },
          get composition() {
            const grips = gripsOf();
            return startHang().play({
              id: "shimmy",
              location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 285, column: 15 },
              ...AutoMovieMotionHumanLedge.shimmy({
                grips,
                next: { left: along(grips.left), right: along(grips.right) },
                lead,
                shift: 0.3,
                leadReach: 0.6,
                transfer: 0.3,
                followReach: 0.6,
                hold: 0.5,
              }),
            });
          },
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
      location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 346, column: 7 },
      performers: [PERFORMER],
      props: [{ ...ledge(), frame: TABLE_BEHIND }],
      get composition() {
        const spec = stage.slideOff ?? DEFAULT_SLIDE_OFF;
        const seated = seatedContacts(spec.slide.insets);
        return AutoMovieMotionHumanChain.subject("a")
          .play({
            id: "seat",
            location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 356, column: 13 },
            ...AutoMovieMotionHumanTerrain.support({
              on: { kind: "prop", subject: "ledge", point: "top" },
              stances: [
                { contacts: FEET, duration: spec.seatDurations[0] },
                {
                  contacts: [...seated, ...FEET],
                  duration: spec.seatDurations[1],
                  ...(spec.seatBear === undefined ? {} : { bear: spec.seatBear }),
                },
                { contacts: seated, free: ["leftFoot", "rightFoot"], duration: spec.seatDurations[2] },
              ],
              ends: { kind: "seated" },
            }),
          })
          .play({
            id: "slide",
            location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 369, column: 13 },
            ...AutoMovieMotionHumanTerrain.slideOff({
              ...spec.slide,
              on: { kind: "prop", subject: "ledge", point: "top" },
            }),
          });
      },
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
        location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 412, column: 9 },
        performers: [PERFORMER],
        get props() { return [barProp()]; },
        get composition() {
          return startHang().play({
            id: "ascend",
            location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 418, column: 13 },
            ...template({
              grips: gripsOf(),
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
          });
        },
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
        ["ledge-drop-down", AutoMovieMotionHumanLedge.dropDown],
        ["branch-drop", AutoMovieMotionHumanLadderTreeClimb.dropFromBranch],
      ] as const
    ).map(
      ([label, template]): IMotionFeatureCase => ({
        name: `climb-${label}`,
        location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 472, column: 9 },
        performers: [PERFORMER],
        get props() { return [barProp()]; },
        get composition() {
          return startHang().play({
            id: "drop",
            location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 479, column: 13 },
            ...template({
              holdSeconds: 0.5,
              recover: stage.drop?.recover ?? 0.6,
            }),
          });
        },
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

/** The landing, level with the top rung, its near edge at the ladder. */
function deck(y: number): IAutoMovieMotionPerformance.IProp {
  const location: IAutoMovieCompilerLocation = { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 513, column: 3 };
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
      position: { x: 0, y, z: 0 },
      rotation: IDENTITY,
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
              rest: { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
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
  const location: IAutoMovieCompilerLocation = { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 553, column: 3 };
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
      rotation: IDENTITY,
    },
    fixed: true,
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
              rest: { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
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
function hung(stay: barFeatures.HangingEntry) {
  return AutoMovieMotionHumanChain.subject("a").play({
    id: "takeRim",
    location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 595, column: 5 },
    ...AutoMovieMotionHumanBar.pullUp({ ...stay, bar: RIM, count: 1 }),
  });
}

function rim(bar: barFeatures.GymBar): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: SUBJECT,
    location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 603, column: 5 },
    subject: AutoMovieArchetypePullUpBar.create(bar),
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    fixed: true,
  });
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** The rim prop's subject. */
const SUBJECT: string = "apparatus";

const RIM = { type: "site", entity: SUBJECT, site: "bar" } as const;

/**
 * Shift one grip target 0.2 m along the world's x axis (the direction the bar
 * runs across the performer), preserving its lateral separation and attitude.
 */
function along(of: ReturnType<typeof AutoMovieMotionHumanBar.grips>["left"]) {
  return {
    type: "offset",
    of,
    transform: {
      position: { x: 0.2, y: 0, z: 0 },
      rotation: IDENTITY,
    },
    axes: "world",
  } as const;
}

const HANDS = ["leftHand", "rightHand"] as const;

const FEET = [
  { part: "leftFoot", kind: "bear" },
  { part: "rightFoot", kind: "bear" },
] as const;

/** The seat and both palms on the table at distinct longitudinal offsets from its edge. */
function seatedContacts(insets: AutoMovieMotionHumanTerrain.ISlideOff["insets"]) {
  return [
    { part: "seat" as const, kind: "bear" as const, target: "on" as const, inset: insets.seat },
    { part: "leftHand" as const, kind: "bear" as const, target: "on" as const, inset: insets.palms },
    { part: "rightHand" as const, kind: "bear" as const, target: "on" as const, inset: insets.palms },
  ];
}

/** The table stands behind the performer, its edge toward them. */
const TABLE_BEHIND = {
  position: { x: 0, y: 0.6, z: -0.2 },
  rotation: IDENTITY,
};

/** A sole's place on top of the rim, past it from the performer. */
function onTop(x: number) {
  return {
    type: "offset",
    of: RIM,
    transform: {
      position: { x, y: 0, z: 0.34 },
      rotation: IDENTITY,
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

const DEFAULT_GYM_BAR: barFeatures.GymBar = {
  location: { file: "packages/motions/src/executable/cases/feature/climbFeatures.ts", line: 716, column: 3 },
  kind: "gym",
  height: 2.07,
  length: 1.15,
  diameter: 0.031,
  upright: 0.03,
  mass: 27.5,
};

const DEFAULT_STAY: barFeatures.HangingEntry = {
  grip: "overhand",
  width: 0.6,
  mount: { reach: 0.4, lift: 0.3, elevation: 20 },
  out: 0.8,
  back: 0.7,
  shoulder: 135,
  elbow: 110,
  spread: 45,
};

const DEFAULT_LADDER: NonNullable<IClimbStage["ladder"]> = {
  width: 0.41,
  rungDiameter: 0.03,
  mass: 1.5,
  seed: 1,
};

const DEFAULT_TREE: NonNullable<IClimbStage["tree"]> = {
  branchGap: 0.75,
  branchLength: 2,
  branchDiameter: 0.14,
  divergence: 137.5,
  seatOut: 0.45,
  rupture: 57e6,
  seed: 1,
};

const DEFAULT_SCRAMBLE: NonNullable<IClimbStage["scramble"]> = {
  durations: [0.4, 0.3, 0.4, 0.5, 0.3, 0.4, 0.4, 0.4],
  lift: 0.1,
  insets: { palms: 0.3, knee: 0.15, feet: 0.2 },
};

const DEFAULT_SLIDE_OFF: NonNullable<IClimbStage["slideOff"]> = {
  seatDurations: [0.3, 0.4, 0.3],
  slide: {
    durations: [0.3, 0.5, 0.4],
    bear: 0.25,
    insets: { seat: 0.2, palms: 0.1 },
  },
};
