import { AutoMovieArchetypeLadder, AutoMovieArchetypePlyoBox, AutoMovieArchetypeTree } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { footing } from "./footing";
import { gripWay } from "./gripWay";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { propAct } from "./propAct";
import { tilted } from "../../../internal/whole-body/tilted";
import { tumbleWay } from "./tumbleWay";

type IMove = gripWay.IMove;

/**
 * A ladder up and down, onto a landing and off it, and a branch of a tree up and down.
 *
 * All metres of the ladder, the landing and the tree, the degrees and the seconds are chosen.
 */
export function climbCases(): readonly IStagedCase[] {
  return [ladderCase("climb-ladder-up", up(3)), ladderCase("climb-ladder-down", [...up(3), ...down(3)]), ontoLanding(), offLanding(), treeCase("climb-tree-up", BRANCHED), treeCase("climb-tree-down", [...BRANCHED, ...GROUNDED])];
}

const SPAN = { from: "begin", to: null, sets: null } as const;
const LIMBS: readonly gripWay.Limb[] = ["leftHand", "rightHand", "leftFoot", "rightFoot"];

/** Metres from rung to rung, and half the thickness of a rung and of a rail. */
const SPACING: number = 0.305;
const ROUND: number = 0.015;

/** Metres from the ladder to who stands before it. */
const AWAY: number = 0.35;

function ladder(rungs: number): IPlacedModel {
  return placeModel({ declaration: AutoMovieArchetypeLadder.create({ location: here(), id: "ladder", kind: "fixed", rungs, spacing: SPACING, width: 0.41, rungDiameter: 2 * ROUND, mass: 1.5 }, 1), at: { x: 0, y: 0, z: 0 }, fixed: true });
}

/** Whoever faces the ladder has the own left at `-X`. */
function across(side: AutoMovieHumanSide, metres: number): number {
  return side === "left" ? -metres : metres;
}

/** A hand round a rung, and the ball of a foot on one. */
function gripped(side: AutoMovieHumanSide, rung: number): gripWay.IHold {
  return [barGrip.touch(side, { on: onPart("ladder", `rung${rung}`), radius: ROUND, x: across(side, 0.13), turn: 180 }, SPAN)];
}

function stepped(side: AutoMovieHumanSide, rung: number): gripWay.IHold {
  // A rung looks at the climber, with its `+Z` down.
  return rung === 0 ? stood(side) : [{ a: outAt({ x: across(side, 0.1), y: 0, z: -ROUND }, AXES.back, AXES.down, onPart("ladder", `rung${rung}`)), b: onPart("a", `${side}ToePads`), hold: { ...tilted(35), x: ZERO, y: ZERO, z: ZERO, turnY: bounded(20) }, ...SPAN }];
}

/** The foot where it stood at the begin. */
function stood(side: AutoMovieHumanSide): gripWay.IHold {
  return FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, SPAN));
}

/** The hips a leg over where the feet are between the rungs, some legs away from the ladder. */
function hips(rungs: number, away: number = 0.355): gripWay.IHips {
  return [worldAt({ x: 0, y: rungs * SPACING, z: 0 }), limbs.legs({ x: 0, y: 1, z: away })];
}

/** The hips of who stands on a level at a place. */
function over(place: IAutoMovieVector3, up: number = 1): gripWay.IHips {
  return [worldAt(place), limbs.legs({ x: 0, y: up, z: 0 })];
}

/** Before the ladder, on the ground. */
const FOOT: gripWay.IHips = over({ x: 0, y: 0, z: AWAY });

/** Both hands onto the ladder, and then foot, hand, foot, hand for every rung. */
function up(rungs: number): readonly IMove[] {
  return [
    ["rightHand", gripped("right", 5), 0.6, FOOT], ["leftHand", gripped("left", 4), 0.5, FOOT],
    ...Array.from({ length: rungs }, (_, before): readonly IMove[] => {
      const rung: number = before + 1;
      return [["leftFoot", stepped("left", rung), 1, hips(before + 0.1)], ["rightHand", gripped("right", 5 + rung), 1, hips(before + 0.5)], ["rightFoot", stepped("right", rung), 1, hips(before + 0.9)], ["leftHand", gripped("left", 4 + rung), 1, hips(rung)]];
    }).flat(),
  ];
}

/** The same holds the other way round, back to the ground. */
function down(rungs: number): readonly IMove[] {
  return [
    ...Array.from({ length: rungs }, (_, before): readonly IMove[] => {
      const rung: number = rungs - before - 1;
      return [["leftHand", gripped("left", 4 + rung), 1, hips(rung + 0.9)], ["rightFoot", stepped("right", rung), 1, hips(rung + 0.5)], ["rightHand", gripped("right", 5 + rung), 1, hips(rung + 0.3)], ["leftFoot", stepped("left", rung), 1, rung === 0 ? FOOT : hips(rung)]];
    }).flat(), ...lets(FOOT),
  ];
}

/** Both hands let go. */
function lets(place: gripWay.IHips): readonly IMove[] {
  return [["leftHand", null, 0.4, place], ["rightHand", null, 0.4, place]];
}

function ladderCase(name: string, moves: readonly IMove[]): IStagedCase {
  const [high, returns] = [2 + 3 * 4, moves.length > 2 + 3 * 4];
  return climbCase(name, { x: 0, y: 0, z: AWAY }, 180, () => [ladder(10)], moves, returns ? moves.length : undefined, [
    ...SIDES.flatMap((side) => [seen.past(`${side}Foot`, onPart("ladder", "rung3"), seen.UP, `climbs/move${high}`, { least: 0 }), seen.past(onPart("ladder", "rung4"), `${side}Foot`, seen.UP, `climbs/move${high}`, { least: 0 })]),
    ...(returns ? home(0) : []),
  ]);
}

/** A hand round a rail at a height. The rail to the left of the ladder is at the right hand of who climbs it. */
function railed(side: AutoMovieHumanSide, height: number): gripWay.IHold {
  return [barGrip.touch(side, { on: onPart("ladder", side === "left" ? "rightRail" : "leftRail"), radius: ROUND, x: height - 2.5 * SPACING, turn: side === "left" ? 180 : 0 }, SPAN)];
}

const DECK = { thick: 0.2, deep: 1, behind: 0.02, top: 4 * SPACING } as const;
const LANDS: number = -0.24;

function deck(): IPlacedModel {
  return placeModel({ declaration: AutoMovieArchetypePlyoBox.create({ location: here(), id: "deck", kind: "wood", height: DECK.thick, width: 1, depth: DECK.deep, mass: 60 }), at: { x: 0, y: DECK.top - DECK.thick, z: -DECK.behind - DECK.deep / 2 }, fixed: true });
}

function landed(side: AutoMovieHumanSide): gripWay.IHold {
  return [tumbleWay.sole(side, { x: across(side, 0.1), z: LANDS + DECK.behind + DECK.deep / 2 }, 180, SPAN, onPart("deck", "top"))];
}

/** Three rungs with the hands on the rails, and over their top onto the landing that is level with the fourth one. */
function ontoLanding(): IStagedCase {
  return climbCase("climb-ladder-access", { x: 0, y: 0, z: AWAY }, 180, () => [ladder(4), deck()], [
    ["rightHand", railed("right", 1.25), 0.6, FOOT], ["leftHand", railed("left", 1.15), 0.5, FOOT],
    ["leftFoot", stepped("left", 1), 1, hips(0.1)], ["rightHand", railed("right", 1.4), 1, hips(0.5)], ["rightFoot", stepped("right", 1), 1, hips(0.9)], ["leftHand", railed("left", 1.3), 1, hips(1)],
    ["leftFoot", stepped("left", 2), 1, hips(1.1)], ["rightHand", railed("right", 1.48), 1, hips(1.5)], ["rightFoot", stepped("right", 2), 1, hips(1.8)], ["leftHand", railed("left", 1.48), 1, hips(1.8)],
    // The knees stay bent, because the rails end below the hips from here on.
    ["leftFoot", stepped("left", 3), 1, hips(1.9)], ["rightFoot", stepped("right", 3), 1, hips(2.1, 0.3)], ["leftFoot", landed("left"), 1, hips(2.5, 0.05)], ["rightFoot", landed("right"), 1, hips(2.9, -0.16)], ...lets(over({ x: 0, y: DECK.top, z: LANDS })),
  ], 14, home(DECK.top));
}

/** Backward off the landing onto the third rung, and down to the ground. */
function offLanding(): IStagedCase {
  const ground = (side: AutoMovieHumanSide): gripWay.IHold => [tumbleWay.sole(side, { x: across(side, 0.1), z: AWAY }, 180, SPAN)];
  const low: gripWay.IHips = over({ x: 0, y: 2.3 * SPACING, z: LANDS + 0.04 });
  return climbCase("climb-ladder-access-down", { x: 0, y: DECK.top, z: LANDS }, 180, () => [ladder(4), deck()], [
    ["leftHand", railed("left", 1.48), 0.9, low], ["rightHand", railed("right", 1.48), 0.6, low], ["rightFoot", stepped("right", 3), 1.2, hips(2.3, 0.02)], ["leftFoot", stepped("left", 3), 1, hips(2.1, 0.3)],
    ["rightFoot", stepped("right", 2), 1, hips(1.9)], ["leftFoot", stepped("left", 2), 1, hips(1.8)], ["leftHand", railed("left", 1.3), 1, hips(1.6)], ["rightFoot", stepped("right", 1), 1, hips(1.3)], ["rightHand", railed("right", 1.4), 1, hips(1.1)],
    ["leftFoot", stepped("left", 1), 1, hips(1)], ["leftHand", railed("left", 1.15), 1, hips(0.8)], ["rightFoot", ground("right"), 1, hips(0.3)], ["rightHand", railed("right", 1.25), 1, hips(0.2)], ["leftFoot", ground("left"), 1, FOOT], ...lets(FOOT),
  ], 14, home(-DECK.top));
}

/** The tree, metres: half its trunk, its lowest branch and the half thickness of that, and the gap up to the next one. */
const TREE = { trunk: 0.3, branch: 1.8, half: 0.07, gap: 0.75, long: 2, breast: 1.3716 } as const;
const TOP: number = TREE.branch + TREE.half;

function tree(): IPlacedModel {
  return placeModel({
    declaration: AutoMovieArchetypeTree.create({
      location: here(), id: "tree", kind: "whiteOak", dbh: 2 * TREE.trunk, branches: 2, branchHeight: TREE.branch, branchGap: TREE.gap, branchLength: TREE.long, branchDiameter: 2 * TREE.half, divergence: 137.5, seatOut: 0.45, rupture: 57e6,
    }, 1), at: { x: 0, y: 0, z: 0 }, fixed: true,
  });
}

/** Metres from the middle of the trunk along the branch, which runs to `+Z`, to the place of its site. */
const MIDDLE: number = TREE.trunk + TREE.long / 2;

/** A hand round the branch, and a foot across it. Who looks at the branch has the trunk to the right. */
function branched(side: AutoMovieHumanSide, out: number): gripWay.IHold {
  return [barGrip.touch(side, { on: onPart("tree", "branch1"), radius: TREE.half, x: out - MIDDLE }, SPAN)];
}

function perched(side: AutoMovieHumanSide, out: number): gripWay.IHold {
  return [{ a: outAt({ x: 0, y: TOP, z: out }, AXES.up, AXES.right), b: onPart("a", `${side}Sole`), hold: { ...tilted(30), x: ZERO, y: ZERO, z: ZERO, turnY: bounded(40) }, ...SPAN }];
}

/** An end on the bark of the trunk at a height, which looks along the branch. */
function barked(end: string, height: number): gripWay.IHold {
  const trunk: IAutoMovieFrameReference = onPart("tree", "trunk");
  return [{ a: outAt({ x: 0, y: 0, z: TREE.breast - height }, AXES.up, AXES.back, trunk), b: onPart("a", end), hold: { ...tilted(45), x: ZERO, y: ZERO, z: ZERO }, ...SPAN }];
}

/** Where the person stands before the branch, and the hips so many legs over its top and on this side of it. */
const BEFORE = { x: 0.3, z: 0.8 } as const;
const at = (y: number, x: number = 0.32): gripWay.IHips => [worldAt({ x: 0, y: TOP, z: BEFORE.z }), limbs.legs({ x, y, z: 0 })];
const under = (up?: number): gripWay.IHips => over({ x: BEFORE.x, y: 0, z: BEFORE.z }, up);

/** Both hands over the branch, one foot against the trunk, up into a support, and both feet onto the branch. */
const BRANCHED: readonly IMove[] = [
  ["rightHand", branched("right", 0.62), 0.8, under()], ["leftHand", branched("left", 1), 0.5, under()], ["rightFoot", barked("rightSole", 0.75), 1, at(-0.83)], ["leftFoot", null, 1.2, at(-0.45)], ["rightFoot", null, 1.4, at(0.06, 0.22)],
  ["rightFoot", perched("right", 0.8), 1.2, at(0.3, 0.22)], ["rightHand", barked("rightPalm", 2.6), 1, at(0.52, 0.09)], ["leftHand", null, 0.4, at(0.57, 0.04)], ["leftFoot", perched("left", 1.05), 1, at(0.73, 0.02)], [null, null, 0.8, at(0.98, 0)],
];

/** The same way back, and down over both hands. */
const GROUNDED: readonly IMove[] = [
  ["leftFoot", null, 1, at(0.62, 0.05)], ["leftHand", branched("left", 1), 1, at(0.46, 0.13)], ["rightHand", branched("right", 0.62), 1, at(0.3, 0.22)], ["rightFoot", null, 1, at(0.06, 0.22)], ["rightFoot", barked("rightSole", 0.75), 1.4, at(-0.5)],
  ["leftFoot", stood("left"), 1.2, under(1.07)], ["rightFoot", stood("right"), 0.8, under()], ...lets(under()),
];

function treeCase(name: string, moves: readonly IMove[]): IStagedCase {
  const [high, returns] = [BRANCHED.length, moves.length > BRANCHED.length];
  return climbCase(name, { x: BEFORE.x, y: 0, z: BEFORE.z }, -90, () => [tree()], moves, returns ? moves.length - 2 : undefined, [
    ...SIDES.flatMap((side) => [seen.moved(`${side}Sole`, "climbs/begin", `climbs/move${high}`, { least: TOP - 0.03, most: TOP + TREE.gap }, seen.UP)]), ...(returns ? home(0) : []),
  ]);
}

/** What stands as high over its new ground as at the begin, and upright. */
function home(rises: number): readonly IAutoMovieStagingStatement[] {
  return [seen.moved("hips", "climbs/begin", "climbs/rested", { least: rises - 0.05, most: rises + 0.05 }, seen.UP), seen.leans("hips", "neck", seen.UP, "climbs/rested", { most: 15 })];
}

/** The climb of who stands at a place. Each hand is closed while it has a hold. */
function climbCase(name: string, place: IAutoMovieVector3, facing: number, things: NonNullable<companyCase.ICompany["things"]>, moves: readonly IMove[], stands: number | undefined, also: readonly IAutoMovieStagingStatement[]): IStagedCase {
  return companyCase(name, {
    seconds: gripWay.lasts(moves), persons: [{ id: "a", at: place, facing, moves: true }], things,
    does: () => [
      gripWay.climbs({ facing, moves, begins: Object.fromEntries(LIMBS.map((limb) => [limb, limb.endsWith("Hand") ? null : stood(limb === "leftFoot" ? "left" : "right")])) as Record<gripWay.Limb, gripWay.IHold>, ...(stands === undefined ? {} : { stands }) }),
      ...SIDES.map((side) => propAct.shapes(`${side} hand closes`, STAGE_START, side, FINGERS.gripped, 0.8, null)), ...also,
    ],
  });
}
