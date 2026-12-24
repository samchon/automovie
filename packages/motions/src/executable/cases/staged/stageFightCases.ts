import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { digitBends } from "./digitBends";
import { fightAct } from "./fightAct";
import { goesHome } from "./goesHome";

/**
 * Blows of a quarrel, and blows of a stage fight that go by or stop short. Both persons stand on
 * their places, and the one who is met gives way with the head or the trunk.
 */
export function stageFightCases(): readonly IStagedCase[] {
  return [
    quarrel("slap", [{ end: hand("Palm"), on: struck("leftJaw"), back: v(-0.4, -0.05, -0.1), along: v(1, 0, 0.15), speed: 4, chest: [-20, 15] }], { gives: turnsHead(-28) }),
    quarrel("backhand", [{ end: hand("HandBack"), on: struck("rightJaw"), back: v(0.3, -0.05, -0.12), along: v(-1, 0, 0.15), speed: 4, chest: [35, 5] }], { gives: turnsHead(28) }),
    quarrel("poke", [1, 2].map(() => ({ end: hand("IndexTip"), on: struck("sternum"), back: v(0, 0, -0.08), along: v(0, 0, 1), speed: 0.4 })), { shape: "one", gives: leansBack(0.05) }),
    quarrel("shove", [{ end: hand("Palm"), on: struck("sternum"), back: v(-0.02, 0, -0.14), along: v(0, 0, 1), speed: 1.2 }], { gives: leansBack(0.12) }),
    // Both palms on the two sides of the chest.
    quarrel("shove-both", SIDES.map((side) => ({ end: hand("Palm", side), on: struck(side === "left" ? "rightChest" : "leftChest"), back: v(0, 0, -0.14), along: v(0, 0, 1), speed: 1.2 })), { together: true, gives: leansBack(0.14) }),
    // The palm passes the jaw half a hand and a whole hand off it.
    ...([["stage-slap", 0.095], ["stage-slap-wide", 0.19]] as const).map(([name, off]) => clear(name, {
      blow: { end: hand("Palm"), on: beside("leftJaw", off), back: v(-0.35, -0.05, 0), along: v(1, 0, 0), speed: 4, chest: [-20, 15] }, region: "leftJaw", least: off - 0.02, most: off + 0.03,
    })),
    clear("stage-palm-strike", { blow: { end: hand("Palm"), on: beside("sternum", 0.2), back: v(-0.1, -0.05, -0.25), along: v(0, 0, 1), speed: null, chest: [-15, 10] }, region: "sternum", distance: 0.9, least: 0.05, most: 0.27, nearer: 0.15 }),
    clear("stage-headbutt", { blow: { end: onPart("a", "forehead"), on: beside("noseBridge", 0.12), back: v(0, 0.04, -0.2), along: v(0, 0, 1), speed: null }, region: "noseBridge", least: 0.03, most: 0.19, nearer: 0.05 }),
  ];
}

type IBlow = Pick<fightAct.IBlow, "end" | "on" | "back" | "along" | "speed" | "chest">;

interface IQuarrel {
  /** Whether the blows land at one moment. Else they follow each other. */
  readonly together?: boolean;

  /** Shape of the right hand. Flat when absent. */
  readonly shape?: keyof typeof FINGERS;

  /** What the other person does then. */
  readonly gives: readonly IAutoMovieStagingStatement[];
}

const v = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

/** The right hand of `a` lands on `b`, who gives way. */
function quarrel(name: string, blows: readonly IBlow[], { together = false, shape = "flat", gives }: IQuarrel): IStagedCase {
  const sides: readonly AutoMovieHumanSide[] = together ? SIDES : ["right"];
  return companyCase(`stagefight-${name}`, {
    seconds: 3, persons: partners(NEAR),
    does: () => [
      ...sides.map((side) => shaped(side, shape)),
      ...blows.flatMap((blow, index) => fightAct.blows({
        ...blow, id: index === 0 ? "blow" : `blow${index + 1}`, from: index === 0 || together ? BEGIN : at("blow/contact", 0.1), preparation: index === 0 || together ? 0.35 : 0.2, delivery: 0.18, finish: 0.2,
        returns: together || index === blows.length - 1 ? [goesHome({ side: sides[index % sides.length]!, arrives: 0.4 })] : [],
      })),
      ...gives,
    ],
  });
}

interface IClear {
  readonly blow: IBlow;

  /** The part of the partner that is spared, and metres between which the blow is off it. */
  readonly region: string;
  readonly least: number;
  readonly most: number;

  /** Metres to the partner. */
  readonly distance?: number;

  /** Metres by which it comes nearer. */
  readonly nearer?: number;
}

/** A blow that never touches. */
function clear(name: string, { blow, region, least, most, distance = NEAR, nearer }: IClear): IStagedCase {
  return companyCase(`stagefight-${name}`, {
    seconds: 3, persons: partners(distance),
    does: () => [
      shaped("right", "flat"), ...fightAct.blows({ ...blow, from: BEGIN, preparation: 0.35, delivery: 0.2, finish: 0.25, returns: blow.chest === undefined ? [] : [goesHome({ arrives: 0.4 })] }),
      seen.apart(blow.end, struck(region), "blow/contact", { least, most }), seen.apart(blow.end, struck(region), ["blow/turn", "blow/end"], { least: Math.min(least, 0.05) }),
      ...(nearer === undefined ? [] : [seen.moved(blow.end, "blow/turn", "blow/contact", { least: nearer }, seen.AHEAD)]),
    ],
  });
}

function partners(distance: number): readonly companyCase.IPerson[] {
  return [{ id: "a" }, { id: "b", at: v(0, 0, distance), facing: 180 }];
}

function shaped(side: AutoMovieHumanSide, shape: keyof typeof FINGERS): IAutoMovieStagingStatement {
  return AutoMovieMotionPosture.show({ id: `${side} hand`, location: here(), from: STAGE_START, bends: digitBends("a", side, shape), arrives: 0.4, lasts: null });
}

/** The head turns away with the blow and comes back. */
function turnsHead(degrees: number): readonly IAutoMovieStagingStatement[] {
  return [
    bodyWish.turns("the head gives", "b", "head", { at: at("blow/contact", 0.18), from: at("blow/contact") }, degrees), bodyWish.turns("the head comes back", "b", "head", { at: at("blow/contact", 0.75), from: at("blow/contact", 0.33) }, 0),
  ];
}

/** The trunk goes back by some metres and comes up again. */
function leansBack(metres: number): readonly IAutoMovieStagingStatement[] {
  return [
    bodyWish.goes("the trunk gives", "b", "chest", { at: at("blow/contact", 0.25), from: at("blow/contact") }, { z: -metres }), bodyWish.goes("the trunk comes back", "b", "chest", { at: at("blow/contact", 0.9), from: at("blow/contact", 0.45) }, { z: 0 }),
  ];
}

function hand(part: string, side: AutoMovieHumanSide = "right"): IAutoMovieFrameReference {
  return onPart("a", `${side}${part}`);
}

function struck(part: string): IAutoMovieFrameReference {
  return onPart("b", part);
}

/** A place some metres before a part of the partner. */
function beside(part: string, off: number): IAutoMovieFrameReference {
  return shifted(fightAct.placeOf(struck(part)), { z: -off });
}

const SIDES: readonly AutoMovieHumanSide[] = ["right", "left"];
const BEGIN = at(STAGE_START.id, 0.3);

/** Metres between two who quarrel. */
const NEAR: number = 0.52;
