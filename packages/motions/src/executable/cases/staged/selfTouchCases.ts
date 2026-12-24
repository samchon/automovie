import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import type { AutoMovieHumanSide, IAutoMovieFrameOffset, IAutoMovieQuaternion, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionTouch } from "../../../templates/interaction/touch/AutoMovieMotionTouch";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { fingerBends } from "./fingerBends";
import { handAt } from "./handAt";
import { handCase } from "./handCase";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { standingCase } from "./standingCase";
import { still } from "../../../internal/expression/still";
import { swung } from "./swung";
import { tilted } from "../../../internal/whole-body/tilted";
import { touchCase } from "./touchCase";
import { shoulders } from "../../../internal/expression/shoulders";

/**
 * A hand on the own head, neck, trunk or wrist: quiet, a hidden face, an ache, a thought, a blessing.
 *
 * All places beside the sites of the skin, all degrees and all seconds are chosen.
 */
export function selfTouchCases(): readonly IStagedCase[] {
  return [
    ...hushes(), ...listens(), ...taps(), kiss("chefs-kiss", "right", { out: 0.35, up: 0.1, ahead: 0.3 }), kiss("chefs-kiss-high", "left", { out: 0.3, up: 0.3, ahead: 0.2 }),
    ...strokes(), ...tips(), ...faces(), ...aches(), ...blessings(),
  ];
}

/** A fingertip lies on the brow, pushes glasses up the nose or scratches the head. */
function tips(): readonly IStagedCase[] {
  const on = (site: string, up: number): Pick<handCase.IStroke, "hands" | "meets"> =>
    ({ hands: { right: { fingers: FINGERS.one } }, meets: [["rightIndexTip", facing(beside(site, { x: 0, y: 0, z: up })), tilted(55)]] });
  const strokes = (name: string, site: string, slide: number, count: number): IStagedCase =>
    handCase(`gesture-${name}`, { back: 0.35, strokes: swung(on(site, 0), on(site, -slide), { arrives: 0.35, count, cycle: 0.45, rests: 0.35 }) });
  return [
    touchCase("gesture-touch-face", { touches: [{ arrives: 0.35, lasts: 0.35, ends: [["rightIndexTip", "forehead", 55]], fingers: { right: FINGERS.one } }], back: 0.35 }),
    strokes("push-glasses", "noseBridge", 0.012, 1), strokes("scratch-head", "rightTemple", 0.03, 2),
  ];
}

/** An upright finger lies on the lips. */
function hushes(): readonly IStagedCase[] {
  const hush = (manner: string, side: AutoMovieHumanSide, wears: playRows.IShown, also: readonly IAutoMovieStagingGroup[] = []): IStagedCase =>
    touchCase(`gesture-shush-${manner}`, {
      touches: [{ arrives: 0.4, lasts: 1.2, ends: [[`${side}IndexPad`, "mouth"]], fingers: { [side]: FINGERS.one } }], wears,
      also: [
        AutoMovieMotionReach.look({
          id: "upright", location: here(), from: at(STAGE_START.id, 0.3), frame: onPart("a", `${side}IndexTip`), axis: UP, toward: worldAt({ x: 0, y: 1000, z: 0 }), within: 25, arrives: 0.4, lasts: 1.2,
        }),
        ...also,
      ],
    });
  return [
    hush("gentle", "right", { "spine.flexion": 5, ...FACES.hush }),
    hush("urgent", "left", { "spine.flexion": 8, ...FACES.hushUrgent }),
    // The head looks to the left and then to the right to see who hears.
    hush("conspiratorial", "right", { "spine.flexion": 5, ...FACES.hushConspiratorial }, [
      playRows("glances", 0.7, [[0, { "head.twist": 0 }], [0.3, { "head.twist": 18 }], [0.6, { "head.twist": -18 }], [0.3, { "head.twist": 0 }]]),
    ]),
  ];
}

/** A hand is cupped behind an ear, and the head turns that ear to the front. */
function listens(): readonly IStagedCase[] {
  const cup = (name: string, side: AutoMovieHumanSide, nod: number, also: readonly IAutoMovieStagingGroup[] = []): IStagedCase =>
    handCase(`gesture-ear-cup${name}`, {
      strokes: [{
        arrives: 0.5, lasts: 1.5, hands: { [side]: { fingers: CUPPED, at: { from: "head", out: 0.11, up: 0, ahead: -0.03, fingers: { x: 0.1, y: 1, z: 0.1 }, palm: { x: -0.35, y: 0, z: 1 } } } },
      }],
      wears: { "spine.flexion": 8, "head.twist": side === "right" ? 28 : -28, "head.flexion": nod, ...FACES.listening }, also,
    });
  return [
    cup("", "right", 0),
    // The eyes stay on who speaks.
    cup("-source", "left", 8, [AutoMovieMotionAttention.eyes({ body: "a", id: "eyes", location: here(), from: at(STAGE_START.id, 0.3), toward: worldAt({ x: 0, y: 1.6, z: 2 }), arrives: 0.5, lasts: 1.5 })]),
  ];
}

/** A finger taps on the watch of the other arm, which is held up with its back to the eyes. */
function taps(): readonly IStagedCase[] {
  const tap = (name: string, wrist: AutoMovieHumanSide, place: Pick<handAt.IPlace, "out" | "up" | "ahead">, dial: (off: number) => IAutoMovieFrameOffset): IStagedCase => {
    const [finger, tip] = wrist === "left" ? ["right", "rightIndexTip"] as const : ["left", "leftIndexTip"] as const;
    const hands: handCase.IStroke["hands"] = {
      [wrist]: { fingers: FINGERS.eased, at: { ...place, fingers: { x: -1, y: 0.1, z: 0.1 }, palm: { x: 0, y: -1, z: 0.25 } } }, [finger]: { fingers: FINGERS.one },
    };
    const near = (off: number): Pick<handCase.IStroke, "hands" | "meets"> => ({ hands, meets: [[tip, facing(dial(off))]] });
    return handCase(`gesture-watch-tap${name}`, {
      strokes: swung(near(0.03), near(0), { arrives: 0.5, count: 2, cycle: 0.22, rests: 0.4 }), wears: FACES.impatient,
      // The finger points into the dial.
      aims: [{ frame: onPart("a", tip), axis: UP, toward: dial(-1), within: 50, arrives: 0.5 }],
    });
  };
  // In the axes of the back of a hand its fingers point to +X on the left and to -X on the right.
  return [
    tap("", "left", { out: -0.05, up: 0.14, ahead: 0.27 }, (off) => beside("leftHandBack", { x: -0.07, y: off, z: 0 })),
    tap("-dial", "right", { out: -0.06, up: 0.2, ahead: 0.27 }, (off) => beside("rightHandBack", { x: 0, y: off, z: 0 })),
  ];
}

/** Gathered fingertips are kissed and thrown open. */
function kiss(name: string, side: AutoMovieHumanSide, to: Pick<handAt.IPlace, "out" | "up" | "ahead">): IStagedCase {
  const palm = onPart("a", `${side}Palm`);
  const [arrives, dwell, moves, stays, back] = [0.4, 0.25, 0.25, 0.6, 0.5];
  const [kissing, delighted] = [FACES.kiss, { "head.flexion": -6, ...FACES.grin }];
  const [none, first, second] = [{ ...still(kissing), ...still(delighted) }, { ...still(delighted), ...kissing }, { ...still(kissing), ...delighted }];
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  return standingCase(`gesture-${name}`, 0.3 + arrives + dwell + moves + stays + back + 0.3, () => {
    const [open, ...opened] = fingerBends(side, FINGERS.five);
    const [shut, ...gathered] = fingerBends(side, GATHERED);
    return [
      AutoMovieMotionPosture.show({ id: "gathers", location: here(), from: at(STAGE_START.id, 0.3), bends: [shut!, ...gathered], arrives, lasts: dwell }),
      AutoMovieMotionTouch.blownKiss({
        id: "kiss", location: here(), from: at(STAGE_START.id, 0.3), arrives, dwell, stays, stance: UNSTATED,
        touch: { a: onPart("a", "mouth"), b: onPart("a", `${side}IndexTip`), hold: tilted(60) },
        sends: { end: palm, target: handAt(side, { from: "head", ...to, fingers: { x: 0.35, y: 1, z: 0.2 }, palm: { x: 0, y: 0.3, z: 1 } }), hold: NEARLY, arrives: moves, stance: UNSTATED },
        opens: { bends: [open!, ...opened], arrives: moves },
        returns: { end: palm, target: held(palm, STAGE_START), arrives: back, stance: UNSTATED },
      }),
      playRows("wears", 0.3, [[0, none], [arrives, first], [dwell, first], [moves, second], [stays, second], [back, none]]),
      promised(`the ${other} hand stays`, here(), at("kiss/contact"), { type: "distance", from: held(onPart("a", `${other}Palm`), STAGE_START), to: onPart("a", `${other}Palm`) }, { most: 0.05 }),
    ];
  });
}

/** Fingers wander to and fro over the chin, round the temples or over the back of the neck. */
function strokes(): readonly IStagedCase[] {
  const on = (end: string, site: string, fingers: fingerBends.IFingers): Pick<handCase.IStroke, "hands" | "meets"> =>
    ({ hands: { [end.startsWith("left") ? "left" : "right"]: { fingers } }, meets: [[end, facing(onPart("a", site)), tilted(45)]] });
  const [count, cycle, radius, corners] = [3, 0.83, 0.012, 4];
  // The normals of both temples look out and their +Z up, so +X goes ahead on the left and back on the right.
  const round = (index: number): Pick<handCase.IStroke, "hands" | "meets"> => {
    const angle: number = (2 * Math.PI * index) / corners;
    return {
      hands: { left: { fingers: TWO_PADS }, right: { fingers: TWO_PADS } },
      meets: SIDES.map((side) => [
        `${side}MiddlePad`, facing(beside(`${side}Temple`, { x: (side === "left" ? 1 : -1) * radius * Math.cos(angle), y: 0, z: radius * Math.sin(angle) })), tilted(45),
      ] as const),
    };
  };
  const rubbed = (manner: string, side: AutoMovieHumanSide, times: Pick<swung.ITimes, "count" | "cycle">, squeeze: readonly [number, number, number], wears: playRows.IShown): IStagedCase => {
    const squeezed: fingerBends.IFingers = Object.fromEntries((["Index", "Middle", "Ring", "Little"] as const).map((digit) => {
      const [base, middle, end]: fingerBends.IDigit = FINGERS.eased[digit];
      return [digit, [base + squeeze[0], middle + squeeze[1], end + squeeze[2]] as const];
    }));
    return handCase(`gesture-neck-rub-${manner}`, {
      wears, strokes: swung(on(`${side}Palm`, "nape", FINGERS.eased), on(`${side}Palm`, `${side}Neck`, squeezed), { arrives: 0.6, ...times }),
    });
  };
  return [
    // The thumb lies beside the bent index, and the eyes look up.
    handCase("gesture-chin-stroke", {
      strokes: swung(on("leftIndexPad", "leftJaw", CRADLING), on("leftIndexPad", "chin", CRADLING), { arrives: 0.5, count: 3, cycle: 0.9 }),
      wears: { "head.flexion": -3, "head.abduction": 4, "leftEye.flexion": -11, "rightEye.flexion": -11, ...FACES.thoughtful },
    }),
    handCase("gesture-temple-rub", {
      strokes: [{ ...round(0), arrives: 0.5 }, ...Array.from({ length: corners * count }, (_, index): handCase.IStroke => ({ ...round(index + 1), arrives: cycle / corners }))],
      wears: { "head.flexion": 8, ...FACES.aching },
    }),
    rubbed("awkward", "right", { count: 2, cycle: 0.7 }, [12, 10, 5], { "head.flexion": 8, "head.abduction": 6, ...shoulders({ up: 8 }), ...FACES.sheepish }),
    rubbed("stress", "left", { count: 3, cycle: 0.9 }, [18, 15, 8], { "head.flexion": 12, "head.abduction": 8, ...FACES.aching }),
  ];
}

/** The face is struck, pinched or buried. */
function faces(): readonly IStagedCase[] {
  const struck: playRows.IShown = { "head.flexion": 12, ...FACES.exasperated };
  const buried = (cover: "Temple" | "Cheek"): IStagedCase => touchCase(`gesture-head-in-hands-${cover.toLowerCase()}s`, {
    touches: [{ arrives: 0.8, lasts: 1.2, ends: [["leftPalm", `left${cover}`], ["rightPalm", `right${cover}`]], fingers: { left: FINGERS.eased, right: FINGERS.eased } }],
    wears: { "spine.flexion": 6, "chest.flexion": 12, "head.flexion": 18, ...FACES.aching },
    also: [promised("the head sinks", here(), at("touch0/contact"), { type: "distance", from: held(onPart("a", "crown"), STAGE_START), to: onPart("a", "crown"), along: UP }, { most: -0.02 })],
  });
  return [
    touchCase("gesture-facepalm", { touches: [{ arrives: 0.3, lasts: 1.2, ends: [["rightPalm", "forehead"]], fingers: { right: FINGERS.eased } }], wears: struck, back: 0.6 }),
    // The palm is dragged from the forehead over the nose to the mouth.
    touchCase("gesture-facepalm-slide", {
      touches: [
        { arrives: 0.3, lasts: 0.7, ends: [["leftPalm", "forehead"]], fingers: { left: FINGERS.eased } },
        { arrives: 0.2, lasts: 0.05, ends: [["leftPalm", "noseBridge"]] }, { arrives: 0.2, lasts: 0.05, ends: [["leftPalm", "mouth"]] },
      ],
      wears: struck, back: 0.6,
    }),
    // The thumb lies on the flank of the own side and the index on the other one.
    ...SIDES.map((side) => touchCase(`gesture-pinch-bridge-${side}`, {
      touches: [{
        arrives: 0.5, lasts: 1.2, ends: [[`${side}ThumbPad`, flank(side), 45], [`${side}IndexPad`, flank(side === "left" ? "right" : "left"), 45]],
        fingers: { [side]: { Middle: [55, 70, 40], Ring: [65, 80, 45], Little: [70, 80, 45] } },
      }],
      wears: { "head.flexion": 8, ...FACES.aching },
    })),
    buried("Temple"), buried("Cheek"),
  ];
}

/** A hand on the sore place while the trunk guards it, and one on the cheek of who cries. */
function aches(): readonly IStagedCase[] {
  const [first, second] = [-5, -4];
  const heaved = (chest: number): playRows.IShown => ({ "chest.flexion": chest, ...shoulders({ up: -1.5 * chest }) });
  return [
    ...([["head", "rightPalm", "rightTemple"], ["chest", "rightPalm", "sternum"], ["back", "rightHandBack", "lowerBack"], ["neck", "rightPalm", "rightNeck"]] as const).map(([site, end, on]) =>
      touchCase(`expression-pain-clutch-${site}`, {
        touches: [{ arrives: 0.35, lasts: 0.6, ends: [[end, on, 45]], fingers: { right: FINGERS.eased } }], wears: { "spine.flexion": 10 }, back: 0.4,
      })),
    // Two sobs lift the chest.
    touchCase("expression-cry", {
      touches: [{ arrives: 0.3, lasts: 1, ends: [["rightPalm", "rightCheek"]], fingers: { right: FINGERS.eased } }], back: 0.35,
      also: [playRows("sobs", 0.6, [
        [0, heaved(0)], [0.2, heaved(first)], [0.3, heaved(0)], [0.2, heaved(second)], [0.3, heaved(0)],
      ])],
    }),
  ];
}

/** The sign of the cross, whose shoulders come in the order of the rite. */
function blessings(): readonly IStagedCase[] {
  return ([["latin", ["left", "right"]], ["byzantine", ["right", "left"]]] as const).map(([rite, shoulders]) => {
    const touched = (on: string): touchCase.ITouch => ({ arrives: 0.27, lasts: 0.08, ends: [["rightMiddlePad", on, 50]] });
    return touchCase(`ritual-sign-of-cross-${rite}`, {
      touches: [{ ...touched("forehead"), arrives: 0.45, fingers: { right: FINGERS.flat } }, touched("sternum"), ...shoulders.map((side) => touched(`${side}ShoulderTop`))], back: 0.45,
    });
  });
}

/** A place beside a site of the person, in its axes. */
function beside(site: string, position: IAutoMovieVector3, rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 }): IAutoMovieFrameOffset {
  return { type: "offset", from: onPart("a", site), by: { position, rotation } };
}

/** The skin beside the bridge of the nose, which looks to that side. The bridge looks ahead, so its +X goes to the right. */
function flank(side: AutoMovieHumanSide): IAutoMovieFrameOffset {
  const right: number = side === "right" ? 1 : -1;
  return beside("noseBridge", { x: right * 0.009, y: -0.004, z: 0 }, { x: 0, y: 0, z: -right * Math.SQRT1_2, w: Math.SQRT1_2 });
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const UP = { x: 0, y: 1, z: 0 };

/** A hand in the air says the same within ten degrees. */
const TEN = { type: "bounded", least: -10, most: 10 } as const;
const NEARLY = { turnX: TEN, turnY: TEN, turnZ: TEN };

/** Curved, the fingers together. */
const CUPPED: fingerBends.IFingers = { Thumb: [10, 10, 10], Index: [20, 20, 10], Middle: [22, 22, 10], Ring: [24, 24, 10], Little: [26, 26, 10] };

/** All tips at the tip of the thumb. */
const GATHERED: fingerBends.IFingers = { Thumb: [20, 25, 25], Index: [40, 50, 30], Middle: [42, 50, 30], Ring: [44, 52, 30], Little: [48, 55, 30] };

/** The index bent under the chin with the thumb beside it. */
const CRADLING: fingerBends.IFingers = { Thumb: [15, 15, 10], Index: [35, 55, 25], Middle: [65, 75, 40], Ring: [70, 80, 45], Little: [70, 80, 45] };

/** The index and the middle finger side by side, the others folded. */
const TWO_PADS: fingerBends.IFingers = { Thumb: [10, 20, 20], Index: [20, 20, 10], Middle: [20, 20, 10], Ring: [65, 75, 45], Little: [70, 80, 45] };
