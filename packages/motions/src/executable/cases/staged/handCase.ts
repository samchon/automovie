import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieStagingStatement } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionGesture } from "../../../templates/expression/expressive/AutoMovieMotionGesture";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { bodySeen as seen } from "./bodySeen";
import type { IStagedCase } from "./IStagedCase";
import { fingerBends } from "./fingerBends";
import { handAt } from "./handAt";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { standingCase } from "./standingCase";
import { still } from "../../../internal/expression/still";
import { bounded } from "../../../internal/statement/bounded";
import type { IArm } from "../../../internal/whole-body/IArm";
import { armBends } from "../../../internal/whole-body/armBends";

/**
 * The person `a` stands, shows strokes of the hands one after another in the act `gesture`, and
 * lets the hands go back to where they hung unless they are to stay.
 *
 * A hand that no stroke names is promised to stay where it hangs.
 */
export function handCase(name: string, { strokes, wears, aims = [], back = 0.5, also = [], stands, beside }: handCase.IShown): IStagedCase {
  const [{ arrives }] = strokes;
  const shown: number = strokes.reduce((sum, stroke) => sum + stroke.arrives + (stroke.lasts ?? 0), 0);
  const used: readonly AutoMovieBodySide[] = SIDES.filter((side) => strokes.some(({ hands }) => hands[side] !== undefined));
  // A hand keeps its fingers from one stroke to the next until a stroke changes them.
  const fingers = (side: AutoMovieBodySide, index: number): fingerBends.IFingers =>
    strokes.slice(0, index + 1).reduce<fingerBends.IFingers>((kept, { hands }) => hands[side]?.fingers ?? kept, {});
  const [first, ...others] = strokes.map(({ arrives: comes, lasts = 0, hands, meets = [] }, index): AutoMovieMotionGesture.IStroke => ({
    arrives: comes, lasts, shakes: [],
    places: [
      ...used.flatMap((side) => {
        const place: handAt.IPlace | undefined = hands[side]?.at;
        return place === undefined ? [] : [{
          end: onPart("a", `${side}${place.surface ?? "Palm"}`), target: handAt(side, place), hold: (place.surface ?? "Palm") === "Palm" ? NEARLY : ALONG, stance: UNSTATED,
        }];
      }),
      ...meets.map(([end, target, hold]) => ({ end: onPart("a", end), target, ...(hold === undefined ? {} : { hold }), stance: UNSTATED })),
    ],
    shape: used.flatMap((side) => {
      const { at: place, arm }: handCase.IHand = hands[side] ?? {};
      return [...(place !== undefined || arm === undefined ? [] : armBends({ body: "a", side }, arm)), ...fingerBends(side, fingers(side, index))];
    }),
  }));
  return standingCase(name, BEGIN + shown + (back ?? 0) + 0.3, () => [
    AutoMovieMotionGesture.gesture({
      id: "gesture", location: here(), from: at(STAGE_START.id, BEGIN), strokes: [first!, ...others], aims, stance: UNSTATED,
      returns: back === null ? [] : used.map((side) => ({ end: palmOf(side), target: held(palmOf(side), STAGE_START), arrives: back, stance: UNSTATED })),
    }),
    ...(wears === undefined ? [] : [playRows("wears", BEGIN, [[0, still(wears)], [arrives, wears], [shown - arrives, wears], ...(back === null ? [] : [[back, still(wears)] as const])])]),
    ...SIDES.filter((side) => !used.includes(side)).map((side) =>
      seen.moved(palmOf(side), STAGE_START.id, "gesture/stroke0", { most: 0.05 })),
    ...also,
  ], stands, beside);
}
export namespace handCase {
  /** What a person shows with the hands. */
  export interface IShown {
    /**
     * The strokes in order.
     *
     * @minItems 1
     */
    readonly strokes: readonly [IStroke, ...IStroke[]];

    /** Weights of the face and degrees of joints that come with the first stroke and go after the last one. */
    readonly wears?: playRows.IShown;

    /** What points at something. */
    readonly aims?: AutoMovieMotionGesture.IGesture["aims"];

    /** Seconds in which the hands go back. `null`, they stay to the end. Half a second when absent. */
    readonly back?: number | null;

    /** Further acts and promises. */
    readonly also?: readonly IAutoMovieStagingStatement[];

    /** What bears the person. Both feet stay where they are when it is absent. */
    readonly stands?: () => readonly IAutoMovieStagingStatement[];

    /** Further bodies. */
    readonly beside?: (person: IStagedCase.PersonName) => readonly IPlacedModel[];
  }

  /** One stroke. */
  export interface IStroke {
    /** Seconds since the stroke before was left. */
    readonly arrives: number;

    /** Seconds for which it stands. Absent, it only passes. */
    readonly lasts?: number;

    /** Where each hand is, and its fingers where they change. */
    readonly hands: Readonly<Partial<Record<AutoMovieBodySide, IHand>>>;

    /** Sites of the person that come to a frame. Their turns are open unless a hold states them. */
    readonly meets?: readonly (readonly [end: string, target: IAutoMovieFrameReference, hold?: IAutoMovieDirections])[];
  }

  /** One hand. */
  export interface IHand {
    /** Where it is. Absent, `arm` or a further end decides it. */
    readonly at?: handAt.IPlace;

    /** The joints of its arm, which the place leaves unread. */
    readonly arm?: IArm;

    readonly fingers?: fingerBends.IFingers;
  }
}

function palmOf(side: AutoMovieBodySide): IAutoMovieFrameReference {
  return onPart("a", `${side}Palm`);
}

/** Seconds of standing before the gesture. */
const BEGIN: number = 0.3;

/** A hand in the air says the same within ten degrees. */
const TEN = bounded(10);
const NEARLY: IAutoMovieDirections = propAct.within(10);

/** A tip points that way and may turn about itself. */
const ALONG: IAutoMovieDirections = { turnX: TEN, turnZ: TEN };
