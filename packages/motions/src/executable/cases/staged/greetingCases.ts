import { SIGNS } from "../../../internal/sign/SIGNS";
import { AutoMovieGeometryRotationOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieFrameOffset, IAutoMovieStagingGroup } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "../../../internal/whole-body/beat";
import type { fingerBends } from "./fingerBends";
import { footing } from "./footing";
import type { handAt } from "./handAt";
import { handCase } from "./handCase";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { setCase } from "./setCase";
import { sized } from "../../../internal/whole-body/sized";
import { signCase } from "./signCase";
import { tilted } from "../../../internal/whole-body/tilted";
import { touchCase } from "./touchCase";

/**
 * Waves, raised hands, a palm that stops somebody, calls with the fingers or the head, curtsies,
 * bows and salutes.
 *
 * All places, degrees and seconds are chosen.
 */
export function greetingCases(): readonly IStagedCase[] {
  return [...waves(), ...raised(), ...calls(), curtsy("light", "right"), curtsy("formal", "left"), ...bows(), ...salutes()];
}

/**
 * The trunk goes down from the hips over feet that stay, and the hips go back against its weight.
 * The hands slide down the thighs, lie on each other or on the heart.
 */
function bows(): readonly IStagedCase[] {
  /** The palms are on the seams after a quarter of the way down. */
  const slid = (name: string, to: string, bow: IBow): IStagedCase => {
    const { arrives, lasts, back } = bow;
    const palms = (site: string): touchCase.ITouch["ends"] => [["leftPalm", `left${site}`], ["rightPalm", `right${site}`]];
    return touchCase(`gesture-bow-${name}`, {
      ...bowed(bow), back,
      touches: [{ arrives: arrives / 4, lasts: 0.03, ends: palms("ThighOuter"), fingers: { left: FINGERS.flat, right: FINGERS.flat } }, { arrives: (3 * arrives) / 4 - 0.03, lasts, ends: palms(to) }],
    });
  };
  const [polite, formal] = [{ degrees: 30, behind: 0.05, arrives: 0.7, lasts: 0.6, back: 0.9 }, { degrees: 45, behind: 0.085, arrives: 0.9, lasts: 1, back: 1.2 }];
  return [
    slid("casual", "ThighFront", { degrees: 15, behind: 0.02, arrives: 0.45, lasts: 0.3, back: 0.6 }),
    handCase("gesture-bow-polite", {
      ...bowed(polite), back: polite.back,
      strokes: [{
        arrives: polite.arrives, lasts: polite.lasts, meets: [["rightPalm", facing(onPart("a", "leftHandBack")), tilted(20)]],
        hands: { left: { fingers: FINGERS.flat, at: { out: 0.04, up: -0.33, ahead: 0.17, fingers: { x: -0.8, y: -0.6, z: 0 }, palm: { x: 0, y: 0, z: -1 } } }, right: { fingers: FINGERS.flat } },
      }],
    }),
    touchCase("gesture-bow-formal", {
      ...bowed(formal), back: formal.back, touches: [{ arrives: formal.arrives, lasts: formal.lasts, ends: [["rightPalm", "leftChest"]], fingers: { right: FINGERS.flat } }],
    }),
    slid("deepApology", "Knee", { degrees: 70, behind: 0.13, arrives: 1.1, lasts: 1.8, back: 1.45 }),
  ];
}

/** How deep a bow is, and when. */
interface IBow {
  /** Degrees by which the trunk leans. */
  readonly degrees: number;

  /** Metres by which the hips go back. */
  readonly behind: number;

  /** Seconds down, there and up. */
  readonly arrives: number;
  readonly lasts: number;
  readonly back: number;
}

/** The act `bow`, whose trunk is down from `low` to `left`. */
function bowed({ degrees, behind, arrives, lasts, back }: IBow): Required<Pick<handCase.IShown, "stands" | "also">> {
  // The chest is about 0.28 m over the hips.
  const down = { root: setCase.hipsAt({ y: -0.01, z: -behind }), named: [setCase.chestAt({ z: 0.28 * Math.sin((degrees * Math.PI) / 180) - behind })] };
  return {
    stands: () => [AutoMovieMotionPassage.course({
      id: "bow", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: null }],
      beats: [
        beat("still", 0.3), beat("low", arrives, { ...down, sets: "still" }), beat("left", lasts, down),
        beat("risen", back, { root: setCase.hipsAt({}), named: [setCase.chestAt({})] }),
      ],
      contacts: ["leftHeel", "leftToePads", "rightHeel", "rightToePads"].map((part) => footing(part, {}, { from: "begin", to: null, sets: null })),
    })],
    also: ["low", "left"].map((moment) => promised(`the trunk is down at ${moment}`, here(), at(`bow/${moment}`), {
      type: "angle", a: { type: "world" }, axisA: UP, b: { type: "aimed", from: onPart("a"), axis: UP, toward: onPart("a", "neck") }, axisB: UP,
    }, { least: degrees - 10, most: degrees + 10 })),
  };
}

/** The tip of the index is at the temple, or at the brim of a hat, with the palm as the service has it. */
function salutes(): readonly IStagedCase[] {
  const flat: fingerBends.IFingers = { ...FINGERS.flat, Thumb: FINGERS.one.Thumb };
  const stroke = (side: AutoMovieHumanSide, arrives: number, lasts: number, fingers: fingerBends.IFingers, place: Parameters<typeof besideTemple>[1]): handCase.IStroke =>
    ({ arrives, lasts, hands: { [side]: { fingers } }, meets: [[`${side}IndexTip`, besideTemple(side, place), SLANTED]] });
  const us = { fingers: { x: -0.75, y: 0.65, z: 0.15 }, palm: { x: -0.2, y: -0.7, z: 0.6 } };
  return [
    handCase("gesture-salute-militaryUS", { strokes: [stroke("right", 0.32, 1.2, flat, us)], back: 0.25 }),
    handCase("gesture-salute-militaryBritish", { strokes: [stroke("right", 0.34, 1.2, flat, { fingers: { x: -0.75, y: 0.65, z: 0 }, palm: AHEAD })], back: 0.25 }),
    // Two fingers flick off the temple.
    handCase("gesture-salute-casualTwoFinger", {
      strokes: [
        stroke("left", 0.3, 0, FINGERS.paired, { fingers: { x: -0.6, y: 0.8, z: 0 }, palm: { x: 0, y: -0.2, z: 1 } }),
        stroke("left", 0.2, 0.15, FINGERS.paired, { out: 0.1, up: 0.05, ahead: 0.13, fingers: { x: 0.2, y: 0.8, z: 0.6 }, palm: { x: -0.3, y: -0.4, z: 1 } }),
      ],
      wears: { "head.abduction": 5, ...FACES.sly }, back: 0.35,
    }),
    handCase("gesture-salute-brim", { strokes: [stroke("right", 0.32, 1.2, flat, { ...us, up: 0.06, ahead: 0.05 })], back: 0.25 }),
  ];
}

/**
 * A place for a fingertip at the temple of a side, or a length beside it, which goes with the head.
 *
 * The directions are those of a hand of that side, as in `handAt`. The normal of a temple looks out
 * and its `+Z` up, so its `+X` goes ahead on the left and back on the right.
 */
function besideTemple(
  side: AutoMovieHumanSide,
  { out = 0, up = 0, ahead = 0, fingers, palm }: Pick<handAt.IPlace, "fingers" | "palm"> & Partial<Pick<handAt.IPlace, "out" | "up" | "ahead">>,
): IAutoMovieFrameOffset {
  const { normalize, scale } = AutoMovieGeometryVector3;
  const inside = ({ x, y, z }: handAt.IPlace["fingers"]) => ({ x: side === "left" ? z : -z, y: x, z: y });
  return {
    type: "offset", from: onPart("a", `${side}Temple`),
    by: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieGeometryRotationOperations.aimPlane(UP, AHEAD, normalize(inside(fingers)), scale(normalize(inside(palm)), -1), 0),
    },
    shift: { x: sized.times(ahead, side === "left" ? 1 : -1), y: out, z: up },
  };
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

/** The hand is up for as long as stated: over the head, by the ear, for a taxi or against somebody. */
function raised(): readonly IStagedCase[] {
  const over = promised("the hand is over the head", here(), at("gesture/shown"), { type: "distance", from: onPart("a", "head"), to: onPart("a", "rightPalm"), along: UP }, { least: 0.35 });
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
      side: "left", also: [promised("the face turns to that side", here(), at("gesture/shown"), { type: "angle", a: { type: "world" }, axisA: AHEAD, b: onPart("a", "head"), axisB: AHEAD, about: UP }, { least: 6 })],
    }),
  ];
}

/**
 * One foot goes behind the other onto its toes, the hips sink and rise, and the foot comes back.
 * The hands spread beside a skirt.
 */
function curtsy(depth: "light" | "formal", back: AutoMovieHumanSide): IStagedCase {
  const { behind, across, sinks, nods, step, lower, holds, rise } = depth === "light"
    ? { behind: 0.26, across: 0.13, sinks: 0.08, nods: 8, step: 0.4, lower: 0.5, holds: 0.3, rise: 0.6 }
    : { behind: 0.31, across: 0.16, sinks: 0.2, nods: 16, step: 0.5, lower: 0.9, holds: 0.8, rise: 1.1 };
  const front: AutoMovieHumanSide = back === "left" ? "right" : "left";
  const root = held(onPart("a"), STAGE_START);
  const low = (y: number): IAutoMovieMotionPlacing => ({ frame: onPart("a"), in: root, place: { y }, spread: { distance: 0.02, angle: 5 } });
  const stands = (part: string, from: string, to: string | null) => ({ a: onPart("ground", "top"), b: onPart("a", part), hold: keptFrom(STAGE_START), from, to, sets: null });
  // The outward normal of a sole looks down, so its +X goes to the right of the person.
  const stood = (part: string) => held(onPart("a", part), STAGE_START);
  const crosses = (): IAutoMovieStagingGroup => AutoMovieMotionPassage.course({
    id: "curtsy", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: null }],
    beats: [
      beat("loaded", 0.3), beat("placed", step), beat("stroke", lower, { root: low(-sinks), sets: "placed" }), beat("left", holds, { root: low(-sinks) }),
      beat("risen", rise, { root: low(0) }), beat("home", step), beat("settled", 0.3, { root: low(0) }),
    ],
    contacts: [
      stands(`${front}Heel`, "begin", null), stands(`${front}ToePads`, "begin", null), stands(`${back}Heel`, "begin", "loaded"), stands(`${back}ToePads`, "begin", "loaded"),
      // Behind it stands on its toes alone, and its heel may rise.
      {
        a: facing(shifted(stood(`${back}ToePads`), { x: back === "right" ? -across : across, z: -behind })), b: onPart("a", `${back}ToePads`),
        hold: { x: ZERO, y: ZERO, z: ZERO, turnX: { type: "open" }, turnY: bounded(15), turnZ: bounded(15) },
        from: "placed", to: "risen", sets: "loaded",
      },
      ...["Heel", "ToePads"].map((part) => ({ a: facing(stood(`${back}${part}`)), b: onPart("a", `${back}${part}`), from: "home", to: null, sets: "risen" })),
    ],
  });
  return handCase(`gesture-curtsy-${depth}`, {
    stands: () => [crosses()],
    strokes: [{ arrives: step + lower, lasts: holds, hands: onSides({ fingers: FINGERS.eased, at: { out: 0.34, up: -0.22, ahead: 0.09, fingers: { x: 0.6, y: -1, z: 0.3 }, palm: { x: -0.4, y: -0.2, z: -1 } } }) }],
    wears: { "head.flexion": nods }, back: rise + step + 0.3,
    also: [promised("the swinging foot leaves the ground", here(), { type: "between", from: at("curtsy/loaded"), to: at("curtsy/placed"), share: 0.5 },
      { type: "distance", from: onPart("ground", "top"), to: onPart("a", `${back}Heel`), along: UP }, { least: 0.005 })],
  });
}

const UP = { x: 0, y: 1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };

/** A saluting hand has its slant within ten degrees. */
const TEN = bounded(10);
const SLANTED = { turnX: TEN, turnY: TEN, turnZ: TEN };
