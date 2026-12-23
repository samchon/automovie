import {
  AutoMovieArchetypeLadder,
  AutoMovieArchetypePlyoBox,
  AutoMovieArchetypeTree,
  AutoMovieArchetypeWall,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionPerformance,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanLadderTreeClimb } from "../../../templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb";
import { AutoMovieMotionHumanLedge } from "../../../templates/locomotion/climbing/AutoMovieMotionHumanLedge";
import { AutoMovieMotionHumanTerrain } from "../../../templates/locomotion/terrain/AutoMovieMotionHumanTerrain";
import { actPromises as See } from "../internal/actPromises";
import { raisedLedge } from "../internal/raisedLedge";
import { socialActCase } from "../internal/socialActCase";
import type { barFeatures } from "./barFeatures";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface IClimbStage {
  bar?: barFeatures.GymBar;
  stay?: barFeatures.HangingEntry;
  ladder?: Omit<AutoMovieArchetypeLadder.IParams, "location" | "id" | "kind" | "rungs" | "spacing"> & { seed?: number };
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
 * Hanging by the hands, letting go, and climbing onto what stands above. A held hang keeps
 * both grips on the rim for its whole length and ends hanging; a drop keeps them until it
 * releases, then lands on both feet and stands. A climb ends with both soles at the stated
 * height: of the landing, the ledge, the rung or the branch.
 *
 * The rim is a bar the performer first takes and stays hanging from. Where they climb over
 * it, a landing lies behind it.
 */
export function climbFeatures(stage: IClimbStage = {}): readonly IMotionFeatureCase[] {
  const barProp = () => raisedLedge.pipe(stage.bar);
  const startHang = () => raisedLedge.hung("a", stage.stay);
  const gripsOf = () => raisedLedge.grips(stage.stay);
  return [
    {
      name: "climb-ledge-hang",
      location: here(),
      performers: [PERFORMER],
      get props() { return [barProp()]; },
      get composition() {
        return startHang().play({
          id: "hang",
          location: here(),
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
      // A scramble carries the body from the floor onto a ledge it faces, by both palms and
      // a knee.
      name: "climb-scramble-ledge",
      location: here(),
      performers: [PERFORMER],
      props: [ledge(LEDGE, "ahead")],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "scramble",
          location: here(),
          ...AutoMovieMotionHumanTerrain.scramble({
            ...(stage.scramble ?? DEFAULT_SCRAMBLE),
            on: { kind: "prop", subject: "ledge", point: "top" },
          }),
        });
      },
      promises: [
        { type: "order", instants: ["palms", "knee", "step", "feet", "handsFree", "stance3"] },
        ...HANDS.map((part): IMotionFeaturePromise => ({
          type: "contact", part, with: "ledge", open: true, during: { type: "between", from: "palms", to: "feet" },
        })),
        { type: "contact", part: "rightLowerLeg", with: "ledge", open: true, during: { type: "between", from: "knee", to: "step" } },
        standsAt(LEDGE.height, END),
        ...bothFeet("ledge"),
        // The hips end as far above the ledge as they began above the floor.
        See.lifts(See.joint("a", "hips"), START, FILM_END, LEDGE.height),
        { type: "end", base: "standing" },
      ],
    },
    {
      // A climb carries the body up the rungs and ends holding the ladder.
      name: "climb-ladder-up",
      location: here(),
      performers: [{ ...PERFORMER, at: { x: 0, y: 0, z: 0.35 }, yaw: 180 }],
      get props() { return [ladder(stage, 10)]; },
      solids: { ladder: rungShapes((stage.ladder ?? DEFAULT_LADDER).rungDiameter, 10) },
      composition: AutoMovieMotionHumanChain.subject("a").play({ id: "climb", location: here(), ...rungs(3) }),
      promises: [
        { type: "order", instants: ["move1", "move2"] },
        // One limb moves at a time, so three hold the body. The ground is one of their
        // supports until the second foot leaves it, at the fourth move.
        { type: "bears", parts: LIMBS, least: 3, on: ["ladder", "ground"], during: { type: "between", from: "handsOn", to: FILM_END } },
        { type: "bears", parts: LIMBS, least: 3, on: ["ladder"], during: { type: "between", from: "move4", to: FILM_END } },
        // Each hand is closed on its rung from the instant it takes it until it lets go.
        ...(["left", "right"] as const).flatMap((side) =>
          ["handsOn", ...[1, 2, 3].map((n) => `${side}HandContact${n}`)].map((from, held): IMotionFeaturePromise => ({
            type: "wraps", side, prop: "ladder",
            during: { type: "between", from, to: held === 3 ? FILM_END : `${side}HandRelease${held + 1}` },
          }))),
        // Each ankle ends above the third rung and below the fourth.
        ...ANKLES.flatMap((ankle) => [
          See.past(See.joint("a", ankle), See.siteOf("ladder", "rung3"), See.UP, END),
          See.past(See.siteOf("ladder", "rung4"), See.joint("a", ankle), See.UP, END),
        ]),
        ...bothFeet("ladder"),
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
    // Up three rungs and down again: from the third one back to the floor.
    {
      name: "climb-ladder-down",
      location: here(),
      performers: [{ ...PERFORMER, at: { x: 0, y: 0, z: 0.35 }, yaw: 180 }],
      get props() { return [ladder(stage, 10)]; },
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({ id: "climb", location: here(), ...rungs(3) })
        .play({ id: "descend", location: here(), ...rungs(-3) }),
      promises: [
        ...ANKLES.map((ankle) => See.past(See.joint("a", ankle), See.siteOf("ladder", "rung3"), See.UP, See.at(TOP))),
        See.lands("a", END),
        See.lifts(See.joint("a", "hips"), TOP, FILM_END, -2 * RUNG_SPACING),
      ],
    },
    // From standing on the landing, over its edge onto the rungs and down to the floor.
    {
      name: "climb-ladder-access-down",
      location: here(),
      performers: [{ ...PERFORMER, at: { x: 0, y: 4 * RUNG_SPACING, z: -0.4 }, yaw: 180 }],
      get props() { return [ladder(stage, 4), deck(4 * RUNG_SPACING)]; },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "climb",
        location: here(),
        ...AutoMovieMotionHumanLadderTreeClimb.climbLadderAccess({
          ...LADDER_HOLDS, rungs: -3, seconds: 16,
          landing: { prop: "deck", point: "surface", direction: "down" },
        }),
      }),
      promises: [
        { type: "order", instants: ["move1", "move2"] },
        standsAt(4 * RUNG_SPACING, { type: "at", instants: [START] }),
        See.lands("a", END),
        See.lifts(See.joint("a", "hips"), START, FILM_END, -4 * RUNG_SPACING),
        ...HANDS.map((part): IMotionFeaturePromise => ({ type: "contact", part, with: "ladder", open: false, during: END })),
        { type: "end", base: "standing" },
      ],
    },
    // Up three rungs onto the landing level with the fourth, ending standing there with
    // both hands free.
    {
      name: "climb-ladder-access",
      location: here(),
      performers: [{ ...PERFORMER, at: { x: 0, y: 0, z: 0.35 }, yaw: 180 }],
      get placement(): NonNullable<IMotionFeatureCase["placement"]> {
        const { seed, ...rest } = stage.ladder ?? DEFAULT_LADDER;
        const location = here();
        const model = AutoMovieArchetypeLadder.create({
          ...rest, id: "ladder", kind: "fixed", rungs: 4, spacing: RUNG_SPACING, location,
        }, seed);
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
        location: here(),
        ...AutoMovieMotionHumanLadderTreeClimb.climbLadderAccess({
          ...LADDER_HOLDS, rungs: 3, seconds: 16, landing: { prop: "deck", point: "surface" },
        }),
      }),
      promises: [
        { type: "order", instants: ["move1", "move2"] },
        standsAt(4 * RUNG_SPACING, END),
        ...bothFeet("deck"),
        See.lifts(See.joint("a", "hips"), START, FILM_END, 4 * RUNG_SPACING),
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
      location: here(),
      performers: [{ ...PERFORMER, at: { x: 0, y: 0, z: 0.6 }, yaw: 180 }],
      get props() { return [tree(stage)]; },
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "climb",
        location: here(),
        ...AutoMovieMotionHumanLadderTreeClimb.climbTree({ tree: "tree", to: 0, seconds: 12 }),
      }),
      promises: [
        // Each ankle ends between the two branches, and both feet stand on the tree.
        ...ANKLES.flatMap((ankle) => [
          See.past(See.joint("a", ankle), See.world(0, BRANCH_HEIGHT, 0), See.UP, END),
          See.past(See.world(0, BRANCH_HEIGHT + (stage.tree ?? DEFAULT_TREE).branchGap, 0), See.joint("a", ankle), See.UP, END),
        ]),
        ...bothFeet("tree"),
      ],
    },
    {
      // Up onto the lowest branch and back to the ground.
      name: "climb-tree-down",
      location: here(),
      performers: [{ ...PERFORMER, at: { x: 0, y: 0, z: 0.6 }, yaw: 180 }],
      get props() { return [tree(stage)]; },
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "climb", location: here(),
          ...AutoMovieMotionHumanLadderTreeClimb.climbTree({ tree: "tree", to: 0, seconds: 12 }),
        })
        .play({
          id: "descend", location: here(),
          ...AutoMovieMotionHumanLadderTreeClimb.climbTree({ tree: "tree", to: "ground", seconds: 12 }),
        }),
      promises: [
        ...ANKLES.map((ankle) => See.past(See.joint("a", ankle), See.world(0, BRANCH_HEIGHT, 0), See.UP, See.at(TOP))),
        See.lands("a", END),
        ...ANKLES.map((part): IMotionFeaturePromise => ({ type: "contact", part, with: "tree", open: false, during: END })),
      ],
    },
    ...(["left", "right"] as const).map(
      (lead): IMotionFeatureCase => {
        const leadHand = lead === "left" ? "leftHand" : "rightHand";
        const followHand = lead === "left" ? "rightHand" : "leftHand";
        // The left of someone who faces +Z is +X.
        const way = { x: lead === "left" ? 1 : -1, y: 0, z: 0 };
        return {
          name: `climb-ledge-shimmy-${lead}`,
          location: here(),
          performers: [PERFORMER],
          get props() { return [barProp()]; },
          get composition() {
            const grips = gripsOf();
            return startHang().play({
              id: "shimmy",
              location: here(),
              ...AutoMovieMotionHumanLedge.shimmy({
                grips,
                next: { left: along(grips.left, way.x), right: along(grips.right, way.x) },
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
              along: way,
              from: "leadRelease",
              to: "leadGrip",
              minimum: SHIMMIED - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
            },
            {
              type: "travel",
              point: { type: "joint", bone: followHand },
              along: way,
              from: "followRelease",
              to: "arrived",
              minimum: SHIMMIED - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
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
    // Seated on a ledge behind them with the palms beside the seat, somebody slides off it:
    // the seat and hands come away and both feet stand on the floor.
    {
      name: "climb-slide-off",
      location: here(),
      performers: [PERFORMER],
      props: [ledge(SEAT_LEDGE, "behind")],
      get composition() {
        const spec = stage.slideOff ?? DEFAULT_SLIDE_OFF;
        const seated = seatedContacts(spec.slide.insets);
        return AutoMovieMotionHumanChain.subject("a")
          .play({
            id: "seat",
            location: here(),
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
            location: here(),
            ...AutoMovieMotionHumanTerrain.slideOff({
              ...spec.slide,
              on: { kind: "prop", subject: "ledge", point: "top" },
            }),
          });
      },
      promises: [
        // Seated first, then off: the seat is on the ledge while they brace, and the hips
        // clear it at the end.
        ...(["seat", "leftHand", "rightHand"] as const).map(
          (part): IMotionFeaturePromise => ({
            type: "contact", part, with: "ledge", open: true, during: { type: "at", instants: ["braced"] },
          }),
        ),
        See.lands("a", END),
        See.past(["a", "seat"], See.world(0, SEAT_LEDGE.height, 0), See.UP, END),
        ...ANKLES.map((part): IMotionFeaturePromise => ({ type: "contact", part, open: true, during: END })),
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
    // A mantle and a climb-up put both feet on the landing before either hand lets go, and
    // end crouched and standing there.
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
        location: here(),
        performers: [PERFORMER],
        get props() { return [barProp(), raisedLedge.landing(stage.bar)]; },
        get composition() {
          return startHang().play({
            id: "ascend",
            location: here(),
            ...template({
              grips: gripsOf(),
              feet: { left: raisedLedge.onTop(0.14, 0.28), right: raisedLedge.onTop(-0.14, 0.28) },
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
          // Both soles are on the landing's floor from the moment the hands let go.
          standsAt((stage.bar ?? raisedLedge.GYM_BAR).height, {
            type: "between", from: "handsFree", to: FILM_END,
          }),
          ...ANKLES.map((part): IMotionFeaturePromise => ({
            type: "contact", part, with: raisedLedge.LANDING, open: true,
            during: { type: "between", from: "handsFree", to: FILM_END },
          })),
          // Crouched is past a right angle at both knees. Standing is as tall over the landing
          // as over the ground before the climb.
          ...(end === "crouched" ? See.crouches("a", 90, END)
            : [See.lifts(See.joint("a", "hips"), START, FILM_END, (stage.bar ?? raisedLedge.GYM_BAR).height)]),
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
        location: here(),
        performers: [PERFORMER],
        get props() { return [barProp()]; },
        get composition() {
          return startHang().play({
            id: "drop",
            location: here(),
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
          // The bar is out of reach of anybody who stands under it, so the body has come down.
          See.lands("a", END),
          { type: "end", base: "standing" },
        ],
      }),
    ),
  ];
}

const LADDER_HOLDS = {
  ladder: "ladder", holds: { prefix: "rung", rails: ["leftRail", "rightRail"] }, lead: "right", facing: 35, grips: "rungs",
} as const;

/** Up, or down where it is negative, this many rungs in four seconds each. */
function rungs(count: number) {
  return AutoMovieMotionHumanLadderTreeClimb.climbLadder({ ...LADDER_HOLDS, rungs: count, seconds: 4 * Math.abs(count) });
}

function ladder(stage: IClimbStage, count: number): IAutoMovieMotionPerformance.IProp {
  const { seed, ...rest } = stage.ladder ?? DEFAULT_LADDER;
  return socialActCase.fixture("ladder", AutoMovieArchetypeLadder.create({
    ...rest, id: "ladder", kind: "fixed", rungs: count, spacing: RUNG_SPACING, location: here(),
  }, seed), socialActCase.at(0, 0, 0));
}

/** The bars of a ladder's rungs in its own frame, where they lie across +X. */
function rungShapes(diameter: number, count: number): readonly IAutoMoviePhysicalShape[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `rung${i + 1}`, material: "aluminium", kind: "capsule", radius: diameter / 2, halfLength: 0.2,
    transform: socialActCase.at(0, (i + 1) * RUNG_SPACING, 0, 90, { x: 0, y: 0, z: 1 }),
  }));
}

function tree(stage: IClimbStage): IAutoMovieMotionPerformance.IProp {
  const { seed, ...rest } = stage.tree ?? DEFAULT_TREE;
  return socialActCase.fixture("tree", AutoMovieArchetypeTree.create({
    ...rest, location: here(), kind: "whiteOak", branches: 2, branchHeight: BRANCH_HEIGHT,
  }, seed), socialActCase.at(0, 0, 0));
}

/** Both soles are at this height above the world's floor. */
function standsAt(height: number, during: IMotionFeatureCase.Span): IMotionFeaturePromise {
  const { FILM_SITE } = AutoMovieGeometryFilmToleranceOperations;
  return { type: "height", bones: ANKLES, during, minimum: height - FILM_SITE, maximum: height + FILM_SITE };
}

/** Both feet are on this prop at the end. */
function bothFeet(on: string): readonly IMotionFeaturePromise[] {
  return ANKLES.map((part) => ({ type: "contact", part, with: on, open: true, during: END }));
}

/** A boarded landing, level with the top rung, its near edge right behind the ladder. */
function deck(y: number): IAutoMovieMotionPerformance.IProp {
  const DEPTH: number = 1;
  const THICK: number = 0.2;
  // The rung that the landing stands behind is a bar about the ladder's own plane.
  const BEHIND: number = 0.02;
  return socialActCase.fixture("deck", AutoMovieArchetypePlyoBox.create({
    location: here(), id: "deck", kind: "wood", height: THICK, width: 1, depth: DEPTH, mass: 60,
  }), socialActCase.at(0, y - THICK, -BEHIND - DEPTH / 2));
}

/** A low wall on the floor whose near edge lies this far before the performer, or behind them. */
function ledge(size: ILedge, side: "ahead" | "behind"): IAutoMovieMotionPerformance.IProp {
  const front = side === "behind";
  return AutoMovieMotionHumanObject.prop({
    id: "ledge", location: here(), fixed: true,
    subject: AutoMovieArchetypeWall.create({
      location: here(), id: "ledge", kind: "low",
      height: size.height, length: 1.4, thickness: size.deep, mass: size.mass,
    }),
    frame: {
      position: { x: 0, y: 0, z: (front ? -1 : 1) * (size.away + size.deep / 2) },
      rotation: IDENTITY,
    },
    points: {
      top: {
        point: { x: 0, y: size.height, z: (front ? 1 : -1) * (size.deep / 2) },
        normal: { x: 0, y: 1, z: 0 },
      },
    },
  });
}

/** Metres of a low wall: its top above the floor, its way from the performer, its depth; its mass in kilograms. */
interface ILedge {
  height: number;
  away: number;
  deep: number;
  mass: number;
}

/** Knee-high, to climb onto, and thigh-high, to sit on. */
const LEDGE: ILedge = { height: 0.5, away: 0.4, deep: 1, mass: 1600 };
const SEAT_LEDGE: ILedge = { height: 0.6, away: 0.2, deep: 0.6, mass: 1200 };

/** Metres between two rungs: 12 in, the middle of 29 CFR 1910.23(b)(2). */
const RUNG_SPACING: number = 0.305;

/** Metres of the lowest branch's axis above the ground. */
const BRANCH_HEIGHT: number = 1.8;

const START = { type: "film", bound: "start" } as const;
const FILM_END = { type: "film", bound: "end" } as const;
const END = { type: "at", instants: [FILM_END] } as const satisfies IMotionFeatureCase.Span;
const ANKLES = ["leftFoot", "rightFoot"] as const;
const LIMBS = ["leftHand", "rightHand", ...ANKLES] as const;

/** The end of the way up, before the way down. */
const TOP = { type: "event", subject: "a", action: "climb", event: "end" } as const satisfies IMotionFeatureCase.IEvent;

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** The rim prop's subject. */
const SUBJECT: string = raisedLedge.PIPE;

/** Metres of the bar that a shimmy covers. */
const SHIMMIED: number = 0.2;

/**
 * Shift one grip target either way along the world's x axis (the direction the
 * bar runs across the performer), preserving its lateral separation and attitude.
 */
function along(of: ReturnType<typeof raisedLedge.grips>["left"], way: number) {
  return {
    type: "offset",
    of,
    transform: {
      position: { x: way * SHIMMIED, y: 0, z: 0 },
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
