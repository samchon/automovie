import type {
  IAutoMovieMotionHumanHandSequencePose,
  IAutoMovieMotionHumanHandShape,
} from "@automovie/interface";

/** A finger folded into the palm. */
const FOLDED: IFinger = { flexion: [85, 95, 90] };

/** A finger held straight. */
const STRAIGHT: IFinger = { flexion: [0, 0, 0] };

/** A finger hooked as a quotation mark. */
const HOOKED: IFinger = { flexion: [10, 70, 40] };

/** A thumb laid over the folded fingers. */
const COVERING: IFinger = { flexion: [0, 40, 50] };

/** A thumb bent to another fingertip. */
const MEETING: IFinger = { flexion: [0, 30, 25] };

/** The thumb and the fingers from the index on, clinical degrees (provisional). */
const EMBLEMS: Readonly<
  Record<
    IAutoMovieMotionHumanHandShape.Emblem,
    readonly [IFinger, IFinger, IFinger, IFinger, IFinger]
  >
> = {
  thumbUp: [STRAIGHT, FOLDED, FOLDED, FOLDED, FOLDED],
  ok: [MEETING, { flexion: [60, 70, 30] }, STRAIGHT, STRAIGHT, STRAIGHT],
  victory: [
    COVERING,
    { flexion: [0, 0, 0], spread: -10 },
    { flexion: [0, 0, 0], spread: 10 },
    FOLDED,
    FOLDED,
  ],
  crossed: [
    COVERING,
    { flexion: [0, 0, 0], spread: 8 },
    { flexion: [0, 0, 0], spread: -8 },
    FOLDED,
    FOLDED,
  ],
  quotes: [COVERING, HOOKED, HOOKED, FOLDED, FOLDED],
  snap: [MEETING, FOLDED, { flexion: [60, 60, 20] }, FOLDED, FOLDED],
  count1: [COVERING, STRAIGHT, FOLDED, FOLDED, FOLDED],
  count2: [COVERING, STRAIGHT, STRAIGHT, FOLDED, FOLDED],
  count3: [COVERING, STRAIGHT, STRAIGHT, STRAIGHT, FOLDED],
  count4: [COVERING, STRAIGHT, STRAIGHT, STRAIGHT, STRAIGHT],
  count5: [STRAIGHT, STRAIGHT, STRAIGHT, STRAIGHT, STRAIGHT],
};

/** State the finger angles of a hand shape with a meaning of its own. */
export function declareGestureEmblem(
  shape: IAutoMovieMotionHumanHandShape.Emblem,
): readonly IAutoMovieMotionHumanHandSequencePose[] {
  const [thumb, index, middle, ring, little]: (typeof EMBLEMS)[typeof shape] =
    EMBLEMS[shape];
  return [
    { type: "pose", digit: "thumb", ...thumb },
    { type: "pose", digit: "index", ...index },
    { type: "pose", digit: "middle", ...middle },
    { type: "pose", digit: "ring", ...ring },
    { type: "pose", digit: "little", ...little },
  ];
}

/** One digit's flexion from its base to its tip and its spread. */
type IFinger = Pick<
  IAutoMovieMotionHumanHandSequencePose,
  "flexion" | "spread"
>;
