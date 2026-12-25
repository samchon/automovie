import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import type { handAt } from "./handAt";
import { handCase } from "./handCase";
import { joinedPalms } from "./joinedPalms";
import { limbs } from "./limbs";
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
  /** So many arms from a link of the body, or so many legs from where it stands. */
  const place = (out: number, up: number, ahead: number, palm: handAt.IPlace["palm"], fingers: handAt.IPlace["fingers"] = AXES.up, from: handAt.IPlace["from"] = "chest"): handAt.IPlace =>
    ({ from, ...(from === "world" ? { out: limbs.leg(out), up: limbs.leg(up), ahead: limbs.leg(ahead) } : limbs.reach(out, up, ahead)), fingers, palm });
  const right = (at_: handAt.IPlace, fingers: handCase.IHand["fingers"] = FINGERS.eased): Pick<handCase.IStroke, "hands"> => ({ hands: { right: { fingers, at: at_ } } });
  const once = (kind: string, stroke: Omit<handCase.IStroke, "arrives" | "lasts">): IStagedCase => handCase(`gesture-${kind}`, { strokes: [{ ...stroke, arrives: 0.35, lasts: 0.35 }], back: 0.35 });
  const often = (kind: string, near: Pick<handCase.IStroke, "hands" | "meets">, far: Pick<handCase.IStroke, "hands" | "meets">, count: number, cycle: number): IStagedCase =>
    handCase(`gesture-${kind}`, { strokes: swung(near, far, { arrives: 0.35, count, cycle, rests: 0.35 }), back: 0.35 });
  const cheers = (up: number): Pick<handCase.IStroke, "hands"> => ({ hands: onSides({ fingers: FINGERS.eased, at: place(0.431, up, 0.207, AXES.ahead, AXES.up, "head") }) });
  const before = { ...limbs.reach(0, -0.138, 0.379), fingers: AXES.ahead, palm: INWARD };
  return [
    often("wave", right(place(0.431, 0.259, 0.207, AXES.ahead, AXES.up, "head")), right(place(0.586, 0.259, 0.207, AXES.ahead, AXES.up, "head")), 3, 0.32),
    once("raiseHand", right(place(0.31, 0.655, 0.207, AXES.ahead, AXES.up, "head"))),
    often("cheer", cheers(0.552), cheers(0.379), 1, 0.35),
    once("stopPalm", right(place(0.276, 0.138, 0.517, AXES.ahead))),
    once("thumbsDown", right(place(0.276, 0, 0.397, { x: 1, y: 0, z: 0 }, AXES.ahead), FINGERS.thumbUp)),
    handCase("gesture-point", {
      strokes: [{ arrives: 0.35, lasts: 0.35, hands: { right: { fingers: FINGERS.one } } }], back: 0.35,
      aims: [{ frame: onPart("a", "rightIndexTip"), axis: AXES.up, toward: worldAt({ x: 1.5, y: 2.2, z: 3 }), within: 3, arrives: 0.35 }],
      also: [promised("the hand is raised", here(), at("gesture/stroke0"), { type: "distance", from: onPart("a"), to: onPart("a", "rightPalm"), along: AXES.up }, { least: limbs.arm(0.345) })],
    }),
    once("palmsUp", { hands: onSides({ fingers: FINGERS.eased, at: place(0.345, -0.379, 0.397, AXES.up, AXES.ahead) }) }),
    often("beckon", right(place(0.276, 0.034, 0.448, AXES.back)), right(place(0.276, 0.103, 0.328, AXES.back)), 2, 0.32),
    often("fistPump", right(place(0.237, 1.366, 0.247, AXES.back, AXES.up, "world"), FINGERS.fist), right(place(0.237, 1.237, 0.247, AXES.back, AXES.up, "world"), FINGERS.fist), 2, 0.4),
    // Both palms go the same way to their middle, where they meet.
    often("clap", { hands: onSides({ fingers: FINGERS.flat, at: { ...before, out: limbs.arm(0.069) } }) }, joinedPalms(FINGERS.flat, before), 4, 0.3),
    // One goes ahead while the other one goes back.
    often("rubHands", ...[0.026, -0.026].map((ahead): Pick<handCase.IStroke, "hands"> => ({
      hands: { left: { fingers: FINGERS.flat, at: { ...before, ahead: limbs.arm(0.379 + ahead) } }, right: { fingers: FINGERS.flat, at: { ...before, ahead: limbs.arm(0.379 - ahead) } } },
    })) as [Pick<handCase.IStroke, "hands">, Pick<handCase.IStroke, "hands">], 2, 0.3),
    handCase("gesture-palmsTogether", { strokes: [{ arrives: 0.4, lasts: 0.6, ...joinedPalms(FINGERS.flat, { ...before, up: limbs.arm(0.052), ahead: limbs.arm(0.483), fingers: AXES.up }) }], back: 0.4 }),
    bow(),
    standingCase("gesture-squareShoulders", 1.3, () => [playRows("opens", 0.3, [[0, { "chest.flexion": 0 }], [0.3, { "chest.flexion": -8 }], [0.35, { "chest.flexion": -8 }]])]),
  ];
}

/** The pelvis inclines over the planted feet and carries the trunk with it, stays and rises again. */
function bow(): IStagedCase {
  const inclines = (id: string, from: number, degrees: number, arrives: number, lasts: number) => AutoMovieMotionReach.look({
    id, location: here(), from: at(STAGE_START.id, from), frame: onPart("a"), axis: AXES.up, within: 3, arrives, lasts,
    toward: worldAt({ x: 0, y: 1000 * Math.cos((degrees * Math.PI) / 180), z: 1000 * Math.sin((degrees * Math.PI) / 180) }),
  });
  return standingCase("gesture-bow", 1.8, () => [
    inclines("bows", 0.3, 30, 0.4, 0.35), inclines("rises", 1.05, 0, 0.45, 0),
    promised("the head is ahead of the hips", here(), at("bows/arrival"), { type: "angle", a: { type: "world" }, axisA: AXES.up, b: { type: "aimed", from: onPart("a"), axis: AXES.up, toward: onPart("a", "head") }, axisB: AXES.up }, { least: 24 }),
  ]);
}

const INWARD = { x: -1, y: 0, z: 0 };
