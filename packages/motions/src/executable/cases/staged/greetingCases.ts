import { SIGNS } from "../../../internal/sign/SIGNS";
import type { AutoMovieBodySide } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionBow } from "../../../templates/expression/expressive/AutoMovieMotionBow";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { handCase } from "./handCase";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { signCase } from "./signCase";
import { swung } from "./swung";
import { tilted } from "../../../internal/whole-body/tilted";
import { touchCase } from "./touchCase";
import { walkWay } from "./walkWay";
import { armAt } from "./armAt";

/**
 * Waves, raised hands, a palm that stops somebody, calls with the fingers or the head, curtsies,
 * bows and salutes.
 *
 * All places, degrees and seconds are chosen.
 */
export function greetingCases(): readonly IStagedCase[] {
  return [...waves(), wavesOnTheWay(), ...raised(), ...calls(), curtsy("light", "right"), curtsy("formal", "left"), ...bows(), ...salutes()];
}

/**
 * The trunk goes down from the hips over feet that stay, and the hips go back against its weight.
 * The hands slide down the thighs, lie on each other or on the heart.
 */
function bows(): readonly IStagedCase[] {
  /** The palms are on the seams after a quarter of the way down. */
  const slid = (name: string, to: string, bow: IBow): IStagedCase => {
    const { lowers, stays, rises } = bow;
    const palms = (site: string): touchCase.ITouch["ends"] => [["leftPalm", `left${site}`], ["rightPalm", `right${site}`]];
    return touchCase(`gesture-bow-${name}`, {
      ...bowed(bow), back: rises,
      touches: [{ arrives: lowers / 4, lasts: 0.03, ends: palms("ThighOuter"), fingers: { left: FINGERS.flat, right: FINGERS.flat } }, { arrives: (3 * lowers) / 4 - 0.03, lasts: stays, ends: palms(to) }],
    });
  };
  const [polite, formal] = [{ degrees: 30, lowers: 0.7, stays: 0.6, rises: 0.9 }, { degrees: 45, lowers: 0.9, stays: 1, rises: 1.2 }];
  return [
    slid("casual", "ThighFront", { degrees: 15, lowers: 0.45, stays: 0.3, rises: 0.6 }),
    handCase("gesture-bow-polite", {
      ...bowed(polite), back: polite.rises,
      strokes: [{
        arrives: polite.lowers, lasts: polite.stays, meets: [["rightPalm", facing(onPart("a", "leftHandBack")), tilted(20)]],
        hands: { left: { fingers: FINGERS.flat, at: { out: limbs.arm(0.07), up: limbs.arm(-0.57), ahead: limbs.arm(0.29), fingers: { x: -0.8, y: -0.6, z: 0 }, palm: { x: 0, y: 0, z: -1 } } }, right: { fingers: FINGERS.flat } },
      }],
    }),
    touchCase("gesture-bow-formal", {
      ...bowed(formal), back: formal.rises, touches: [{ arrives: formal.lowers, lasts: formal.stays, ends: [["rightPalm", "leftChest"]], fingers: { right: FINGERS.flat } }],
    }),
    slid("deepApology", "Knee", { degrees: 70, lowers: 1.1, stays: 1.8, rises: 1.45 }),
  ];
}

/** How deep a bow is, and when. */
type IBow = Pick<AutoMovieMotionBow.IBow, "degrees" | "lowers" | "stays" | "rises">;

/** The act `bow`, whose trunk is down from `low` to `left`. */
function bowed(bow: IBow): Required<Pick<handCase.IShown, "stands" | "also">> {
  return {
    stands: () => [AutoMovieMotionBow.bow({ ...bow, id: "bow", location: here(), from: STAGE_START, body: "a" })],
    also: ["low", "left"].map((moment) => promised(`the trunk is down at ${moment}`, here(), at(`bow/${moment}`), {
      type: "angle", a: { type: "world" }, axisA: AXES.up, b: { type: "aimed", from: onPart("a"), axis: AXES.up, toward: onPart("a", "neck") }, axisB: AXES.up,
    }, { least: bow.degrees - 10, most: bow.degrees + 10 })),
  };
}

/** The tip of the index is at the temple, or at the brim of a hat, with the palm as the service has it. */
function salutes(): readonly IStagedCase[] {
  return [
    signCase("gesture-salute-militaryUS", "salute"), signCase("gesture-salute-militaryBritish", "salutePalmOut"), signCase("gesture-salute-casualTwoFinger", "saluteLightly", { side: "left" }), signCase("gesture-salute-brim", "saluteAtBrim"),
  ];
}

function waves(): readonly IStagedCase[] {
  const { count = 0, cycle = 0.5 } = SIGNS.waveWide.times;
  return [
    ...([["friendly", "wave", "right"], ["enthusiastic", "waveWide", "left"], ["subtle", "waveSmall", "right"], ["royalParade", "waveRoyal", "left"]] as const).map(([manner, sign, side]) => signCase(`gesture-wave-${manner}`, sign, { side })),
    // The trunk sways to one side in the first half of each wave and to the other in the second.
    signCase("gesture-wave-both-hands", "waveWide", {
      both: true,
      also: [playRows("sways", 0.8, [
        [0, { "spine.abduction": 0 }],
        ...Array.from({ length: 2 * count }, (_, index): playRows.IRow => [index === 0 ? cycle / 4 : cycle / 2, { "spine.abduction": index % 2 === 0 ? 4 : -4 }]),
        [cycle / 4, { "spine.abduction": 0 }],
      ])],
    }),
  ];
}

/** Somebody goes away and waves meanwhile. The other arm hangs. */
function wavesOnTheWay(): IStagedCase {
  const steps = walkWay.along({ points: [{ z: 3 }], step: 0.7 });
  const walk = { steps, by: "leg", seconds: 0.6, arms: null } as const;
  const [cycle, arrives, lowers] = [0.4, 0.5, 0.5];
  const count: number = Math.floor((walkWay.lasts(walk) - arrives - lowers) / cycle);
  const waving = (out: number) => ({
    hands: {
      left: { at: armAt(0, 12) },
      right: { fingers: FINGERS.eased, at: { ...limbs.reach(out, 0.259, 0.207), from: "head", fingers: AXES.up, palm: AXES.ahead } },
    },
  } as const);
  const [first, ...others] = swung(waving(0.431), waving(0.586), { arrives, count, cycle });
  return handCase("gesture-wave-on-the-way", {
    back: null, stands: () => [walkWay.walks(walk)], strokes: [first, ...others, { arrives: lowers, hands: onSides({ fingers: FINGERS.eased, at: armAt(0, 12) }) }],
    also: [promised("the hand is up", here(), at("gesture/stroke1"), { type: "distance", from: onPart("a", "head"), to: onPart("a", "rightPalm"), along: AXES.up }, { least: limbs.arm(0.1) })],
  });
}

/** The hand is up for as long as stated: over the head, by the ear, for a taxi or against somebody. */
function raised(): readonly IStagedCase[] {
  const over = promised("the hand is over the head", here(), at("gesture/shown"), { type: "distance", from: onPart("a", "head"), to: onPart("a", "rightPalm"), along: AXES.up }, { least: limbs.arm(0.604) });
  return [
    signCase("gesture-raise-classroom", "raiseHand", { also: [over] }), signCase("gesture-raise-tired", "raiseTired", { side: "left" }), signCase("gesture-raise-tentative", "raiseTimid", { side: "left" }),
    signCase("gesture-raise-hailTaxi", "hail"), signCase("gesture-stop-palm", "stop", { side: "left" }),
  ];
}

/** The fingers curl and the wrist bends with them, or the head tosses, once for each call. */
function calls(): readonly IStagedCase[] {
  return [
    signCase("gesture-beckon-palmUpIndex", "beckonFinger"), signCase("gesture-beckon-palmUpAllFingers", "beckon", { side: "left" }), signCase("gesture-beckon-palmDown", "beckonDown"),
    // Up, over to the left and round to the left.
    signCase("gesture-beckon-headJerk", "callWithHead", {
      side: "left", also: [promised("the face turns to that side", here(), at("gesture/shown"), { type: "angle", a: { type: "world" }, axisA: AXES.ahead, b: onPart("a", "head"), axisB: AXES.ahead, about: AXES.up }, { least: 6 })],
    }),
  ];
}

/** One foot goes behind the other, and the hands spread beside a skirt. */
function curtsy(depth: "light" | "formal", behind: AutoMovieBodySide): IStagedCase {
  const { nods, ...sinks } = depth === "light" ? { sinks: 0.09, nods: 8, steps: 0.4, lowers: 0.5, stays: 0.3, rises: 0.6 } : { sinks: 0.215, nods: 16, steps: 0.5, lowers: 0.9, stays: 0.8, rises: 1.1 };
  return handCase(`gesture-curtsy-${depth}`, {
    stands: () => [AutoMovieMotionBow.curtsy({ ...sinks, id: "curtsy", location: here(), from: STAGE_START, body: "a", behind })],
    strokes: [{ arrives: sinks.steps + sinks.lowers, lasts: sinks.stays, hands: onSides({ fingers: FINGERS.eased, at: { out: limbs.arm(0.59), up: limbs.arm(-0.38), ahead: limbs.arm(0.16), fingers: { x: 0.6, y: -1, z: 0.3 }, palm: { x: -0.4, y: -0.2, z: -1 } } }) }],
    wears: { "head.flexion": nods }, back: sinks.rises + sinks.steps + 0.3,
    also: [promised("the swinging foot leaves the ground", here(), { type: "between", from: at("curtsy/still"), to: at("curtsy/placed"), share: 0.5 },
      { type: "distance", from: onPart("ground", "top"), to: onPart("a", `${behind}Heel`), along: AXES.up }, { least: limbs.leg(0.006) })],
  });
}
