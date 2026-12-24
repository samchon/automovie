import {
  AutoMovieArchetypeBox,
  AutoMovieArchetypeCraftTool,
  AutoMovieArchetypeDrinkware,
  AutoMovieArchetypeFireExtinguisher,
  AutoMovieArchetypePaper,
  AutoMovieArchetypePen,
  AutoMovieArchetypePourVessel,
} from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { AutoMovieMotionHeldTool } from "../../../templates/interaction/handling/AutoMovieMotionHeldTool";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import { goesAlong } from "./goesAlong";
import { goesHome } from "./goesHome";
import { graspOf } from "./graspOf";
import { gripOf } from "./gripOf";
import { jointKept } from "./jointKept";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { standsUntil } from "./standsUntil";
import { tableAt } from "./tableAt";
import { tilted } from "../../../internal/whole-body/tilted";
import { upright } from "./upright";

/**
 * Things that are taken from a place, carried, set down and let go, two needles that are brought
 * tip to tip, a pitcher that pours, a lever that a thumb works and a pen that writes.
 *
 * All places, degrees and seconds are chosen. A thing lies on its place through the rest that the
 * act states, so no promise repeats it. What flows is none of the bodies: the tilt of the pitcher over the glass says it.
 */
export function handlingCases(): readonly IStagedCase[] {
  return [
    putDown("right"), putDown("left"), putDown("right", 30), ...takes(), bottle(), needles(), pours(), lever(), writes(),
  ];
}

/** A carton that is lifted by its handle and set down beside its place. */
function putDown(side: AutoMovieHumanSide, turned: number = 0): IStagedCase {
  return companyCase(`handling-put-down-${turned === 0 ? side : "turned"}`, {
    seconds: 3.2, boxes: [TABLE], things: () => [carton()],
    does: () => [
      picks({ side, holds: at("puts/leaves"), carried: { x: 0.1, y: 0.92, z: 0.42 } }),
      puts(side, turned),
      promised("the hand is away", here(), at("puts/end"), { type: "distance", from: onPart("load", side), to: onPart("a", `${side}Palm`) }, { least: limbs.metre(0.1) }),
    ],
  });
}

/** A carton that is taken, and what becomes of it when the act is left early. */
function takes(): readonly IStagedCase[] {
  const stays = promised("the carton stays", here(), at("way", 0.6), { type: "distance", from: held(onPart("load"), STAGE_START), to: onPart("load") }, { most: 0.001 });
  return [
    companyCase("handling-pick-up-carried", { seconds: 2.4, boxes: [TABLE], things: () => [carton()], does: () => [picks({ side: "right", holds: null, carried: { x: 0, y: 1, z: 0.4 } })] }),
    companyCase("handling-pick-up-cut-before-grip", {
      seconds: 1.8, boxes: [TABLE], things: () => [carton()],
      does: () => [
        AutoMovieMotionContact.rest({ id: "lies", location: here(), from: STAGE_START, lasts: null, a: tableAt.spot(), b: facing(onPart("load")), stance: UNSTATED }),
        { type: "instant", id: "way", location: here(), at: { type: "second", second: BEGIN + 0.2 } },
        AutoMovieMotionHandling.pickUp({
          id: "picks", location: here(), from: at(STAGE_START.id, BEGIN), until: at("way"), support: null, grip: round("right"), arrives: 0.4, loads: 0.2,
          closes: graspOf({ on: "load" }), holds: null, carry: null, stays: null, stance: UNSTATED,
        }),
        stays,
      ],
    }),
    companyCase("handling-pick-up-cut-lifted", {
      seconds: 2.2, boxes: [TABLE], things: () => [carton()],
      does: () => [
        picks({ side: "right", holds: null, carried: null }),
        // Nobody says more than that the hand keeps the carton off the table.
        promised("the carton is off the table", here(), at("picks/lifts", 0.6), { type: "distance", from: onPart("table", "top"), to: onPart("load"), along: AXES.up }, { least: 0.01 }),
      ],
    }),
    companyCase("handling-put-down-cut-released", {
      seconds: 3.2, boxes: [TABLE], things: () => [carton()],
      does: () => [
        picks({ side: "right", holds: at("puts/leaves"), carried: { x: 0.1, y: 0.92, z: 0.42 } }),
        AutoMovieMotionHandling.putDown({
          id: "puts", location: here(), from: at("picks/end"), grip: null, place: { a: tableAt.spot(MARK), b: facing(onPart("load")), clear: 0.05 },
          arrives: 0.45, releases: 0.18, opens: null, returns: null, stays: null, stance: UNSTATED,
        }),
      ],
    }),
  ];
}

/** A bottle that is taken off a table, carried two steps on and stood on a higher one. */
function bottle(): IStagedCase {
  const [far, walk] = [0.35, { steps: 3, step: 0.3, seconds: 0.6 }];
  const place: IAutoMovieVector3 = { x: -0.18, y: 0, z: 0 };
  return companyCase("handling-grasp", {
    seconds: 5.6, persons: [{ id: "a", moves: true }],
    // The first table stands beside the way.
    boxes: [tableAt({ x: -0.42, y: 0.9, z: 0.4 }, { x: 0.12, z: 0.08 }), tableAt({ x: -0.18, y: 0.95, z: far + 0.7 }, { id: "shelf", x: 0.3, z: 0.1 })],
    things: () => [placeModel({ declaration: AutoMovieArchetypeDrinkware.create({ location: here(), id: "bottle", kind: "waterBottle", height: 0.19, diameter: 0.07, mass: 0.5 }, 1), at: { x: -0.42, y: 0.9, z: 0.4 } })],
    does: () => [
      standsUntil("a", at("walks/begin")),
      AutoMovieMotionHandling.pickUp({
        id: "picks", location: here(), from: at(STAGE_START.id, BEGIN), support: { a: tableAt.spot(), b: facing(onPart("bottle")), clear: 0.05 },
        grip: barGrip.join("right", { on: upright(shifted(onPart("bottle"), { y: 0.07 })), radius: 0.035, hold: "firm" }), arrives: 0.6, loads: 0.15,
        closes: graspOf({ on: "bottle" }), holds: at("puts/leaves"), carry: comesTo(onPart("bottle"), shifted(onPart("a", "chest"), { ...place, y: -0.25, z: 0.35 }), 0.5), stays: at("walks/end"),
        stance: UNSTATED,
      }),
      goesAlong({ id: "walks", from: at("picks/end"), carries: ["bottle"], ...walk }),
      AutoMovieMotionHandling.putDown({
        id: "puts", location: here(), from: at("walks/end"), grip: null, place: { a: tableAt.spot({ z: -0.05 }, 0, "shelf"), b: facing(onPart("bottle")), clear: 0.04 },
        arrives: 0.8, releases: 0.2, opens: null, returns: null, stays: null, stance: UNSTATED,
      }),
      promised("the body has gone on", here(), at("walks/end"), { type: "distance", from: held(onPart("a"), STAGE_START), to: onPart("a"), along: AXES.ahead }, { least: 0.5 }),
    ],
  });
}

/** Two needles that are taken up one after the other, so that their tips cross. */
function needles(): IStagedCase {
  const crossing = (side: AutoMovieHumanSide) => side === "left"
    ? shifted(worldAt({ x: 0, y: 1.1, z: 0.45 }), undefined, turnedBy("y", -45))
    : shifted(worldAt({ x: 0.03, y: 1.13, z: 0.44 }), undefined, turnedBy("y", 45));
  const takesUp = (side: AutoMovieHumanSide, from: IAutoMovieInstantReference): IAutoMovieStagingGroup => {
    const place = NEEDLE[side];
    return AutoMovieMotionHandling.pickUp({
      id: `takes ${side}`, location: here(), from, support: { a: worldAt(place), b: facing(onPart(`${side} needle`)), clear: 0.03 },
      grip: gripOf({ side, on: onPart(`${side} needle`), at: { x: 0, y: 0, z: 0.05 }, out: AXES.up, fingers: AXES.ahead }), arrives: 0.45, loads: 0.12,
      closes: graspOf({ side, on: `${side} needle`, digits: ["Thumb", "Index", "Middle"], open: "pinched" }), holds: null,
      carry: comesTo(onPart(`${side} needle`), worldAt({ ...place, y: place.y + 0.08 }), 0.35), stays: 0, stance: UNSTATED,
    });
  };
  return companyCase("handling-bring-needle-tips", {
    seconds: 3.6,
    things: () => SIDES.map((side) => placeModel({ declaration: AutoMovieArchetypeCraftTool.create({ location: here(), id: `${side} needle`, kind: "knittingNeedle" }), at: NEEDLE[side] })),
    does: () => [
      takesUp("left", at(STAGE_START.id, BEGIN)), takesUp("right", at("takes left/end")),
      AutoMovieMotionHandling.bring({
        id: "brings", location: here(), from: at("takes right/end"), stays: 0.5,
        brings: [comesTo(onPart("left needle", "tip"), crossing("left"), 0.45), comesTo(onPart("right needle", "tip"), crossing("right"), 0.45)],
      }),
    ],
  });
}

/** A pitcher that is taken up, held with its lip over a cup, tipped and set upright again. */
function pours(): IStagedCase {
  const model = (id: string, kind: "cup" | "pitcher", place: IAutoMovieVector3): IPlacedModel => placeModel({ declaration: AutoMovieArchetypePourVessel.create({ location: here(), kind, id }, 1), at: place });
  return companyCase("handling-pour-into-cup", {
    seconds: 5, boxes: [tableAt({ x: -0.15, y: 0.85, z: 0.45 })],
    things: () => [model("pitcher", "pitcher", { x: -0.3, y: 0.85, z: 0.38 }), model("cup", "cup", { x: -0.1, y: 0.85, z: 0.45 })],
    does: () => [
      AutoMovieMotionContact.rest({ id: "stands", location: here(), from: STAGE_START, lasts: null, a: tableAt.spot({ x: 0.05 }), b: facing(onPart("cup")), stance: UNSTATED }),
      AutoMovieMotionHandling.pickUp({
        id: "picks", location: here(), from: at(STAGE_START.id, BEGIN), support: { a: tableAt.spot({ x: -0.15, z: -0.07 }), b: facing(onPart("pitcher")), clear: 0.05 },
        grip: barGrip.join("right", { on: onPart("pitcher", "grip"), radius: 0.006, turn: 180, hold: "firm" }), arrives: 0.5, loads: 0.2, closes: graspOf({ on: "pitcher" }), holds: null,
        carry: comesTo(onPart("pitcher"), worldAt({ x: -0.25, y: 0.98, z: 0.32 }), 0.4), stays: 0, stance: UNSTATED,
      }),
      AutoMovieMotionHandling.pour({
        id: "pours", location: here(), from: at("picks/end"), lip: onPart("pitcher", "lip"), mouth: onPart("cup", "mouth"), gap: 0.06, stance: UNSTATED,
        upright: { turnX: ZERO, turnZ: ZERO }, tipped: { turnX: { type: "held", value: 70 }, turnZ: ZERO }, times: { approach: 0.8, tip: 0.5, flow: 0.8, right: 0.5 },
      }),
    ],
  });
}

/** An extinguisher that hangs in the hand. The other hand draws its pin, which frees the lever, and the thumb presses the lever down and lets it come back. */
function lever(): IStagedCase {
  const place: IAutoMovieVector3 = { x: -0.25, y: 0.45, z: 0.3 };
  /** Metres by which the pin is drawn. */
  const drawn = 0.04;
  return companyCase("handling-work-held-lever", {
    seconds: 4.6, boxes: [tableAt(place, { x: 0.12, z: 0.12 })],
    things: () => [placeModel({ declaration: AutoMovieArchetypeFireExtinguisher.create({ location: here(), id: "extinguisher" }), at: place })],
    does: () => [
      AutoMovieMotionHandling.pickUp({
        id: "picks", location: here(), from: at(STAGE_START.id, BEGIN), support: { a: tableAt.spot(), b: facing(onPart("extinguisher")), clear: 0.05 },
        // The thumb is left to the lever.
        grip: barGrip.join("right", { on: onPart("extinguisher", "grip"), radius: 0.0175, hold: "firm" }), arrives: 0.45, loads: 0.15,
        closes: graspOf({ on: "extinguisher", digits: ["Index", "Middle", "Ring", "Little"] }), holds: null,
        carry: comesTo(onPart("extinguisher"), worldAt({ ...place, y: 0.6 }), 0.5), stays: null, stance: UNSTATED,
      }),
      jointKept("extinguisher", "pin", 0, { until: at("draws/contact") }),
      propAct.drives({
        id: "draws", from: at("picks/end"), join: propAct.worked(gripOf({ side: "left", on: onPart("extinguisher", "ring") })), joint: ["extinguisher", "pin"], arrives: 0.6, values: [[drawn, 0.3]], lasts: 0.1,
      }),
      jointKept("extinguisher", "pin", drawn, { from: at("draws/end") }), propAct.home(at("draws/end"), "left"),
      AutoMovieMotionHeldTool.workHeld({
        id: "works", location: here(), from: at("draws/end"), position: null, by: { a: onPart("a", "rightThumbPad"), b: facing(onPart("extinguisher", "leverTip")), hold: tilted(60) },
        coordinate: { body: "extinguisher", of: "lever" }, worked: 8, released: 0, pace: { type: "eased", peak: 0.5 }, meets: 0.3, squeezes: 0.3, dwell: 0.5, releases: 0.3, stance: UNSTATED,
      }),
    ],
  });
}

/** A pen that is taken from beside a sheet, draws one stroke of two pieces and is lifted. */
function writes(): IStagedCase {
  const [sheet, pen]: readonly IAutoMovieVector3[] = [{ x: -0.07, y: 0.95, z: 0.39 }, { x: -0.22, y: 0.955, z: 0.39 }];
  const face = onPart("paper", "face");
  const point = facing(onPart("pen", "face"));
  const over = (x: number, y: number, z: number) => shifted(face, { x, y, z });
  return companyCase("handling-write-stroke", {
    seconds: 3.4, boxes: [tableAt({ x: 0, y: 0.95, z: 0.45 })],
    things: () => [
      placeModel({ declaration: AutoMovieArchetypePaper.create({ location: here(), id: "paper", format: "sheet", width: 0.21, length: 0.297, thickness: 0.0001, mass: 0.005 }), at: sheet!, fixed: true }),
      placeModel({ declaration: AutoMovieArchetypePen.create({ location: here(), id: "pen", length: 0.147, thickness: 0.009, mass: 0.007 }, 1), at: pen! }),
    ],
    does: () => [
      AutoMovieMotionHandling.pickUp({
        id: "picks", location: here(), from: at(STAGE_START.id, BEGIN), support: { a: worldAt(pen!), b: facing(onPart("pen")), clear: 0.03 },
        grip: gripOf({ on: onPart("pen"), at: { x: 0, y: 0, z: 0.115 }, out: AXES.up, fingers: AXES.ahead }), arrives: 0.45, loads: 0.12,
        closes: graspOf({ on: "pen", digits: ["Thumb", "Index", "Middle"], open: "pinched" }), holds: null, carry: null, stays: null, stance: UNSTATED,
      }),
      AutoMovieMotionHandling.bring({ id: "brings", location: here(), from: at("picks/lifts"), stays: 0, brings: [{ end: point, target: over(-0.035, 0.025, 0.025), arrives: 0.6, hold: tilted(45), stance: UNSTATED }] }),
      AutoMovieMotionHeldTool.write({
        id: "writes", location: here(), from: at("brings/end"), tip: point, surface: face, hold: tilted(45), first: { x: -0.035, z: 0.025, when: 0.2 },
        further: [{ x: -0.015, z: 0.02, when: 0.23, corner: true }, { x: 0.007, z: -0.018, when: 0.32 }], stance: UNSTATED,
        lifts: { end: point, target: over(0.007, 0.018, -0.018), arrives: 0.25, hold: tilted(45), stance: UNSTATED },
      }),
    ],
  });
}

/** An empty carton with a bar at each side, on the middle of the table. */
function carton(): IPlacedModel {
  return placeModel({ declaration: AutoMovieArchetypeBox.create({ location: here(), id: "load", width: 0.3, depth: 0.28, height: 0.2, mass: 0.6, sideHandles: true }, 1), at: PLACE });
}

/** The fingers go down round the bar at that side of the carton. */
function round(side: AutoMovieHumanSide) {
  return barGrip.join(side, { on: onPart("load", side), radius: 0.018, turn: side === "right" ? 0 : 180 });
}

function picks({ side, holds, carried }: { readonly side: AutoMovieHumanSide; readonly holds: IAutoMovieInstantReference | null; readonly carried: IAutoMovieVector3 | null }): IAutoMovieStagingGroup {
  return AutoMovieMotionHandling.pickUp({
    id: "picks", location: here(), from: at(STAGE_START.id, BEGIN), support: { a: tableAt.spot(), b: facing(onPart("load")), clear: 0.08 },
    grip: round(side), arrives: 0.4, loads: 0.2, closes: graspOf({ side, on: "load" }), holds,
    carry: carried === null ? null : comesTo(onPart("load"), worldAt(carried), 0.55), stays: holds === null ? null : 0, stance: UNSTATED,
  });
}

function puts(side: AutoMovieHumanSide, turned: number): IAutoMovieStagingGroup {
  return AutoMovieMotionHandling.putDown({
    id: "puts", location: here(), from: at("picks/end"), grip: null, place: { a: tableAt.spot(MARK, turned), b: facing(onPart("load")), clear: 0.05 },
    arrives: 0.45, releases: 0.2, opens: null, returns: goesHome({ side }), stays: null, stance: UNSTATED,
  });
}

/** Seconds of standing before the hand sets out. */
const BEGIN: number = 0.3;

/** Where the carton stands, and how far from there its mark is. */
const PLACE: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.45 };
const MARK = { x: 0.2 } as const;
const TABLE = tableAt(PLACE);

/** Where the needles lie, side by side and pointing ahead. */
const NEEDLE: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>> = { left: { x: 0.25, y: 1, z: 0.25 }, right: { x: -0.25, y: 1, z: 0.25 } };
