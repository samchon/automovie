import { AutoMovieArchetypeKerb } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanStandingTransitions as Standing } from "../../../templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";

/** Knees taken from a stand and kept, stances set against a force that is yet to come, and a kerb stepped over. */
export function standingTransitionFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(["right", "left"] as const).map(oneKnee),
    onHeels(),
    ...(["push", "impact"] as const).map(braced),
    ...(["right", "left"] as const).map(steppingOver),
  ];
}

/** One knee is on the floor beside a foot that never left it, and the trunk stands up over it. */
function oneKnee(knee: AutoMovieHumanSide): IMotionFeatureCase {
  const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(knee);
  const hold = 2;
  return standing(`standing-take-a-knee-${knee}`, Standing.takeAKnee({ ...KNEELING, kind: "one", knee, hold }), [
    actingOrder("stepBack", "kneeContact", "settled"),
    { type: "last", from: actingEvent("settled"), to: actingEvent("end"), minimum: hold - FRAME, maximum: hold + FRAME },
    ...grounded(knee, actingDuring("settled", "end")),
    // The other knee stays bent up over its own foot.
    {
      type: "past", point: { type: "joint", bone: `${other}LowerLeg` }, of: { type: "joint", bone: `${knee}LowerLeg` },
      along: UP, during: actingAt("settled", "end"), minimum: 0.7, per: { measures: ["shank"] },
    },
    { type: "travel", point: { type: "socket", socket: sided("sole", other) }, from: actingEvent("stepBack"), to: actingEvent("end"), maximum: SITE },
    upright(actingAt("settled", "end")),
    { type: "end", base: "kneeling" },
  ]);
}

/** Both knees are down, one after the other, and then the seat is on the heels. */
function onHeels(): IMotionFeatureCase {
  const held = actingDuring("seatOnHeels", "end");
  return standing("standing-kneel-sit", Standing.kneelSit({ ...KNEELING, knee: "right", hold: 2 }), [
    actingOrder("stepBack", "kneeContact", "secondKnee", "seatOnHeels"),
    ...grounded("right", held), ...grounded("left", held),
    // The hips go down behind the knees until the thighs lie on the calves.
    {
      type: "past", point: HIPS, of: { type: "joint", bone: "rightLowerLeg" }, along: { x: 0, y: 0, z: -1 },
      during: held, minimum: 0.6, per: { measures: ["thigh"] },
    },
    {
      type: "past", point: HIPS, of: { type: "joint", bone: "rightFoot" }, along: UP, during: held,
      maximum: 0.5, per: { measures: ["thigh"] },
    },
    upright(held),
    { type: "end", base: "kneeling" },
  ]);
}

/**
 * The feet stand one behind the other along the line of the force and no closer
 * across it, the hips are lower, the weight lies between the feet and both palms are
 * up before the breast by the set instant.
 */
function braced(kind: "push" | "impact"): IMotionFeatureCase {
  const target = { kind: "point", at: { x: 0, y: 1.2, z: 2 }, frame: "world" } as const;
  const timing = { prepare: 0.7, hold: 1.5 } as const;
  const set = actingDuring("set", "end");
  const joints = { left: { type: "joint", bone: "leftFoot" }, right: { type: "joint", bone: "rightFoot" } } as const;
  return standing(`standing-brace-${kind}`, kind === "push"
    ? AutoMovieMotionHumanEveryday.brace({ ...timing, target, kind })
    : Standing.braceForImpact({ ...timing, target }), [
    actingOrder("set"),
    { type: "last", from: actingEvent("start"), to: actingEvent("set"), minimum: timing.prepare - FRAME, maximum: timing.prepare + FRAME },
    // A fifth of the leg at least from one foot to the other along the push, on top of the width of the hips.
    { type: "apart", on: "floor", a: joints.left, b: joints.right, during: set, minimum: 0.27, per: { measures: ["thigh", "shank"] } },
    { type: "past", point: joints.left, of: joints.right, along: { x: 1, y: 0, z: 0 }, during: set, minimum: 1.5, per: { measures: ["hipHalfWidth"] } },
    { type: "travel", measure: "height", point: HIPS, from: actingEvent("start"), to: actingEvent("set"), maximum: -0.01 },
    // Nearer the middle of the two feet than half the way from it to either.
    ...(["left", "right"] as const).map((side): IMotionFeaturePromise => ({
      type: "apart", on: "floor", a: { type: "mass" }, b: joints[side], during: set, minimum: 0.07, maximum: 0.3, per: { measures: ["thigh", "shank"] },
    })),
    ...(["left", "right"] as const).map((side): IMotionFeaturePromise => ({
      type: "past", point: { type: "region", region: sided("palm", side) }, of: { type: "region", region: "sternum" },
      along: { x: 0, y: 0, z: 1 }, during: set, minimum: 0.3, per: { measures: ["forearm"] },
    })),
    { type: "end", base: "standing" },
  ]);
}

/**
 * One foot and then the other goes over a kerb: heel, ball and toe are higher than its
 * top while they cross it, both land beyond it beside each other, and one always bears.
 */
function steppingOver(lead: AutoMovieHumanSide): IMotionFeatureCase {
  const trail: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(lead);
  const location = here();
  /** Metres from the toes to the kerb, and from the kerb to the heel that landed. */
  const [before, beyond] = [0.1, 0.05];
  const swings = [[lead, "leadToeOff", "leadContact"], [trail, "trailToeOff", "trailContact"]] as const;
  return {
    name: `standing-step-over-${lead}`, location,
    performers: [{ subject: "a", body: "m-average" }],
    fitted(body) {
      const far: number = body.footLength - body.heel + before + KERB_DEPTH;
      return {
        // The kerb's own front looks at the performer.
        props: [socialActCase.fixture(
          "kerb", AutoMovieArchetypeKerb.create({ location, kind: "kerb", height: 0.1 }), socialActCase.at(0, 0, far, 180),
        )],
        composition: AutoMovieMotionHumanChain.subject("a", location).play({
          id: "act",
          ...Standing.stepOver({
            obstacle: "kerb", lead, advance: far + body.heel + beyond,
            timing: { prepare: 0.25, leadSwing: 0.625, transfer: 0.125, trailSwing: 0.75, settle: 0.25 },
          }),
        }),
      };
    },
    promises: [
      actingOrder("leadToeOff", "leadContact", "trailToeOff", "trailContact"),
      ...swings.flatMap(([side, off, on]): readonly IMotionFeaturePromise[] => [
        ...([["heel", 0.5, 0.65], ["ball", 0.45, 0.55], ["toe", 0.4, 0.5]] as const).flatMap(([part, first, last]): readonly IMotionFeaturePromise[] => {
          const point: IMotionFeaturePoint = { type: "socket", socket: sided(part, side) };
          return [
            { type: "past", point, of: KERB_TOP, along: UP, minimum: 0, during: { type: "at", instants: [first, last].map((share) => ({ type: "share" as const, from: actingEvent(off), to: actingEvent(on), share })) } },
            { type: "past", point, of: KERB_EDGE, along: FORWARD, minimum: KERB_DEPTH, during: actingDuring(on, "end") },
          ];
        }),
        { type: "contact", part: `${side}Foot`, open: false, during: { type: "at", instants: [{ type: "share", from: actingEvent(off), to: actingEvent(on), share: 0.5 }] } },
        { type: "contact", part: `${AutoMovieMotionHumanSide.other(side)}Foot`, open: true, during: actingDuring(off, on) },
      ]),
      { type: "travel", point: { type: "socket", socket: sided("ball", trail) }, from: actingEvent("start"), to: actingEvent("leadContact"), maximum: SITE },
      {
        type: "past", point: { type: "socket", socket: "heelLeft" }, of: { type: "socket", socket: "heelRight" },
        along: FORWARD, minimum: -SITE, maximum: SITE, during: actingAt("end"),
      },
      { type: "end", base: "standing" },
    ],
  };
}

function standing(
  name: string,
  play: ReturnType<typeof Standing.takeAKnee>,
  promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name, location: here(), promises,
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a", here()).play({ id: "act", ...play }),
  };
}

/** The knee bears, no farther over the floor than a shank is thick. */
function grounded(side: AutoMovieHumanSide, during: IMotionFeatureCase.Span): readonly IMotionFeaturePromise[] {
  return [
    { type: "contact", part: `${side}LowerLeg`, open: true, during },
    {
      type: "past", point: { type: "joint", bone: `${side}LowerLeg` }, of: { type: "world", point: { x: 0, y: 0, z: 0 } },
      along: UP, during, maximum: 1.5, per: { measures: ["shankRadius"] },
    },
  ];
}

/** The neck stands over the hips within thirty degrees. */
function upright(during: IMotionFeatureCase.Span): IMotionFeaturePromise {
  return { type: "past", as: "share", point: { type: "joint", bone: "neck" }, of: HIPS, along: UP, during, minimum: Math.cos(Math.PI / 6) };
}

/** Seconds of the step, the way down and the settling, over a trunk that stays up. */
const KNEELING = { step: 0.5, lower: 0.5, settle: 0.5, hands: 0.5, posture: {} } as const;

/** Seconds of one frame. */
const FRAME: number = 1 / 24;

const SITE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** Metres from the near face of the kerb to its far one. */
const KERB_DEPTH = 0.125;

const KERB_TOP: IMotionFeaturePoint = { type: "site", prop: "kerb", site: "top" };

const KERB_EDGE: IMotionFeaturePoint = { type: "site", prop: "kerb", site: "edge" };

const HIPS: IMotionFeaturePoint = { type: "joint", bone: "hips" };
