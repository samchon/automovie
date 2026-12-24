import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import type { handAt } from "./handAt";
import { handCase } from "./handCase";
import { joinedPalms } from "./joinedPalms";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { standingCase } from "./standingCase";
import { swung } from "./swung";

/**
 * Plain signals of the hands and of the trunk, each once: a wave, a raised hand, a cheer, a stop,
 * a thumb down, a point, palms up, a beckoning, a pumped fist, claps, rubbed and joined palms, a
 * bow and a chest that opens.
 *
 * All places, degrees and seconds are chosen.
 */
export function signalCases(): readonly IStagedCase[] {
  const place = (out: number, up: number, ahead: number, palm: handAt.IPlace["palm"], fingers: handAt.IPlace["fingers"] = UP, from: handAt.IPlace["from"] = "chest"): handAt.IPlace => ({ from, out, up, ahead, fingers, palm });
  const right = (at_: handAt.IPlace, fingers: handCase.IHand["fingers"] = FINGERS.eased): Pick<handCase.IStroke, "hands"> => ({ hands: { right: { fingers, at: at_ } } });
  const once = (kind: string, stroke: Omit<handCase.IStroke, "arrives" | "lasts">): IStagedCase => handCase(`gesture-${kind}`, { strokes: [{ ...stroke, arrives: 0.35, lasts: 0.35 }], back: 0.35 });
  const often = (kind: string, near: Pick<handCase.IStroke, "hands" | "meets">, far: Pick<handCase.IStroke, "hands" | "meets">, count: number, cycle: number): IStagedCase =>
    handCase(`gesture-${kind}`, { strokes: swung(near, far, { arrives: 0.35, count, cycle, rests: 0.35 }), back: 0.35 });
  const cheers = (up: number): Pick<handCase.IStroke, "hands"> => ({ hands: onSides({ fingers: FINGERS.eased, at: place(0.25, up, 0.12, AHEAD, UP, "head") }) });
  const before = { out: 0, up: -0.08, ahead: 0.22, fingers: AHEAD, palm: INWARD };
  return [
    often("wave", right(place(0.25, 0.15, 0.12, AHEAD, UP, "head")), right(place(0.34, 0.15, 0.12, AHEAD, UP, "head")), 3, 0.32),
    once("raiseHand", right(place(0.18, 0.38, 0.12, AHEAD, UP, "head"))),
    often("cheer", cheers(0.32), cheers(0.22), 1, 0.35),
    once("stopPalm", right(place(0.16, 0.08, 0.3, AHEAD))),
    once("thumbsDown", right(place(0.16, 0, 0.23, { x: 1, y: 0, z: 0 }, AHEAD), FINGERS.thumbUp)),
    handCase("gesture-point", {
      strokes: [{ arrives: 0.35, lasts: 0.35, hands: { right: { fingers: FINGERS.one } } }], back: 0.35,
      aims: [{ frame: onPart("a", "rightIndexTip"), axis: UP, toward: worldAt({ x: 1.5, y: 2.2, z: 3 }), within: 3, arrives: 0.35 }],
      also: [promised("the hand is raised", here(), at("gesture/stroke0"), { type: "distance", from: onPart("a"), to: onPart("a", "rightPalm"), along: UP }, { least: 0.2 })],
    }),
    once("palmsUp", { hands: onSides({ fingers: FINGERS.eased, at: place(0.2, -0.22, 0.23, UP, AHEAD) }) }),
    often("beckon", right(place(0.16, 0.02, 0.26, BACK)), right(place(0.16, 0.06, 0.19, BACK)), 2, 0.32),
    often("fistPump", right(place(0.22, 1.27, 0.23, BACK, UP, "world"), FINGERS.fist), right(place(0.22, 1.15, 0.23, BACK, UP, "world"), FINGERS.fist), 2, 0.4),
    // Both palms go the same way to their middle, where they meet.
    often("clap", { hands: onSides({ fingers: FINGERS.flat, at: { ...before, out: 0.04 } }) }, joinedPalms(FINGERS.flat, before), 4, 0.3),
    // One goes ahead while the other one goes back.
    often("rubHands", ...[0.015, -0.015].map((ahead): Pick<handCase.IStroke, "hands"> => ({
      hands: { left: { fingers: FINGERS.flat, at: { ...before, ahead: 0.22 + ahead } }, right: { fingers: FINGERS.flat, at: { ...before, ahead: 0.22 - ahead } } },
    })) as [Pick<handCase.IStroke, "hands">, Pick<handCase.IStroke, "hands">], 2, 0.3),
    handCase("gesture-palmsTogether", { strokes: [{ arrives: 0.4, lasts: 0.6, ...joinedPalms(FINGERS.flat, { ...before, up: 0.03, ahead: 0.28, fingers: UP }) }], back: 0.4 }),
    bow(),
    standingCase("gesture-squareShoulders", 1.3, () => [playRows("opens", 0.3, [[0, { "chest.flexion": 0 }], [0.3, { "chest.flexion": -8 }], [0.35, { "chest.flexion": -8 }]])]),
  ];
}

/** The pelvis inclines over the planted feet and carries the trunk with it, stays and rises again. */
function bow(): IStagedCase {
  const inclines = (id: string, from: number, degrees: number, arrives: number, lasts: number) => AutoMovieMotionReach.look({
    id, location: here(), from: at(STAGE_START.id, from), frame: onPart("a"), axis: UP, within: 3, arrives, lasts,
    toward: worldAt({ x: 0, y: 1000 * Math.cos((degrees * Math.PI) / 180), z: 1000 * Math.sin((degrees * Math.PI) / 180) }),
  });
  return standingCase("gesture-bow", 1.8, () => [
    inclines("bows", 0.3, 30, 0.4, 0.35), inclines("rises", 1.05, 0, 0.45, 0),
    promised("the head is ahead of the hips", here(), at("bows/arrival"), { type: "angle", a: { type: "world" }, axisA: UP, b: { type: "aimed", from: onPart("a"), axis: UP, toward: onPart("a", "head") }, axisB: UP }, { least: 24 }),
  ]);
}

const UP = { x: 0, y: 1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };
const BACK = { x: 0, y: 0, z: -1 };
const INWARD = { x: -1, y: 0, z: 0 };
