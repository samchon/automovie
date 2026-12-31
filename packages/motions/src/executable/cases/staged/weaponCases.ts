import { AutoMovieArchetypeSword } from "@automovie/archetypes";
import type { IAutoMovieStagingPath, IAutoMovieVector3 } from "@automovie/interface";

import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { BEGIN } from "./BEGIN";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { goesAlong } from "./goesAlong";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { partModel } from "./partModel";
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
      ...["arrival1", "arrival4"].map((moment) => bodySeen.past(point, hilt, AXES.ahead, `swings/${moment}`, { least: 0.6 })),
      ...["arrival2", "arrival3"].map((moment) => bodySeen.past(point, hilt, AXES.left, `swings/${moment}`, { least: 0.2 })), bodySeen.past(point, hilt, AXES.left, "swings/arrival5", { most: -0.2 }),
    ],
  });
}

/** The sword is held up before the person, stays there and comes down again. */
function shown(): IStagedCase {
  return companyCase("weapon-prop-cue", {
    seconds: 2.6, things: () => [sword()],
    does: () => [
      ...inRightHand(null), propAct.brings("shows", BEGIN, [propAct.comes(HILT, bodyWish.aimed("a", { x: -0.2, y: 1.4, z: 0.35 }, AXES.up), 0.6, propAct.nearly(8))], 0.8), propAct.home(at("shows/end"), "right", 0.6),
      bodySeen.past(onPart("sword", "tip"), HILT, AXES.up, "shows/brought", { least: 0.6 }), bodySeen.past("rightPalm", "hips", AXES.up, "shows/brought", { least: limbs.arm(0.518) }),
    ],
  });
}

/** The hand holds the sword level and opens. The sword falls, meets the ground with its pommel first and comes to lie flat. */
function dropped(): IStagedCase {
  const [opens, falls] = [at(STAGE_START.id, 0.4), 0.38];
  const out: IAutoMovieVector3 = { x: -0.25, y: 0.75, z: 0.3 };
  /** The guard at a height over the ground, the blade ahead with its flat side down and its point so much higher for each metre. */
  const lies = (seconds: number, y: number, rises: number, speed: number) => ({
    point: { place: { x: 0, y, z: 0 }, at: at(STAGE_START.id, seconds), velocity: { x: 0, y: -speed, z: 0 } },
    key: { at: at(STAGE_START.id, seconds), rotation: bodyWish.turnTo({ x: 0, y: rises, z: 1 }, AXES.left) },
  });
  // From rest to twice the mean speed is the parabola of a fall.
  const marks = [lies(0.4 + falls, 0.06, 0.21, (2 * (out.y - 0.06)) / falls), lies(0.9, LIES, FLAT, 0), lies(2, LIES, FLAT, 0)];
  const way: IAutoMovieStagingPath = {
    type: "path", id: "sword falls", location: here(), during: during(opens, at(STAGE_START.id, 2)), pace: { type: "keyed" },
    course: { type: "points", frame: HILT, in: bodyWish.spot("a", { ...out, y: 0 }), points: marks.map(({ point }) => point), attitude: { type: "keyed", keys: marks.map(({ key }) => key) } },
  };
  return companyCase("weapon-drop", {
    seconds: 2, things: () => [sword()],
    does: () => [
      ...inHand.grips("right", "sword", "grip", GRIP, {}, opens), propAct.shapes("right opens", opens, "right", FINGERS.flat, 0.15, null),
      propAct.brings("holds it out", STAGE_START, [propAct.comes(HILT, bodyWish.aimed("a", out, AXES.ahead, AXES.left), 0.3, propAct.nearly(12))], opens), propAct.home(at("holds it out/end"), "right", 0.6),
      way, { ...after("lies", STAGE_START, 1.8), location: here() },
      bodySeen.past(HILT, GROUND_TOP, AXES.up, "lies", { least: 0, most: 0.12 }), bodySeen.past(onPart("sword", "tip"), GROUND_TOP, AXES.up, "lies", { least: -0.005, most: 0.12 }),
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
      bodySeen.past(onPart("sword", "tip"), HILT, AXES.up, ["walks/off1", "walks/land5"], { least: 0.45 }), bodySeen.moved(HILT, "walks/off1", "walks/end", { least: 1.9, most: 2.1 }, AXES.ahead),
    ],
  });
}

/** The right hand has the grip, the blade beyond the thumb. */
function inRightHand(lasts: null) {
  return inHand.grips("right", "sword", "grip", GRIP, {}, lasts);
}

function sword(): IPlacedModel {
  return inHand.loose(partModel("sword", AutoMovieArchetypeSword.part({ kind: "armingSword" })));
}

/** The sword itself, whose origin lies in its guard and whose `+Y` runs along the blade. */
const HILT = onPart("sword");

/** Metres of the guard over the ground, and of the point over the guard for each metre, while the sword lies on its pommel and its point. */
const [LIES, FLAT] = [0.021, -0.025] as const;

/** Metres from the middle line of the grip to its surface. */
const GRIP: number = 0.015;
