import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import type { IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieStagingValue } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionGesture } from "../../../templates/expression/expressive/AutoMovieMotionGesture";
import type { IStagedCase } from "./IStagedCase";
import { promised } from "./promised";
import { standingCase } from "./standingCase";

/**
 * A nod bends the head forward and a shake turns it to either side, as often as stated, each
 * time by a share of the time before, and both cross the upright head in between. The eyes stay
 * on whom they are on. A lifted chin stays up with the brows and comes down again.
 *
 * All degrees and seconds are chosen.
 */
export function headGestureCases(): readonly IStagedCase[] {
  return [
    standingCase("head-gesture-nod", 2, () => [
      nod({ head: 9, neck: 5 }, { count: 2, cycle: 0.4, keep: 0.7 }), ...watches("left3"),
      ...[0, 2].map((stroke) => bows(`nod${stroke}`, `stroke${stroke}`)),
    ]),
    // The lips press through both nods and ease after them.
    standingCase("head-gesture-nod-thoughtful", 2, () => [
      nod({ head: 11.5, neck: 6.5 }, { count: 2, cycle: 0.45, keep: 0.8 }),
      shows("lips", [{ of: "mouthPressLeft", value: 0.6 }, { of: "mouthPressRight", value: 0.6 }], [at("gesture/stroke0"), at("gesture/left3"), 0.3]),
      bows("nod0", "stroke0"),
    ]),
    // The trunk goes with it.
    standingCase("head-gesture-nod-emphatic", 2, () => [
      nod({ head: 11, neck: 6, chest: 3 }, { count: 3, cycle: 0.28, keep: 0.8 }),
      ...[0, 2, 4].map((stroke) => bows(`nod${stroke}`, `stroke${stroke}`)),
    ]),
    ...(["left", "right"] as const).map((side): IStagedCase => standingCase(`head-gesture-shake-${side}`, 2, () => {
      // A positive twist turns to the left.
      const first: number = side === "left" ? 1 : -1;
      return [
        gesture([1, 0, -1, 0, 0.8, 0, -0.8, 0].map((share) => ({ head: 10 * first * share, neck: 6 * first * share })), "twist", () => 0.125),
        ...watches("left7"),
        // It turns about the neck and does not lie over to a shoulder.
        ...[0, 2, 4, 6].map((stroke) => promised(`it stays upright at ${stroke}`, here(), at(`gesture/stroke${stroke}`), {
          type: "angle", a: { type: "world" }, axisA: UP, b: onPart("a", "head"), axisB: UP,
        }, { most: 1 })),
      ];
    })),
    standingCase("head-gesture-chin-lift", 2, () => [
      gesture([{ head: -10, neck: -5 }, { head: 0, neck: 0 }], "flexion", (stroke) => (stroke === 0 ? 0.25 : 0.2), 0.2),
      shows("brows", [{ of: "browInnerUp", value: 0.4 }, { of: "browOuterUpLeft", value: 0.5 }, { of: "browOuterUpRight", value: 0.5 }],
        [at("gesture/stroke0"), at("gesture/left0"), at("gesture/end")]),
      promised("the face looks up", here(), at("gesture/left0"), FACE_DOWN, { most: -10 }),
    ]),
  ];
}

/** Degrees of the joints of the trunk that make one stroke. */
type IBent = Readonly<Partial<Record<"head" | "neck" | "chest", number>>>;

/** Down and up some times, each time by a share of the time before. Down and up take a cycle. */
function nod(bent: IBent, { count, cycle, keep }: { readonly count: number; readonly cycle: number; readonly keep: number }): IAutoMovieStagingGroup {
  const strokes: readonly IBent[] = Array.from({ length: count }, (_, index) => [keep ** index, 0]).flat()
    .map((share) => Object.fromEntries(Object.entries(bent).map(([joint, degrees]) => [joint, degrees * share])));
  return gesture(strokes, "flexion", () => cycle / 2);
}

/** The act `gesture`: the joints pass through these degrees about one axis. */
function gesture(strokes: readonly IBent[], axis: "flexion" | "twist", arrives: (stroke: number) => number, stays: number = 0): IAutoMovieStagingGroup {
  const [first, ...others] = strokes.map((bent, stroke): AutoMovieMotionGesture.IStroke => ({
    arrives: arrives(stroke), lasts: stroke === 0 ? stays : 0, places: [], shakes: [],
    shape: Object.entries(bent).map(([of, value]) => ({ coordinate: { body: "a", of, axis }, value, spread: 0.5 })),
  }));
  return AutoMovieMotionGesture.gesture({ id: "gesture", location: here(), from: BEGIN, strokes: [first!, ...others], aims: [], returns: [], stance: UNSTATED });
}

/** Channels of the face that rise to their weights, stay, and are gone, each at a moment. */
function shows(id: string, values: readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]], [full, leaves, gone]: readonly [AutoMovieMotionWhen, AutoMovieMotionWhen, AutoMovieMotionWhen]): IAutoMovieStagingGroup {
  const [first, ...others] = values;
  const rest: typeof values = [{ ...first, value: 0 }, ...others.map((one) => ({ ...one, value: 0 }))];
  return AutoMovieMotionPosture.play({
    id, location: here(), from: BEGIN, body: "a", pace: { type: "keyed" },
    keys: [{ when: 0, values: rest }, { when: full, values }, { when: leaves, values }, { when: gone, values: rest }],
  });
}

/** Both eyes stay on a partner's face until a moment of the gesture. */
function watches(until: string): readonly IAutoMovieStagingGroup[] {
  return [AutoMovieMotionAttention.eyes({ body: "a", id: "eyes", location: here(), from: STAGE_START, toward: worldAt({ x: 0, y: 1.6, z: 2 }), arrives: 0.2, lasts: at(`gesture/${until}`) })];
}

/** The face looks down by at least 7 degrees at a stroke. */
function bows(id: string, stroke: string): IAutoMovieStagingStatement {
  return promised(`${id} is seen`, here(), at(`gesture/${stroke}`), FACE_DOWN, { least: 7 });
}

const UP = { x: 0, y: 1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };

/** Degrees by which the face looks below the horizon. */
const FACE_DOWN = { type: "angle", a: { type: "world" }, axisA: AHEAD, b: onPart("a", "head"), axisB: AHEAD, about: { x: 1, y: 0, z: 0 } } as const;

/** The gesture sets out. */
const BEGIN = at(STAGE_START.id, 0.3);
