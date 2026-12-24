import type { AutoMovieHumanSide, IAutoMovieStagingGroup } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import type { AutoMovieMotionSign } from "../../../templates/expression/expressive/AutoMovieMotionSign";
import { FACES } from "../../../internal/expression/FACES";
import { SIGNS } from "../../../internal/sign/SIGNS";
import type { IStagedCase } from "./IStagedCase";
import { limbs } from "./limbs";
import type { playRows } from "./playRows";
import { promised } from "./promised";
import { signCase } from "./signCase";

/**
 * Open palms, a back that rounds or opens, hands joined in greeting or prayer, and a plea.
 *
 * All places, degrees and seconds are chosen.
 */
export function feelingCases(): readonly IStagedCase[] {
  return [...palms(), ...bearings(), ...prayers(), signCase("gesture-plead-beg", "plead")];
}

function palms(): readonly IStagedCase[] {
  // One hand is offered low and far out, as to a dog.
  return [signCase("gesture-palms-up", "openPalms"), signCase("gesture-palms-up-low", "offerPalm")];
}

/** A slump and its opposite. */
function bearings(): readonly IStagedCase[] {
  const lower = (moment: string) => promised("the head is lower", here(), at(moment), { type: "distance", from: held(onPart("a", "head"), STAGE_START), to: onPart("a", "head"), along: UP }, { most: limbs.leg(-0.006) });
  const { face: _, ...bare } = SIGNS.slump;
  const { near: { bends } } = SIGNS.squareShoulders;
  return [
    // The arms hang down from their shoulders however far the back rounds, or ride along with it.
    signCase("gesture-slump", "slump", { also: [...SIDES.map((side) => hangs(side, 0.7, 1.2)), lower("gesture/shown")] }), signCase("gesture-slump-kept", bare, { also: [lower("gesture/shown")] }),
    signCase("gesture-defeated-slump", "slumpDeep", { times: { back: null }, also: [...SIDES.map((side) => hangs(side, 1.7, 2)), lower("gesture/shown")] }),
    // The hands close at the sides.
    signCase("gesture-square-shoulders", "squareShoulders", {
      also: SIDES.map((side) => promised(`the ${side} hand is closed`, here(), at("gesture/shown"), { type: "distance", from: onPart("a", `${side}MiddleTip`), to: onPart("a", `${side}Palm`) }, { most: limbs.arm(0.086) })),
    }),
    signCase("gesture-square-shoulders-open", { near: { bends }, times: { arrives: 0.45, lasts: 0.8, back: null } }),
  ];
}

/** The fingers of an arm at ease point to the ground. */
function hangs(side: AutoMovieHumanSide, arrives: number, lasts: number): IAutoMovieStagingGroup {
  return AutoMovieMotionReach.look({
    id: `${side} hangs`, location: here(), from: at(STAGE_START.id, 0.3), frame: onPart("a", `${side}Palm`), axis: AHEAD, toward: worldAt({ x: 0, y: -1000, z: 0 }), within: 15, arrives, lasts,
  });
}

/** The palms lie on each other before the breast, the nose or the brow, under the chin or over the head. */
function prayers(): readonly IStagedCase[] {
  type Joined = "joinPalms" | "joinPalmsAtNose" | "joinPalmsAtBrow" | "pray";
  /** The same palms with another bow, or at another place. */
  const prayed = (name: string, sign: Joined, bends: AutoMovieMotionSign.ISign.IPose["bends"] & object, face?: playRows.IShown, place?: { readonly from: string; readonly up: number; readonly ahead: number }): IStagedCase => {
    const { near } = SIGNS[sign];
    const other = place === undefined ? near.other : { ...near.other, at: { ...near.other!.at!, ...place } };
    return signCase(`gesture-prayer-${name}`, { near: { ...near, other: other!, bends }, times: { arrives: 0.6, lasts: place === undefined ? 1.4 : 0.8 }, ...(face === undefined ? {} : { face }) });
  };
  const bows = (spine: number, head: number): playRows.IShown => ({ "spine.flexion": spine, "head.flexion": head });
  return [
    signCase("gesture-prayer-namaste", "joinPalms"), prayed("gassho", "joinPalms", bows(14, 4)), prayed("thaiWaiPeer", "joinPalms", bows(3, 8), FACES.smile),
    // The higher the other one stands, the higher the hands and the lower the bow. The thumbs are at the nose and between the brows.
    signCase("gesture-prayer-thaiWaiElder", "joinPalmsAtNose"), signCase("gesture-prayer-thaiWaiReverent", "joinPalmsAtBrow"), signCase("gesture-prayer-claspedPrayer", "pray"),
    prayed("chin", "joinPalms", {}, undefined, { from: "head", up: -0.17, ahead: 0.29 }), prayed("claspedChin", "pray", {}, undefined, { from: "head", up: -0.19, ahead: 0.31 }), prayed("overhead", "joinPalms", {}, undefined, { from: "head", up: 0.71, ahead: 0 }),
  ];
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const UP = { x: 0, y: 1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };

