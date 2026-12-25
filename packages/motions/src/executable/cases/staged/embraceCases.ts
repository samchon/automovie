import type { AutoMovieBodySide, IAutoMovieFrameOffset, IAutoMovieStagingStatement } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { bounded } from "../../../internal/statement/bounded";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionGrappling } from "../../../templates/interaction/grappling/AutoMovieMotionGrappling";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import { bodySeen as seen } from "./bodySeen";
import type { IStagedCase } from "./IStagedCase";
import { asPerson } from "./asPerson";
import { companyCase } from "./companyCase";
import { goesAlong } from "./goesAlong";
import { goesHome } from "./goesHome";
import { graspOf } from "./graspOf";
import { laidOn } from "./laidOn";
import { limbs } from "./limbs";
import { palmsMeet } from "./palmsMeet";
import { partnerCase } from "./partnerCase";
import { standsUntil } from "./standsUntil";
import { tilted } from "../../../internal/whole-body/tilted";

/**
 * Two persons in each other's arms, hand in hand, or with the head of one on the shoulder of the
 * other.
 *
 * All places beside the sites of the skin, all degrees and all seconds are chosen.
 *
 * The fingers close on the other hand a moment after the palms have met.
 */
export function embraceCases(): readonly IStagedCase[] {
  return [...hugs(), ...clasps(), ...handholds(), ...rested()];
}

type IGrip = AutoMovieMotionClosing.IGrip;
type IPerson = "a" | "b";

const PEOPLE = ["a", "b"] as const;
const OTHER = { a: "b", b: "a" } as const;
const HOMES: readonly AutoMovieMotionReach.IThrough.IPlace[] = PEOPLE.flatMap((person) => SIDES.map((side) => goesHome({ person, side, arrives: 0.6 })));

/** An end of one person on the skin of the other one. Nothing closes on it. */
function on(person: IPerson, end: string, site: string, tilt?: number): IGrip {
  return { grip: laidOn([person, end], [OTHER[person], site], tilt === undefined ? {} : { tilt }), closes: null };
}

/** The breast bones stay a gap apart. The gap has no part in how the chests turn. */
function gap(metres: number): IGrip {
  return { grip: { a: onPart("a", "sternum"), b: facing(shifted(onPart("b", "sternum"), { y: metres })), hold: { x: OPEN, z: OPEN, ...tilted(30) } }, closes: null };
}

/** An end that pats, and how many seconds after the arms have closed it begins. */
interface IPat extends Omit<AutoMovieMotionReach.IRepeat, keyof IAutoMovieMotionStart> {
  readonly begins: number;
}

interface IHug {
  /** Metres between the feet of both, and whether they stand side by side. */
  readonly apart?: number;
  readonly beside?: boolean;

  /** Seconds in which the arms are round, and for which they stay. */
  readonly arrives?: number;
  readonly lasts: number;
  readonly holds: readonly [IGrip, ...IGrip[]];
  readonly pats?: readonly IPat[];

  /** Metres to each side and seconds of one sway. */
  readonly sways?: readonly [size: number, period: number];
  readonly also?: () => readonly IAutoMovieStagingStatement[];
  readonly persons?: readonly companyCase.IPerson[];

  /** Where the hands go then. To where they hung when absent. */
  readonly returns?: readonly AutoMovieMotionReach.IThrough.IPlace[];
}

function hugged(name: string, { apart = 0.42, beside = false, arrives = 0.7, lasts, holds, pats = [], sways, also = () => [], persons, returns = HOMES }: IHug): IStagedCase {
  return companyCase(name, {
    seconds: 0.3 + arrives + lasts + 0.6 + 0.3, persons: persons ?? [{ id: "a" }, beside ? { id: "b", at: { x: -0.45, y: 0, z: 0 } } : { id: "b", at: { x: 0, y: 0, z: apart }, facing: 180 }],
    does: () => [
      AutoMovieMotionGrappling.hold({ id: "hugs", location: here(), from: BEGIN, holds, arrives, loads: 0, lasts, stance: UNSTATED, returns }),
      ...pats.map(({ begins, ...pat }, index) => AutoMovieMotionReach.repeat({ ...pat, id: `pats${index}`, location: here(), from: at("hugs/closed", begins) })),
      ...(sways === undefined ? [] : [AutoMovieMotionPosture.layOver({
        id: "sways", location: here(), from: at("hugs/closed"), lasts: at("hugs/leaves"), law: { type: "wave", period: sways[1], sines: [{ amplitude: sways[0], phase: 0 }] }, ramp: 0.4,
        on: PEOPLE.map((person) => ({ type: "frame", frame: onPart(person, "chest"), in: { type: "world" }, move: AXES.left })),
      })]),
      ...also(),
    ],
  });
}

/** The right palm of each round the shoulder of the other one, and the left one round the waist. */
function hugs(): readonly IStagedCase[] {
  const backs = PEOPLE.flatMap((person) => [on(person, "rightPalm", "upperBack"), on(person, "leftPalm", "lowerBack")]);
  const [first, ...others] = backs;
  const round = (metres: number, more: readonly IGrip[] = []): IHug["holds"] => [first!, ...others, gap(metres), ...more];
  // Two heads that go past each other on the same side.
  const heads = PEOPLE.map((person): IGrip => ({ grip: { ...laidOn([person, "rightCheek"], [OTHER[person], "rightShoulderTop"], { shift: { y: 0.03 } }), hold: OPEN_TURNS }, closes: null }));
  const patted = (person: IPerson, end: string, site: string, count: number, cycle: number): IPat => {
    const [palm, back] = [onPart(person, end), onPart(OTHER[person], site)];
    return {
      begins: 0.2, period: { least: cycle, most: cycle }, count, places: [{ end: palm, target: facing(shifted(back, { y: 0.04 })), hold: tilted(40), share: 0.5, sets: 1 }],
      touches: [{ a: back, b: palm, hold: tilted(40), from: 0.85, to: 1, sets: null }],
    };
  };
  const come = { step: 0.3, steps: 2, seconds: 0.5 } as const;
  return [
    hugged("social-hug", { arrives: 0.5, lasts: 0.8, holds: [first!, ...others] }),
    hugged("social-act-hug-warm", { lasts: 2.2, holds: round(0.04) }), hugged("social-act-hug-tight", { lasts: 2.2, holds: round(0.02, heads), sways: [0.03, 1.1] }),
    // Side by side, each holds the far shoulder of the other one.
    hugged("social-act-hug-onearm", { beside: true, lasts: 1.4, holds: [on("a", "rightPalm", "rightShoulderTop", 60), on("b", "leftPalm", "leftShoulderTop", 60)] }),
    // Far apart below, and only the arms come round. Each pats the other twice and has enough.
    hugged("social-act-hug-reluctant", {
      apart: 0.6, lasts: 1.1, holds: [on("a", "leftPalm", "rightRibs", 60), on("b", "leftPalm", "rightRibs", 60), gap(0.15)], pats: PEOPLE.map((person) => patted(person, "rightPalm", "upperBack", 2, 0.4)),
    }),
    // One holds the head of the other and rubs the back, and is held round the waist.
    hugged("social-act-hug-comforting", {
      lasts: 3.3, holds: [on("a", "leftPalm", "headBack"), on("b", "leftPalm", "rightKidney", 60), on("b", "rightPalm", "leftKidney", 60), gap(0.03)], sways: [0.04, 1.65], pats: [rubbed(3, 1)],
    }),
    hugged("social-act-hug-from-afar", {
      arrives: 1.4, lasts: 1.2, holds: [first!, ...others], persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: 1.02 }, facing: 180, moves: true }],
      returns: [], also: () => PEOPLE.flatMap((person) => [standsUntil(person, BEGIN), goesAlong({ ...come, person, id: `${person} comes`, from: BEGIN })]),
    }),
  ];
}

/** The right palm of `a` goes round on the upper back. */
function rubbed(count: number, seconds: number): IPat {
  const [palm, back] = [onPart("a", "rightPalm"), onPart("b", "upperBack")];
  const corner = (share: number): IPat["places"][number] => {
    const angle: number = 2 * Math.PI * share;
    return { end: palm, target: facing(shifted(back, { x: 0.065 * Math.cos(angle), z: 0.065 * Math.sin(angle) })), hold: tilted(40), share, sets: null };
  };
  return { begins: 0, period: { least: seconds, most: seconds }, count, places: [corner(0.25), corner(0.5), corner(0.75), corner(1)], touches: [] };
}

/** Each lays one palm on the shoulder of the other one that is before it. */
function clasps(): readonly IStagedCase[] {
  const clasped = (side: AutoMovieBodySide): IStagedCase => hugged(`social-shoulderClasp${side === "right" ? "" : "-left"}`, {
    apart: 0.5, arrives: 0.5, lasts: 0.8, holds: [on("a", `${side}Palm`, `${otherOf(side)}ShoulderTop`), on("b", `${side}Palm`, `${otherOf(side)}ShoulderTop`)],
  });
  return [clasped("right"), clasped("left")];
}

/** Side by side, the near hands lie in each other. */
function handholds(): readonly IStagedCase[] {
  type IHolds = { readonly side?: AutoMovieBodySide; readonly shift?: IAutoMovieFrameOffset.IShift; readonly closes?: "at once" | "later" | "never"; readonly digits?: Parameters<typeof graspOf>[0]["digits"]; readonly open?: Parameters<typeof graspOf>[0]["open"]; readonly also?: () => readonly IAutoMovieStagingStatement[] };
  const joined = (name: string, { side = "right", shift, closes = "at once", digits, open = "eased", also = () => [] }: IHolds): IStagedCase => {
    const given: AutoMovieBodySide = otherOf(side);
    const grip = palmsMeet(onPart("a", `${side}Palm`), shifted(onPart("b", `${given}Palm`), shift), "along", 35);
    const grasps = [graspOf({ side, on: "b", open, ...(digits === undefined ? {} : { digits }) }), graspOf({ person: "b", side: given, on: "a", open, ...(digits === undefined ? {} : { digits }) })];
    return companyCase(name, {
      seconds: 0.3 + 0.7 + 0.15 + 1.2 + 0.6 + 0.3, persons: [{ id: "a" }, { id: "b", at: { x: side === "right" ? -0.45 : 0.45, y: 0, z: 0 } }],
      does: () => [
        AutoMovieMotionGrappling.hold({
          id: "holds", location: here(), from: BEGIN, holds: [{ grip, closes: closes === "at once" ? grasps[0]! : null }], arrives: 0.7, loads: 0.15, lasts: 1.2, stance: UNSTATED,
          returns: [goesHome({ side, arrives: 0.6 }), goesHome({ person: "b", side: given, arrives: 0.6 })],
        }),
        ...(closes === "never" ? [] : grasps.slice(closes === "later" ? 0 : 1).map((grasp, index) => AutoMovieMotionClosing.close({
          ...grasp, id: `closes${index}`, location: here(), from: closes === "later" ? at("holds/closed") : BEGIN, arrives: closes === "later" ? 0.2 : 0.7, closes: closes === "later" ? 0.25 : 0.15, lasts: at("holds/leaves"),
        }))),
        ...also(),
      ],
    });
  };
  return [
    joined("social-act-hand-hold-wrapped", {}), joined("social-act-hand-hold-loose", { closes: "never" }), joined("social-act-hand-hold", { closes: "later" }),
    joined("social-act-hand-hold-left", { side: "left", digits: ["Index", "Middle", "Ring", "Little"] }),
    // Half a finger higher or lower, the fingers of one hand go into the gaps of the other one.
    joined("social-act-hand-hold-laced-first", { shift: { x: LACED }, open: "five", also: () => [laces("a")] }), joined("social-act-hand-hold-laced-second", { shift: { x: -LACED }, open: "five", also: () => [laces("b")] }),
  ];
}

/** As the palms meet, each finger between two others stands in the middle of its gap. The right hand of `a` meets the left one of `b`. */
function laces(outermost: IPerson): IAutoMovieStagingStatement {
  const hand = { a: "right", b: "left" } as const;
  // From the side of the thumbs on, the two hands in turn.
  const row = FOUR.flatMap((digit) => [outermost, OTHER[outermost]].map((body) => ({ pad: onPart(body, `${hand[body]}${digit}Pad`), spread: { body, of: `${hand[body]}${digit}Proximal`, axis: "abduction" } })));
  const [first, ...others] = row.slice(1, -1).map(({ pad, spread }, index): AutoMovieMotionClosing.IThread.IMember => ({
    frame: pad, gap: [row[index]!.pad, row[index + 2]!.pad], by: [spread], hold: { x: bounded(LACED / 2), y: OPEN, z: OPEN },
  }));
  return AutoMovieMotionClosing.thread({ id: "laces", location: here(), from: BEGIN, members: [first!, ...others], arrives: at("holds/contact"), lasts: 0 });
}

/** The cheek lies on the near shoulder of somebody who stands to the right. */
function rested(): readonly IStagedCase[] {
  const partner = { x: -0.42, z: 0, facing: 0 } as const;
  const cheek: partnerCase.IEnd = { end: "rightCheek", on: "leftShoulderTop", tilt: 75 };
  const alone: IStagedCase = partnerCase("social-act-head-on-shoulder", { partner, back: 0.6, touches: [{ arrives: 0.7, lasts: 1.2, ends: [cheek] }] });
  return [
    asPerson(alone, "m-tall"), asPerson(alone, "f-small"),
    // The other one lays an arm round the far shoulder and the own cheek on the head.
    partnerCase("social-act-head-on-shoulder", {
      partner, back: 0.6, touches: [{ arrives: 0.7, lasts: 1.2, ends: [cheek, { who: "b", end: "leftPalm", on: "leftShoulderTop", tilt: 60, fingers: "eased" }, { who: "b", end: "leftCheek", on: "crown", tilt: 75 }] }],
      also: () => [seen.moved("head", STAGE_START.id, "touch0/contact", { least: limbs.leg(0.054) }, AXES.right)],
    }),
  ];
}

const FOUR = ["Index", "Middle", "Ring", "Little"] as const;

/** Metres of half the way from one finger to the next. */
const LACED: number = 0.01;
