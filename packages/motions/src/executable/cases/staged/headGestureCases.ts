import type { IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { pair } from "../../../internal/expression/pair";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import { SIDES } from "../../../internal/whole-body/SIDES";
import type { IStagedCase } from "./IStagedCase";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { signCase } from "./signCase";

/**
 * A nod bends the head forward and a shake turns it to either side, as often as stated, each
 * time by a share of the time before. The eyes stay on whom they are on. A lifted chin stays up
 * with the brows and comes down again, and a tilted head lies over to a side.
 */
export function headGestureCases(): readonly IStagedCase[] {
  const lips = pair({ mouthPress: 0.6 });
  return [
    signCase("head-gesture-nod", "nod", { also: [watches(), bows()] }),
    // The lips press through both nods and ease after them.
    signCase("head-gesture-nod-thoughtful", "nodThoughtful", { also: [playRows("lips", 0.3, [[0, pair({ mouthPress: 0 })], [0.225, lips], [0.675, lips], [0.3, pair({ mouthPress: 0 })]]), bows()] }),
    // The trunk goes with it.
    signCase("head-gesture-nod-emphatic", "nodEmphatic", { also: [bows()] }),
    ...SIDES.map((side): IStagedCase => signCase(`head-gesture-shake-${side}`, "shake", {
      side,
      // It turns about the neck and does not lie over to a shoulder.
      also: [watches(), promised("it stays upright", here(), at("gesture/shown"), { type: "angle", a: { type: "world" }, axisA: UP, b: onPart("a", "head"), axisB: UP }, { most: 1 })],
    })),
    signCase("head-gesture-chin-lift", "liftChin", { also: [promised("the face looks up", here(), at("gesture/leaves"), FACE_DOWN, { most: -10 })] }),
    signCase("head-gesture-tilt", "tilt"),
  ];
}

/** Both eyes stay on a partner's face until the head is level again. */
function watches(): IAutoMovieStagingGroup {
  return AutoMovieMotionAttention.eyes({ body: "a", id: "eyes", location: here(), from: STAGE_START, toward: worldAt({ x: 0, y: 1.6, z: 2 }), arrives: 0.2, lasts: at("gesture/end") });
}

/** The face looks down by at least 7 degrees at the first nod. */
function bows(): IAutoMovieStagingStatement {
  return promised("the nod is seen", here(), at("gesture/shown"), FACE_DOWN, { least: 7 });
}

const UP = { x: 0, y: 1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };

/** Degrees by which the face looks below the horizon. */
const FACE_DOWN = { type: "angle", a: { type: "world" }, axisA: AHEAD, b: onPart("a", "head"), axisB: AHEAD, about: { x: 1, y: 0, z: 0 } } as const;
