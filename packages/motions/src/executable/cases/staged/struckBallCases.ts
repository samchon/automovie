import { AutoMovieArchetypeBaseballBat } from "@automovie/archetypes";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { v } from "../../../internal/statement/v";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { ballAct } from "./ballAct";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { hitAct } from "./hitAct";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { metBy } from "./metBy";
import { oneFootWay } from "./oneFootWay";
import { strideWay } from "./strideWay";

/** A ball is met with the forehead, the instep, the chest, the thigh and a bat. */
export function struckBallCases(): readonly IStagedCase[] {
  return [header(), kick(), chestTrap(), thighTrap(), baseballHit()];
}

/** The trunk leans back and snaps ahead with the head, and the feet stay. */
function header(): IStagedCase {
  return companyCase("sport-header", {
    seconds: 2, things: () => [ballAct.ball("football")],
    does: () => [
      ...hitAct.hits({
        end: onPart("a", "forehead"), striker: { bodies: ["a"] }, struck: FOOTBALL, meets: v(0, 1.66, 0.32), toward: AHEAD, back: v(0, 1.58, -0.1), through: v(0, 1.6, 0.27), leaves: 8, preparation: 0.55, delivery: 0.16, finish: 0.25,
      }),
      bodyWish.looks("the forehead looks at the ball", "a", "forehead", { at: at("hit/contact"), from: at("hit/turn") }, v(0, 0.2, 1), 30), bodyWish.goes("hips stay", "a", undefined, { at: at("hit/contact"), from: at("hit/turn") }, { z: -0.04 }),
      seen.past("head", "hips", AXES.ahead, "hit/turn", { most: 0 }), seen.moved("forehead", "hit/turn", "hit/contact", { least: limbs.leg(0.269) }, AXES.ahead), GRASS,
    ],
  });
}

/** The leg is drawn back over the standing foot, and the instep drives the ball along the ground. */
function kick(): IStagedCase {
  const instep = onPart("a", "rightFootTop");
  return companyCase("sport-kick-ball", {
    seconds: 3, persons: [{ id: "a", moves: true }], things: () => [ballAct.ball("football")],
    does: () => [
      oneFootWay({ side: "right", lasts: 0.8 }),
      ...hitAct.hits({
        from: at("goes/loads"), end: instep, striker: { bodies: ["a"] }, struck: FOOTBALL, meets: { ...v(-0.09, ballAct.RADIUS.football, 0.44), by: "scene" }, toward: AHEAD,
        back: v(-0.12, 0.42, -0.55), through: v(-0.05, 0.42, 0.72), chest: [-10, 10, 15], leaves: 5, preparation: 0.32, delivery: 0.2, finish: 0.22,
      }),
      bodyWish.looks("the instep looks ahead", "a", "rightFootTop", { at: at("hit/contact"), from: at("hit/turn") }, v(0, 0.4, 0.9), 35),
      // The arm of the other side balances the leg.
      bodyWish.goes("the left hand goes ahead", "a", "leftPalm", { at: at("hit/turn"), from: at("goes/loads") }, { x: 0.45, y: 1.05, z: 0.25 }), bodyWish.goes("the left hand comes back", "a", "leftPalm", { at: at("hit/finish"), from: at("hit/turn") }, { x: 0.35, y: 0.9, z: -0.15 }),
      seen.past(instep, "rightUpperLeg", AXES.ahead, "hit/turn", { most: limbs.metre(-0.35) }), seen.bent("rightLowerLeg", "hit/turn", 50, 130), seen.past(instep, onPart("ground", "top"), AXES.up, ["hit/turn", "hit/finish"], { least: limbs.metre(0.02) }), GRASS,
    ],
  });
}

/** A ball that comes down is met with the chest, which gives way, and drops before the feet. */
function chestTrap(): IStagedCase {
  return companyCase("sport-chest-trap", {
    seconds: 2, things: () => [ballAct.coming("football", ON_CHEST, INCOMING, COMES)],
    does: () => [...taken({ direction: v(0, -0.96, 0.28), leaves: 0.8 }), seen.moved(FOOTBALL.frame, "chest/contact", "chest/end", { most: limbs.metre(-0.05) }, AXES.up), GRASS],
  });
}

/** From the chest it goes a little up and falls on the raised thigh, which takes its speed. */
function thighTrap(): IStagedCase {
  const thigh = onPart("a", "rightThighFront");
  const met: IAutoMovieVector3 = v(-0.09, 0.98, 0.42);
  const normal: IAutoMovieVector3 = v(0, 0.8, 0.6);
  return companyCase("sport-thigh-trap", {
    seconds: 3, persons: [{ id: "a", moves: true }], things: () => [ballAct.coming("football", ON_CHEST, INCOMING, COMES)],
    does: () => [
      oneFootWay({ side: "right", still: 0.1, loads: 0.4, lasts: 0.8 }), ...taken({ direction: v(0, 1, 0), leaves: { target: bodyWish.spot("a", met), arrives: 0.44 } }),
      ...hitAct.hits({
        id: "thigh", from: at("goes/loads"), end: thigh, striker: { bodies: ["a"] }, struck: FOOTBALL, meets: met, normal, toward: v(0, -0.8, 0.6), waits: false,
        // The thigh sinks with the ball, so the ball does not spring away.
        back: v(-0.09, 0.95, 0.36), through: v(-0.09, 0.82, 0.3), leaves: 0.6, preparation: 0.35, delivery: at("chest/arrival"), finish: 0.2,
      }),
      bodyWish.looks("the thigh looks up", "a", "rightThighFront", { at: at("thigh/contact"), from: at("thigh/turn") }, normal, 30), bodyWish.bends("the shank hangs", "a", "rightLowerLeg", { at: at("thigh/contact"), from: at("thigh/turn") }, 75),
      seen.moved(FOOTBALL.frame, "chest/contact", "thigh/contact", { most: limbs.metre(-0.2) }, AXES.up), seen.past("rightSole", onPart("ground", "top"), AXES.up, "thigh/contact", { least: limbs.leg(0.108) }), GRASS,
    ],
  });
}

/** The chest meets the ball where it comes, and goes back with it. */
function taken({ direction, leaves }: { readonly direction: IAutoMovieVector3; readonly leaves: hitAct.IHit["leaves"] }) {
  return hitAct.hits({
    id: "chest", from: STAGE_START, end: onPart("a", "sternum"), striker: { bodies: ["a"] }, struck: FOOTBALL, meets: ON_CHEST, normal: AHEAD, toward: direction, waits: false,
    back: v(0, 1.27, 0.19), through: v(0, 1.25, 0.08), leaves, preparation: 0.35, delivery: COMES - 0.35, finish: 0.25,
  });
}

/** Both hands swing the bat from over the right shoulder, and the ball goes to the left of the batter, where the pitcher stands. */
function baseballHit(): IStagedCase {
  const [strike, grip] = [onPart("bat", "face"), onPart("bat", "primaryGrip")];
  const support = barGrip.join("left", { on: onPart("bat", "supportGrip"), radius: HANDLE, turn: 180 });
  const { gripTurn } = hitAct;
  return companyCase("sport-baseball-hit", {
    seconds: 3.6, persons: [{ id: "a", moves: true }],
    things: () => [ballAct.ball("baseball"), inHand.placed(placeModel({ declaration: AutoMovieArchetypeBaseballBat.create({ location: here(), id: "bat", model: "s154", diameter: 0.064, handleDiameter: 2 * HANDLE }, 1), at: v(0, 0, 0) }))],
    does: () => [
      strideWay({ side: "left", to: limbs.metres({ x: 0.2 }), loads: 0.5, sinks: 0.07 }), inHand.round("right", "bat", "primaryGrip", HANDLE),
      ...hitAct.hits({
        end: strike, striker: { bodies: ["bat"] }, struck: { body: "ball", frame: onPart("ball", "grip"), radius: ballAct.RADIUS.baseball }, meets: v(0.08, 0.98, 0.86), toward: v(1, 0, 0), back: v(-0.5, 1.72, -0.2), through: v(0.6, 1.45, 0.3),
        stands: { part: grip, turns: [gripTurn(v(0.7, 0.1, 0.7), v(-0.3, 0.85, -0.42)), gripTurn(v(1, 0, 0), v(0, 0, 1)), gripTurn(v(0, 0.2, -1), v(0.9, 0.3, 0.1))] },
        chest: [-45, 25, 60], leaves: 14, preparation: at("goes/plants"), delivery: 0.24, finish: 0.35, grips: [support],
      }),
      seen.past(strike, "rightUpperArm", AXES.up, "hit/turn", { least: limbs.metre(0.1) }), seen.apart(onPart("bat", "supportGrip"), "leftPalm", "hit/contact", { most: HANDLE + 0.02 }), GRASS,
    ],
  });
}

const AHEAD: IAutoMovieVector3 = v(0, 0, 1);
const FOOTBALL: hitAct.IStruck = { body: "ball", frame: onPart("ball", "grip"), radius: ballAct.RADIUS.football };

/** Where and how fast a ball comes to the chest, and after how many seconds. */
const ON_CHEST: bodyWish.IPlace = { ...v(0, 1.3, 0.25), by: "scene" };
const INCOMING: IAutoMovieVector3 = v(0, -2, -5);
const COMES: number = 0.6;

/** Metres from the middle of the handle of the bat to the palms. */
const HANDLE: number = 0.0125;

const GRASS = metBy(["ball"], ["ground"], { type: "solid" });
