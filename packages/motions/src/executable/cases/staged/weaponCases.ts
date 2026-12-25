import { AutoMovieArchetypeSword } from "@automovie/archetypes";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { goesAlong } from "./goesAlong";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { metBy } from "./metBy";
import { propAct } from "./propAct";
import { standsUntil } from "./standsUntil";

/**
 * Somebody shows a sword: swings it in a figure of eight, holds it up, lets it fall or walks with it.
 *
 * All places, directions and seconds are chosen.
 */
export function weaponCases(): readonly IStagedCase[] {
  return [figureEight(), shown(), dropped(), carried()];
}

/** The hand stays before the chest while the point goes through both loops and twice over the middle. The feet stay. */
function figureEight(): IStagedCase {
  const pass = (hand: IAutoMovieVector3, blade: IAutoMovieVector3, seconds: number) => propAct.comes(HILT, bodyWish.aimed("a", hand, blade), seconds, propAct.nearly(12));
  const middle: IAutoMovieVector3 = { x: -0.15, y: 1.2, z: 0.45 };
  const [hilt, point] = [HILT, onPart("sword", "tip")];
  return companyCase("weapon-stage-prop-figure-eight", {
    seconds: 3, things: () => [sword()],
    does: () => [
      ...inRightHand(null),
      propAct.passes("swings", BEGIN, [
        pass({ x: -0.28, y: 1.28, z: 0.35 }, { x: -0.5, y: 0.55, z: 0.67 }, 0.3), pass(middle, AXES.ahead, 0.35),
        pass({ x: -0.08, y: 1.14, z: 0.4 }, { x: 0.55, y: -0.45, z: 0.7 }, 0.22), pass({ x: -0.05, y: 1.25, z: 0.38 }, { x: 0.5, y: 0.55, z: 0.67 }, 0.25), pass(middle, AXES.ahead, 0.22),
        pass({ x: -0.25, y: 1.14, z: 0.4 }, { x: -0.55, y: -0.45, z: 0.7 }, 0.22), pass({ x: -0.28, y: 1.28, z: 0.35 }, { x: -0.5, y: 0.55, z: 0.67 }, 0.25),
      ]),
      propAct.home(at("swings/end"), "right", 0.35),
      ...["arrival1", "arrival4"].map((moment) => seen.past(point, hilt, AXES.ahead, `swings/${moment}`, { least: 0.6 })),
      ...["arrival2", "arrival3"].map((moment) => seen.past(point, hilt, AXES.left, `swings/${moment}`, { least: 0.2 })), seen.past(point, hilt, AXES.left, "swings/arrival5", { most: -0.2 }),
    ],
  });
}

/** The sword is held up before the person, stays there and comes down again. */
function shown(): IStagedCase {
  return companyCase("weapon-prop-cue", {
    seconds: 2.6, things: () => [sword()],
    does: () => [
      ...inRightHand(null), propAct.brings("shows", BEGIN, [propAct.comes(HILT, bodyWish.aimed("a", { x: -0.2, y: 1.4, z: 0.35 }, AXES.up), 0.6, propAct.nearly(8))], 0.8), propAct.home(at("shows/end"), "right", 0.6),
      seen.past(onPart("sword", "tip"), HILT, AXES.up, "shows/brought", { least: 0.6 }), seen.past("rightPalm", "hips", AXES.up, "shows/brought", { least: limbs.arm(0.518) }),
    ],
  });
}

/** The hand opens, and the sword falls by its weight and comes to lie on the ground. */
function dropped(): IStagedCase {
  const opens = at(STAGE_START.id, 0.4);
  return companyCase("weapon-drop", {
    seconds: 2, things: () => [sword()],
    does: () => [
      inHand.round("right", "sword", "grip", GRIP, {}, opens), propAct.shapes("right holds", STAGE_START, "right", FINGERS.gripped, 0.2, opens), propAct.shapes("right opens", opens, "right", FINGERS.flat, 0.15, null),
      metBy(["sword"], ["ground"], { type: "solid" }), { ...after("lies", STAGE_START, 1.8), location: here() },
      seen.past(HILT, onPart("ground", "top"), AXES.up, "lies", { least: 0, most: 0.12 }), seen.past(onPart("sword", "tip"), onPart("ground", "top"), AXES.up, "lies", { least: -0.005, most: 0.12 }),
    ],
  });
}

/** The person walks 2 m with the sword before the right side of the body, its point up and ahead. */
function carried(): IStagedCase {
  const walk = { step: 0.5, steps: 5, seconds: 0.7 } as const;
  return companyCase("weapon-armed-travel", {
    seconds: 0.3 + goesAlong.lasts(walk) + 0.4, persons: [{ id: "a", moves: true }], things: () => [sword()],
    does: () => [
      ...inRightHand(null), standsUntil("a", BEGIN), goesAlong({ id: "walks", from: BEGIN, ...walk, carries: ["sword"] }),
      propAct.keeps("carries", STAGE_START, propAct.comes(HILT, shifted(onPart("a"), { x: -0.27, y: 0.12, z: 0.25 }, bodyWish.turnTo({ x: 0, y: 0.85, z: 0.53 })), 0.3, propAct.nearly(12))),
      seen.past(onPart("sword", "tip"), HILT, AXES.up, ["walks/off1", "walks/land5"], { least: 0.45 }), seen.moved(HILT, "walks/off1", "walks/end", { least: 1.9, most: 2.1 }, AXES.ahead),
    ],
  });
}

/** The right hand has the grip, the blade beyond the thumb. */
function inRightHand(lasts: null) {
  return [inHand.round("right", "sword", "grip", GRIP, {}, lasts), propAct.shapes("right holds", STAGE_START, "right", FINGERS.gripped, 0.2, lasts)];
}

function sword(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeSword.create({ location: here(), kind: "armingSword", id: "sword" }, 1));
}

const BEGIN = at(STAGE_START.id, 0.3);

/** The sword itself, whose origin lies in its guard and whose `+Y` runs along the blade. */
const HILT = onPart("sword");

/** Metres from the middle line of the grip to its surface. */
const GRIP: number = 0.015;
