import type { AutoMovieHumanSide, IAutoMovieStagingInstant } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { outOf } from "../../../internal/whole-body/outOf";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { airWay } from "./airWay";
import { armAt } from "./armAt";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { footing } from "./footing";
import { handAt } from "./handAt";
import { legSeen } from "./legSeen";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { setCase } from "./setCase";
import type { sized } from "../../../internal/whole-body/sized";
import { tumbleWay } from "./tumbleWay";

/**
 * A handstand that is held, a somersault ahead and one back to a mark, and a dive from a platform
 * into water that stops the body.
 *
 * All places, degrees and seconds are chosen.
 */
export function gymnasticsCases(): readonly IStagedCase[] {
  return [handstand(), salto("front", 1), salto("back", -0.7), dive()];
}

const GROUND = onPart("ground", "top");

/** Both hands come down ahead of a foot, one leg and then the other one goes up, and the body stands on the hands for two seconds. */
function handstand(): IStagedCase {
  const [lead, other, hands, holds] = ["left", "right", 1.05, 2] as const;
  const middle = (z: number) => ({ x: 0, z });
  const aside = (side: AutoMovieHumanSide, metres: number, z: number) => ({ x: outOf(side) * metres, z });
  const up = SIDES.map((side) => tumbleWay.foot(side, aside(side, 0.07, hands), 1.98));
  const stands = { root: tumbleWay.rootAt(middle(hands), 1.08, 0.04) } as const;
  const [first, ...others] = [
    beat("ready", 0.3, { root: setCase.hipsAt({ x: 0.05 }) }), beat("steps", 0.3, { named: [tumbleWay.foot(lead, aside(lead, 0.1, 0.25), 0.07)], sets: "ready" }), beat("kick", 0.3, { root: tumbleWay.rootAt(middle(0.42), 0.83), turns: tumbleWay.tips("steps", "x", 45) }),
    beat("handsDown", 0.4, { root: tumbleWay.rootAt(middle(0.62), 0.84), named: [tumbleWay.foot(other, aside(other, 0.1, -0.05), 1.2)], turns: tumbleWay.tips("kick", "x", 115) }), beat("inverted", 0.6, { ...stands, named: up, turns: tumbleWay.tips("handsDown", "x", 180) }),
    beat("held", holds, { ...stands, named: up }), beat("release", 0.6, { root: tumbleWay.rootAt(middle(0.62), 0.84), named: [tumbleWay.foot(other, aside(other, 0.1, -0.05), 1.1)], turns: tumbleWay.tips("held", "x", 115) }),
    beat("closes", 0.5, { root: tumbleWay.hipsAt(middle(0.4), 0.88), turns: tumbleWay.tips("release", "x", 10) }), beat("stood", 0.6, { root: tumbleWay.hipsAt(middle(0.48), 0.93) }),
  ];
  const lead1 = aside(lead, 0.1, 0.5);
  return companyCase("gymnastics-handstand", {
    seconds: [first!, ...others].reduce((sum, { arrives }) => sum + (typeof arrives === "number" ? arrives : 0), 0), persons: [{ id: "a", moves: true }],
    does: () => [
      AutoMovieMotionPassage.course({
        id: "tumbles", location: here(), from: STAGE_START, beats: [first!, ...others], balanced: [{ bodies: ["a"], from: "begin", to: "ready" }, { bodies: ["a"], from: "inverted", to: "held" }, { bodies: ["a"], from: "stood", to: null }],
        contacts: [
          ...FOOT_PARTS.map((part) => footing(`${lead}${part}`, {}, { from: "begin", to: "ready", sets: null })), footing(`${other}Heel`, {}, { from: "begin", to: "ready", sets: null }), footing(`${other}ToePads`, {}, { from: "begin", to: "kick", sets: null }),
          tumbleWay.sole(lead, lead1, 0, { from: "kick", to: "handsDown", sets: null }), ...SIDES.map((side) => tumbleWay.palm(side, aside(side, 0.21, hands), { from: "handsDown", to: "release", sets: "steps" }, 0)),
          // It comes down the way it went up: first the foot that left last.
          tumbleWay.sole(lead, lead1, 0, { from: "release", to: null, sets: "held" }), tumbleWay.sole(other, aside(other, 0.1, 0.5), 0, { from: "stood", to: null, sets: "release" }),
        ],
      }),
      ...SIDES.flatMap((side) => [seen.past(`${side}Palm`, GROUND, AXES.up, ["tumbles/handsDown", "tumbles/release"], { least: -0.01, most: 0.02 }), seen.past(`${side}Foot`, "hips", AXES.up, ["tumbles/inverted", "tumbles/held"], { least: limbs.leg(0.753) })]),
      seen.moved("hips", "tumbles/inverted", ["tumbles/inverted", "tumbles/held"], { most: limbs.leg(0.064) }),
    ],
  });
}

/** Once over with the knees at the chest, onto both feet at a mark. */
function salto(way: "front" | "back", ahead: number): IStagedCase {
  const sign: 1 | -1 = way === "front" ? 1 : -1;
  const shape = Object.fromEntries(SIDES.flatMap((side) => [[`${side}UpperLeg.flexion`, 115], [`${side}LowerLeg.flexion`, 120]]));
  const flight: airWay.IFlight = { apex: 0.7, dips: 0.32, ahead, gives: 0.3, arms: [[-35, 10], [165, 5], [75, 50], [60, 20]], turns: { axis: AXES.left, count: sign, shape } };
  return companyCase(`gymnastics-salto-${way}`, {
    seconds: airWay.lasts(flight), persons: [{ id: "a", moves: true }],
    does: () => [
      ...airWay.goes(flight), seen.moved("hips", STAGE_START.id, "goes/stood", { least: Math.abs(ahead) - 0.05, most: Math.abs(ahead) + 0.05 }, way === "front" ? AXES.ahead : AXES.back),
      airWay.sees("the head goes first", 0.25, { type: "distance", from: onPart("a"), to: onPart("a", "crown"), along: way === "front" ? AXES.ahead : AXES.back }, { least: limbs.leg(0.16) }),
      airWay.sees("the head is below", 0.5, { type: "distance", from: onPart("a"), to: onPart("a", "crown"), along: AXES.down }, { least: limbs.leg(0.16) }), ...SIDES.map((side) => legSeen.bent(side, "goes/closed", 105, 135)),
    ],
  });
}

/** Off the edge with both arms up, half round, and into the water hands first, where a stated way brings it to rest. */
function dive(): IStagedCase {
  /** Metres from the ground to the water and from there to the platform. */
  const [water, platform] = [5, 10] as const;
  const surface = worldAt({ x: 0, y: water, z: 0 });
  const [still, sinks, pushes, turns, stops] = [0.3, 0.5, 0.32, 1.5, 1.7] as const;
  const [low, over] = [armAt(-30, 10), { ...limbs.reach(0.12, 1.31, 0.09), fingers: AXES.up, palm: { x: -0.4, y: 0, z: 1 } }] as const;
  /** The first moment at which a hand meets the water. */
  const enters: IAutoMovieStagingInstant = {
    type: "instant", id: "enters", location: here(), at: { type: "event", that: { type: "within", measure: { type: "distance", from: surface, to: onPart("a", "leftPalm"), along: AXES.up }, within: { most: 0 } } },
  };
  const above = (id: string, from: string, to: string, when: string, least: sized.ILength) => promised(id, here(), at(when), { type: "distance", from: onPart("a", from), to: onPart("a", to), along: AXES.up }, { least });
  return companyCase("gymnastics-platform-dive", {
    seconds: still + sinks + pushes + turns + stops, persons: [{ id: "a", at: { x: 0, y: water + platform, z: 0 }, moves: true }],
    // Its edge is under the balls of the feet.
    boxes: [placeBox({ id: "platform", half: { x: 1, y: 0.15, z: 1 }, mass: null, at: { x: 0, y: water + platform - 0.15, z: -0.8 } })],
    does: () => [
      enters,
      // From the first touch on the water brakes it to rest below the surface.
      {
        type: "path", id: "sinks", location: here(), during: during(at("enters"), at(STAGE_START.id, still + sinks + pushes + turns + stops)), pace: { type: "eased" },
        course: { type: "points", frame: onPart("a"), in: { type: "world" }, points: [{ place: { x: 0, y: water - 2.5, z: 2.1 } }], attitude: { type: "free" } },
      },
      AutoMovieMotionPassage.course({
        id: "dives", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: "low" }],
        beats: [
          beat("still", still), beat("low", sinks, { root: setCase.hipsAt(limbs.legs({ y: -0.27, z: -0.19 })), named: [setCase.chestAt(limbs.legs({ z: 0.03 }))], sets: "still" }), beat("takeoff", pushes, { root: setCase.hipsAt(limbs.legs({ y: 0.03, z: 0.13 })) }),
          // It goes over by its own swing, a little less than half round, and the rest comes with the fall.
          beat("lined", turns, { root: { ...tumbleWay.rootAt({ x: 0, z: 1.9 }, 0, 0.25), place: { x: 0, z: 1.9 } }, turns: tumbleWay.tips("takeoff", "x", 174) }),
        ],
        contacts: SIDES.flatMap((side) => [footing(`${side}Heel`, {}, { from: "begin", to: "low", sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to: "takeoff", sets: null })]),
      }),
      ...SIDES.map((side) => propAct.brings(`${side} arm goes up`, at(STAGE_START.id, still), [propAct.comes(onPart("a", `${side}Palm`), handAt(side, low), sinks, propAct.nearly(35))], 0)),
      ...SIDES.map((side) => propAct.keeps(`${side} arm stays up`, at("dives/low"), propAct.comes(onPart("a", `${side}Palm`), handAt(side, over), pushes + 0.3, propAct.nearly(35)))),
      seen.moved("hips", "dives/takeoff", "enters", { least: limbs.leg(8.603) }, AXES.down), above("the hips are over the head", "crown", "hips", "enters", limbs.leg(0.43)), above("the feet are over the hips", "hips", "leftFoot", "enters", limbs.leg(0.54)), above("the head is over the hands", "leftPalm", "crown", "enters", limbs.arm(0.17)),
      promised("the water stops it below the surface", here(), at(STAGE_START.id, still + sinks + pushes + turns + stops), { type: "distance", from: surface, to: onPart("a"), along: AXES.up }, { least: -water, most: 0 }),
    ],
  });
}
