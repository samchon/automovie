import { AutoMovieArchetypeSword } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieFrameOffset, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionGrappling } from "../../../templates/interaction/grappling/AutoMovieMotionGrappling";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AXES } from "./AXES";
import { bodySeen as seen } from "./bodySeen";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { companyCase } from "./companyCase";
import { gaitOf } from "./gaitOf";
import { goesHome } from "./goesHome";
import { graspOf } from "./graspOf";
import { inHand } from "./inHand";
import { laidOn } from "./laidOn";
import { pivotsTo } from "./pivotsTo";
import { propAct } from "./propAct";
import { standsUntil } from "./standsUntil";

/**
 * One person takes hold of another one, stays on them while they give way or resist, moves them
 * or fails to, leads them away, or takes a knife out of their hand.
 *
 * All places beside the sites of the skin, all degrees and all seconds are chosen. A hand at
 * hair, a collar or a sleeve holds the skin below it, where the pull arrives.
 */
export function grapplingCases(): readonly IStagedCase[] {
  return [...clinches(), ...headlocks(), ...hairPulls(), ...blockings(), led(false), led(true), disarmed(true), disarmed(false)];
}

type IPlace = AutoMovieMotionReach.IThrough.IPlace;
type IHolds = AutoMovieMotionGrappling.IHold["holds"];

const BEGIN = at(STAGE_START.id, 0.4);

/** A surface of `a` on the skin of `b`. Nothing closes on it. */
function on(end: string, site: string, shift: IAutoMovieFrameOffset.IShift = {}): AutoMovieMotionClosing.IGrip {
  return { grip: laidOn(["a", end], ["b", site], { shift }), closes: null };
}

/** A hand of `a` that closes on `b`. */
function grabs(side: AutoMovieBodySide, site: string): AutoMovieMotionClosing.IGrip {
  return { ...on(`${side}Palm`, site), closes: graspOf({ side, on: "b" }) };
}

const BOTH_HOME: readonly IPlace[] = [goesHome({ side: "left", arrives: 0.45 }), goesHome({ arrives: 0.45 })];

/** The hold is there after `arrives`, closes in a tenth of a second and lasts as long as stated. */
function clinched(name: string, holds: IHolds, lasts: number, { arrives = 0.45, returns = BOTH_HOME, behind = false, sinks = 0, also = () => [] }: {
  readonly arrives?: number; readonly returns?: readonly IPlace[]; readonly behind?: boolean; readonly sinks?: number; readonly also?: () => readonly IAutoMovieStagingStatement[];
} = {}): IStagedCase {
  return companyCase(name, {
    seconds: 0.4 + arrives + 0.1 + lasts + 0.8, persons: apart(behind),
    does: () => [
      AutoMovieMotionGrappling.hold({
        id: "holds", location: here(), from: BEGIN, holds, arrives, loads: 0.1, lasts, returns,
        stance: sinks === 0 ? UNSTATED : { ...UNSTATED, root: { frame: onPart("a"), in: held(onPart("a"), STAGE_START), place: { y: -sinks }, facing: 0, spread: { distance: 0.02, angle: 8 } } },
      }),
      ...also(),
    ],
  });
}

function apart(behind: boolean = false): readonly companyCase.IPerson[] {
  return [{ id: "a" }, { id: "b", at: { x: 0, y: 0, z: 0.48 }, facing: behind ? 0 : 180 }];
}

function clinches(): readonly IStagedCase[] {
  const plum: IHolds = [on("leftPalm", "nape", { x: -0.02 }), on("rightPalm", "nape", { x: 0.02 })];
  // The one who is held leans away, and the hands stay on.
  const leansBack = (degreesOf: number) => () => [draws("b", "chest", { z: -degreesOf }, 1.2)];
  return [
    clinched("grappling-clinch-plum", plum, 2), clinched("grappling-clinch-plum-held-longer", plum, 3.5), clinched("grappling-clinch-plum-pulled-back", plum, 2, { also: leansBack(0.06) }),
    clinched("grappling-clinch-plum-from-below", plum, 2, { sinks: 0.12 }),
    clinched("grappling-restrain", [on("leftPalm", "rightShoulderTop"), on("rightPalm", "leftShoulderTop")], 3, { also: leansBack(0.05) }),
    clinched("grappling-grab", [grabs("right", "leftShoulderTop")], 0.8, { returns: [goesHome({ arrives: 0.45 })] }),
    clinched("grappling-stage-cue-contact", [on("rightPalm", "leftShoulderTop")], 0.8, { arrives: 0.5, sinks: 0.12, returns: [goesHome()] }),
    clinched("clinch-collar-and-sleeve", [grabs("right", "leftChest"), grabs("left", "rightUpperArmOuter")], 2, { arrives: 0.5 }),
    // Each takes the other by the side of the neck.
    clinched("clinch-mutual-choke", [on("rightPalm", "leftNeck"), { grip: laidOn(["b", "rightPalm"], ["a", "leftNeck"]), closes: null }], 1.5, { arrives: 0.5, returns: [goesHome(), goesHome({ person: "b" })] }),
  ];
}

/** From behind, a forearm lies across the throat and the other palm on the back of the head. */
function headlocks(): readonly IStagedCase[] {
  return (["right", "left"] as const).map((side) => clinched(`grappling-headlock-from-behind${side === "right" ? "" : "-left"}`,
    [on(`${side}Forearm`, "throat"), on(`${otherOf(side)}Palm`, "headBack")], 2, { arrives: 0.5, behind: true, also: () => [draws("b", "chest", { z: 0.04 }, 1)] }));
}

/** The hand closes on the head and draws it, or lets go of it upward with a tuft. */
function hairPulls(): readonly IStagedCase[] {
  const pulled = (name: string, side: AutoMovieBodySide, site: string, to: IAutoMovieFrameOffset.IShift): IStagedCase => {
    const head = onPart("b", "head");
    return companyCase(name, {
      seconds: 3, persons: apart(site === "headBack"),
      does: () => [
        AutoMovieMotionGrappling.hold({ id: "pulls", location: here(), from: BEGIN, holds: [grabs(side, site)], arrives: 0.45, loads: 0.1, lasts: at("draws/end"), stance: UNSTATED, returns: [goesHome({ side, arrives: 0.45 })] }),
        propAct.brings("draws", at("pulls/closed"), [{ end: head, target: shifted(held(head, STAGE_START), to), arrives: 0.5, stance: UNSTATED }], 0.7),
      ],
    });
  };
  const palm = onPart("a", "rightPalm");
  return [
    pulled("grappling-hairPull", "right", "crown", { y: -0.04, z: 0.12 }), pulled("grappling-hairPull-from-behind-left", "left", "headBack", { y: -0.03, z: -0.08 }),
    clinched("grappling-hairPull-torn", [grabs("right", "crown")], 0.5, {
      returns: [],
      also: () => [AutoMovieMotionReach.through({
        id: "tears", location: here(), from: at("holds/leaves"), targets: [{ end: palm, target: shifted(held(palm, at("holds/leaves")), { y: -0.1 }), arrives: 0.25, stance: UNSTATED }, goesHome({ arrives: 0.45 })],
      })],
    }),
  ];
}

/** A staged throw: on one accent each goes the way that the cue says, on the hold of one hand, or nobody does. */
function blockings(): readonly IStagedCase[] {
  type IBlocking = { readonly turns?: number; readonly sinks?: number; readonly leans?: number };
  const staged = (name: string, a: IBlocking | null, b: IBlocking | null): IStagedCase => {
    const blocked = [["a", a], ["b", b]] as const;
    const [first, ...others] = blocked.flatMap(([person, blocking]): readonly IPlace[] => {
      if (blocking === null) return [];
      const { sinks = 0, leans = 0 } = blocking;
      return [
        ...(sinks === 0 ? [] : [drawn(person, "hips", { y: -sinks }, 0.5)]),
        ...(leans === 0 ? [] : [drawn(person, "chest", { y: -sinks, z: leans }, 0.5)]),
      ];
    });
    return companyCase(name, {
      seconds: 3, persons: apart().map((person) => ({ ...person, moves: blocked.some(([id, blocking]) => id === person.id && blocking?.turns !== undefined) })),
      does: () => [
        ...blocked.flatMap(([person, blocking]) => (blocking?.turns === undefined ? [] : pivotsTo({ person, from: at("throws/closed"), degrees: blocking.turns, arrives: 0.5 }))),
        AutoMovieMotionGrappling.hold({
          id: "throws", location: here(), from: BEGIN, holds: [grabs("right", "leftUpperArmOuter")], arrives: 0.5, loads: 0.1, lasts: first === undefined ? 0.8 : at("draws/end"), stance: UNSTATED, returns: [],
        }),
        first === undefined ? seen.moved(onPart("b"), STAGE_START.id, "throws/leaves", { most: 0.05 }) : propAct.brings("draws", at("throws/closed"), [first, ...others], 0.8),
      ],
    });
  };
  return [
    // The thrower turns the back to the other one.
    staged("grappling-stage-seoi-nage", { turns: 90 }, { sinks: 0.2, leans: 0.1 }),
    staged("clinch-stage-back", { sinks: 0.15, leans: 0.08 }, { sinks: 0.25, leans: 0.02 }), staged("clinch-stage-side", { turns: 60, sinks: 0.02 }, { turns: -45 }),
    staged("clinch-stage-turned-under", { turns: 60, sinks: 0.2 }, { sinks: 0.1, leans: 0.06 }), staged("clinch-stage-denied", null, null),
  ];
}

/** The one behind leads the other one along by the shoulder, and may hold a blade over the other shoulder. */
function led(armed: boolean): IStagedCase {
  const gait = { step: 0.2, seconds: 0.5, steps: 2 } as const;
  return companyCase(armed ? "grappling-hostage-hold-blade" : "grappling-hostage-hold", {
    seconds: 0.4 + 0.5 + 0.1 + gaitOf.lasts(gait) + 0.9, persons: apart(true).map((person) => ({ ...person, moves: true })), things: () => (armed ? [knife()] : []),
    does: () => [
      standsUntil("a", at("leads/closed")), standsUntil("b", at("leads/closed")),
      ...(armed ? [knifeIn("a")] : []),
      AutoMovieMotionGrappling.hold({ id: "leads", location: here(), from: BEGIN, holds: [on("leftPalm", "leftShoulderTop")], arrives: 0.5, loads: 0.1, lasts: at("b walks/end"), stance: UNSTATED, returns: [] }),
      ...["a", "b"].map((person) => AutoMovieMotionPassage.steps({ ...gaitOf({ ...gait, person, begins: `${person} walks/begin`, stops: `${person} walks/end` }), id: `${person} walks`, location: here(), from: at("leads/closed") })),
      ...(armed ? [AutoMovieMotionReach.bring({
        id: "points", location: here(), from: BEGIN, end: onPart("knife", "tip"), target: shifted(onPart("b", "rightShoulderTop"), { y: 0.1 }), arrives: at("leads/closed"), stays: at("leads/leaves"), stance: UNSTATED,
      })] : []),
      seen.moved(onPart("b"), STAGE_START.id, "leads/leaves", { least: 0.25 }, AXES.ahead),
    ],
  });
}

/** One hand has the wrist and the other the forearm. After the struggle the knife changes its holder, or it does not. */
function disarmed(taken: boolean): IStagedCase {
  const free: AutoMovieBodySide = taken ? "right" : "left";
  const other: AutoMovieBodySide = taken ? "left" : "right";
  return companyCase(`grappling-hostage-disarm${taken ? "" : "-denied"}`, {
    seconds: 3.2, persons: apart(), things: () => [knife()],
    does: () => [
      knifeIn("b", taken ? at("takes/lifts") : null),
      AutoMovieMotionGrappling.hold({ id: "struggles", location: here(), from: BEGIN, holds: [grabs(free, "rightWrist")], arrives: 0.45, loads: 0.1, lasts: 0.6, stance: UNSTATED, returns: [] }),
      AutoMovieMotionGrappling.hold({
        id: "disarms", location: here(), from: BEGIN, holds: [grabs(other, "rightForearm")], arrives: 0.45, loads: 0.1, lasts: at(taken ? "takes/lifts" : "struggles/leaves"), stance: UNSTATED, returns: [goesHome({ side: other, arrives: 0.45 })],
      }),
      // The new hand comes to what sticks out of the old one.
      ...(taken ? [AutoMovieMotionHandling.takeFromCarrier({
        id: "takes", location: here(), from: at("struggles/leaves"), grip: barGrip.join("right", { on: onPart("knife", "grip"), radius: GRIP, x: -0.05 }), closes: graspOf({ on: "knife" }), arrives: 0.35, loads: 0.15, holds: null, stance: UNSTATED,
      })] : []),
      seen.apart(onPart("knife", "grip"), onPart(taken ? "a" : "b", "rightPalm"), "disarms/end", { most: 0.09 }),
    ],
  });
}

function knife(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeSword.create({ location: here(), id: "knife", kind: "knife", bladeLength: 0.14, bladeWidth: 0.025, hiltLength: 0.11, balance: 0.04, mass: 0.22 }));
}

/** The knife is in the right hand from the begin on, its blade beyond the thumb. */
function knifeIn(person: string, lasts: Parameters<typeof inHand.round>[5] = null): IAutoMovieStagingGroup {
  return inHand.round("right", "knife", "grip", GRIP, { person }, lasts);
}

/** Where a link of a person is drawn, metres from its place at the begin in its own axes. */
function drawn(person: string, link: string, to: IAutoMovieFrameOffset.IShift, arrives: number): IPlace {
  const frame = onPart(person, link);
  return { end: frame, target: shifted(held(frame, STAGE_START), to), arrives, stance: UNSTATED };
}

/** A link of somebody who is held goes somewhere while the hold lasts, and comes back. */
function draws(person: string, link: string, to: IAutoMovieFrameOffset.IShift, arrives: number): IAutoMovieStagingGroup {
  return AutoMovieMotionReach.through({ id: `${person} gives`, location: here(), from: at("holds/closed"), targets: [drawn(person, link, to, arrives), drawn(person, link, {}, 0.6)] });
}

/** Metres from the middle line of the grip of the knife to its surface. */
const GRIP: number = 0.012;
