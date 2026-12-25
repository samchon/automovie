import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import type { AutoMovieBodySide, IAutoMovieFrameOffset, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionTouch } from "../../../templates/interaction/touch/AutoMovieMotionTouch";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { fingerBends } from "./fingerBends";
import { handAt } from "./handAt";
import { limbs } from "./limbs";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { standingCase } from "./standingCase";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";
import { touchCase } from "./touchCase";
import { shoulders } from "../../../internal/expression/shoulders";
import { bounded } from "../../../internal/statement/bounded";
import { signCase } from "./signCase";

/**
 * A hand on the own head, neck, trunk or wrist: quiet, a hidden face, an ache, a thought, a blessing.
 *
 * All places beside the sites of the skin, all degrees and all seconds are chosen.
 */
export function selfTouchCases(): readonly IStagedCase[] {
  return [
    ...hushes(), ...listens(), ...taps(), kiss("chefs-kiss", "right", { ...limbs.reach(0.603, 0.172, 0.517) }), kiss("chefs-kiss-high", "left", { ...limbs.reach(0.517, 0.517, 0.345) }),
    ...strokes(), ...tips(), ...faces(), ...aches(), ...blessings(),
  ];
}

/** A fingertip lies on the brow, pushes glasses up the nose or scratches the head. */
function tips(): readonly IStagedCase[] {
  return [
    touchCase("gesture-touch-face", { touches: [{ arrives: 0.35, lasts: 0.35, ends: [["rightIndexTip", "forehead", 55]], fingers: { right: FINGERS.one } }], back: 0.35 }),
    signCase("gesture-push-glasses", "pushGlasses"), signCase("gesture-scratch-head", "scratchHead"),
  ];
}

/** An upright finger lies on the lips. */
function hushes(): readonly IStagedCase[] {
  return [
    signCase("gesture-shush-gentle", "hush"), signCase("gesture-shush-urgent", "hush", { side: "left", face: FACES.hushUrgent }),
    // The head looks to the left and then to the right to see who hears.
    signCase("gesture-shush-conspiratorial", "hush", {
      face: FACES.hushConspiratorial, also: [playRows("glances", 0.7, [[0, { "head.twist": 0 }], [0.3, { "head.twist": 18 }], [0.6, { "head.twist": -18 }], [0.3, { "head.twist": 0 }]])],
    }),
  ];
}

/** A hand is cupped behind an ear, and the head turns that ear to the front. */
function listens(): readonly IStagedCase[] {
  return [
    signCase("gesture-ear-cup", "cupEar"),
    // The eyes stay on who speaks.
    signCase("gesture-ear-cup-source", "cupEar", {
      side: "left", also: [AutoMovieMotionAttention.eyes({ body: "a", id: "eyes", location: here(), from: at(STAGE_START.id, 0.3), toward: worldAt({ x: 0, y: 1.6, z: 2 }), arrives: 0.5, lasts: 1.5 })],
    }),
  ];
}

/** A finger taps on the watch of the other arm, which is held up with its back to the eyes. */
function taps(): readonly IStagedCase[] {
  return [signCase("gesture-watch-tap", "tapWatch"), signCase("gesture-watch-tap-dial", "tapWatch", { side: "left" })];
}

/** Gathered fingertips are kissed and thrown open. */
function kiss(name: string, side: AutoMovieBodySide, to: Pick<handAt.IPlace, "out" | "up" | "ahead">): IStagedCase {
  const palm = onPart("a", `${side}Palm`);
  const [arrives, dwell, moves, stays, back] = [0.4, 0.25, 0.25, 0.6, 0.5];
  const [kissing, delighted] = [FACES.kiss, { "head.flexion": -6, ...FACES.grin }];
  const [none, first, second] = [{ ...still(kissing), ...still(delighted) }, { ...still(delighted), ...kissing }, { ...still(kissing), ...delighted }];
  const other: AutoMovieBodySide = otherOf(side);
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
      promised(`the ${other} hand stays`, here(), at("kiss/contact"), { type: "distance", from: held(onPart("a", `${other}Palm`), STAGE_START), to: onPart("a", `${other}Palm`) }, { most: limbs.arm(0.086) }),
    ];
  });
}

/** Fingers wander to and fro over the chin, on the temples or over the back of the neck. */
function strokes(): readonly IStagedCase[] {
  return [
    signCase("gesture-chin-stroke", "strokeChin", { side: "left" }), signCase("gesture-temple-rub", "rubTemples"),
    signCase("gesture-neck-rub-awkward", "rubNeck"), signCase("gesture-neck-rub-stress", "rubNeck", { side: "left", times: { count: 3, cycle: 0.9 }, face: FACES.aching }),
  ];
}

/** The face is struck, pinched or buried. */
function faces(): readonly IStagedCase[] {
  const struck: playRows.IShown = { "head.flexion": 12, ...FACES.exasperated };
  const sinks = promised("the head sinks", here(), at("gesture/shown"), { type: "distance", from: held(onPart("a", "crown"), STAGE_START), to: onPart("a", "crown"), along: AXES.up }, { most: limbs.leg(-0.022) });
  return [
    signCase("gesture-facepalm", "handOverFace"),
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
        arrives: 0.5, lasts: 1.2, ends: [[`${side}ThumbPad`, flank(side), 45], [`${side}IndexPad`, flank(otherOf(side)), 45]],
        fingers: { [side]: { Middle: [55, 70, 40], Ring: [65, 80, 45], Little: [70, 80, 45] } },
      }],
      wears: { "head.flexion": 8, ...FACES.aching },
    })),
    signCase("gesture-head-in-hands-temples", "headInHands", { also: [sinks] }), signCase("gesture-head-in-hands-cheeks", "hideFace", { also: [sinks] }),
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
function flank(side: AutoMovieBodySide): IAutoMovieFrameOffset {
  const right: number = side === "right" ? 1 : -1;
  return beside("noseBridge", { x: right * 0.009, y: -0.004, z: 0 }, { x: 0, y: 0, z: -right * Math.SQRT1_2, w: Math.SQRT1_2 });
}

/** A hand in the air says the same within ten degrees. */
const TEN = bounded(10);
const NEARLY = { turnX: TEN, turnY: TEN, turnZ: TEN };

/** All tips at the tip of the thumb. */
const GATHERED: fingerBends.IFingers = { Thumb: [20, 25, 25], Index: [40, 50, 30], Middle: [42, 50, 30], Ring: [44, 52, 30], Little: [48, 55, 30] };
