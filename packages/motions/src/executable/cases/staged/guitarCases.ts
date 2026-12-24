import { AutoMovieArchetypeGuitar, AutoMovieArchetypeInstrumentAccessory } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameOffset, IAutoMovieFrameReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { bounded } from "../../../internal/statement/bounded";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { handShown } from "./handShown";
import { inHand } from "./inHand";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { seated } from "./seated";
import { voiceOf } from "./voiceOf";

/**
 * A guitar on the lap or on a strap whose strings one hand stops behind the frets while the other
 * one strums or plucks them, and one that is strung for the left hand.
 *
 * All places and seconds are chosen.
 *
 * The fingers go to the places of the strings. A string goes down to its fret by a few millimetres, less than a hint shows.
 */
export function guitarCases(): readonly IStagedCase[] {
  return [
    chord("lap"), chord("strap"), song("ensemble-guitar-strum", "strum"), song("ensemble-guitar-fingerpick", "fingerpick"), song("ensemble-guitar-left", "strum", { playing: "left" }), song("ensemble-guitar-strap", "strum", { stands: true }),
  ];
}

type INotes = Readonly<Partial<Record<string, readonly voiceOf.INote[]>>>;

/** Metres between two strings, and from the middle of the neck to the first one. */
const APART: number = 0.0075;

/** A place on a string behind a fret. The frets run along the +X of their sites, with the highest string there. */
function stop(fret: number, string: number, handed: AutoMovieHumanSide = "right"): IAutoMovieFrameOffset {
  return shifted(onPart("guitar", `fret${fret}`), { x: (handed === "right" ? 1 : -1) * (3.5 - string) * APART });
}

/** One digit after another as voices of a passage. */
function fingers(side: AutoMovieHumanSide, notes: INotes, hold?: voiceOf.IHow["hold"]): readonly AutoMovieMotionHandling.IPlay.IVoice[] {
  return Object.entries(notes).map(([digit, played]) => voiceOf(`${side} ${digit}`, onPart("a", `${side}${digit}Pad`), played!, { ...(hold === undefined ? {} : { hold }), clear: 0.01 }));
}

function guitar(handed: AutoMovieHumanSide = "right"): IPlacedModel {
  return inHand.placed(placeModel({
    at: { x: 0, y: 0, z: 0 },
    declaration: AutoMovieArchetypeGuitar.create({ location: here(), id: "guitar", handed, bodyLength: 0.508, bodyWidth: 0.397, bodyDepth: 0.124, mass: 1.93, neckThickness: 0.022, head: 0.19, headWidthRatio: 1.6 }, 1),
  }));
}

/** Two stopped strings that one stroke sounds, and the thigh or the strap that bears the guitar. */
function chord(on: "lap" | "strap"): IStagedCase {
  const [index, middle] = [stop(4, 3), stop(5, 2)];
  const [first, ...others] = fingers("left", { Index: [[index, STRUM - 0.22, 0.64]], Middle: [[middle, STRUM - 0.22, 0.64]] });
  const supports: readonly IAutoMovieMotionJoin[] = on === "lap" ? [{ a: onPart("a", "leftThighFront"), b: onPart("guitar", "lap"), hold: propAct.nearly(35) }] : [{ a: onPart("a", "leftShoulderTop"), b: onPart("strap", "shoulder"), hold: propAct.nearly(35) }];
  const shown: IStagedCase = companyCase(`handling-play-guitar-${on}`, {
    seconds: 1.8 + 0.4,
    things: () => [
      guitar(),
      ...(on === "lap" ? [] : [inHand.placed(placeModel({ at: { x: 0, y: 0, z: 0 }, declaration: AutoMovieArchetypeInstrumentAccessory.create({ location: here(), id: "strap", kind: "guitarStrap", ...AutoMovieArchetypeInstrumentAccessory.REFERENCE.guitarStrap }) }))]),
    ],
    does: () => [
      ...(on === "lap"
        // The board looks ahead and the neck to the left.
        ? [propAct.keeps("the board looks ahead", STAGE_START, propAct.comes(onPart("guitar"), shifted(worldAt({ x: -0.1, y: 0.72, z: 0.22 }), undefined, FLAT), 0, ANYWHERE))]
        : [inHand.holds("guitar", { a: onPart("guitar"), b: shifted(onPart("a", "chest"), { x: -0.08, y: -0.14, z: 0.17 }, FLAT) })]),
      AutoMovieMotionHandling.play({ id: "plays", location: here(), from: STAGE_START, supports, voices: [first!, ...others], stance: UNSTATED }),
      handShown({ side: "left", shape: "rounded", from: STAGE_START, arrives: 0.3, lasts: null }), handShown({ shape: "eased", from: STAGE_START, arrives: 0.3, lasts: null }),
      strokes("strums", at(STAGE_START.id, 0.3), [[-1, 0.4], [1, 0.35]], "right"),
      promised("the hand goes down over the strings", here(), at("strums/end"), { type: "distance", from: onPart("guitar", "body"), to: onPart("a", "rightIndexPad"), along: AXES.up }, { most: -0.02 }),
    ],
  });
  return on === "lap" ? seated(shown) : shown;
}

/** Two bars, an open chord and then a bar chord at the fifth fret. */
function song(name: string, style: "strum" | "fingerpick", { playing = "right", stands = false }: { readonly playing?: AutoMovieHumanSide; readonly stands?: boolean } = {}): IStagedCase {
  const frets: AutoMovieHumanSide = otherOf(playing);
  const beat: number = 60 / 90;
  const [open, barred, change] = [LEAD, LEAD + 4 * beat, 0.25];
  const chords: INotes = Object.fromEntries(([
    ["Index", [1, 3], [5, 3.5]], ["Middle", [2, 5], [6, 3]], ["Ring", [2, 4], [7, 5]], ["Little", null, [7, 4]],
  ] as const).map(([digit, low, high]) => [digit, [
    ...(low === null ? [] : [[stop(low[0], low[1], playing), open - 0.2, barred - open - change] as const]), [stop(high[0], high[1], playing), barred - 0.1, 4 * beat] as const,
  ]]));
  const string = (index: number): IAutoMovieFrameReference => onPart("guitar", `string${index}`);
  // The thumb has the low strings on the beats, and three fingers the high ones between.
  const plucks = (index: number, eighths: readonly number[]): readonly voiceOf.INote[] => [0, 1].flatMap((bar) => eighths.map((eighth) => [string(index), open + (bar * 4 + eighth / 2) * beat, 0.1] as const));
  const picked = style === "strum" ? [] : fingers(playing, { Thumb: plucks(6, [0, 4]), Index: plucks(3, [1, 5]), Middle: plucks(2, [2, 6]), Ring: plucks(1, [3, 7]) }, { ...voiceOf.STRING, x: { type: "bounded", least: -0.35, most: -0.1 } });
  const [first, ...others] = [...fingers(frets, chords), ...picked];
  const place: IAutoMovieFrameReference = stands ? shifted(onPart("a"), { x: -0.08, y: 0.14, z: 0.2 }, FLAT) : shifted(worldAt({ x: playing === "right" ? -0.1 : 0.1, y: 0.72, z: 0.22 }), undefined, playing === "right" ? FLAT : FLAT_LEFT);
  const shown: IStagedCase = companyCase(name, {
    seconds: LEAD + 8 * beat + 0.8, things: () => [guitar(playing)],
    does: () => [
      inHand.holds("guitar", { a: onPart("guitar"), b: place }), handShown({ side: frets, shape: "rounded", from: STAGE_START, arrives: 0.4, lasts: null }), handShown({ side: playing, shape: style === "strum" ? "eased" : "rounded", from: STAGE_START, arrives: 0.4, lasts: null }),
      AutoMovieMotionHandling.play({ id: "plays", location: here(), from: STAGE_START, supports: [], voices: [first!, ...others], stance: UNSTATED }),
      ...(style === "fingerpick" ? [] : [
        strokes("comes", at(STAGE_START.id, 0.3), [[-1, LEAD - 0.3 - beat / 4]], playing),
        AutoMovieMotionReach.repeat({
          id: "strums", location: here(), from: at("comes/end"), touches: [], period: { least: beat, most: beat }, count: 8,
          places: [stroke(1, 0.5, playing), stroke(-1, 1, playing)],
        }),
      ]),
      promised("the hand is up the neck", here(), at(STAGE_START.id, barred + beat), { type: "distance", from: onPart("guitar", "fret5"), to: onPart("a", `${frets}IndexPad`) }, { most: 0.05 }),
    ],
  });
  return stands ? shown : seated(shown);
}

/** The pad of the index over the strings: -1 before the low ones and 1 past the high ones. */
function beside(end: number, playing: AutoMovieHumanSide): Pick<AutoMovieMotionReach.IThrough.IPlace, "end" | "target" | "hold"> {
  return { end: onPart("a", `${playing}IndexPad`), target: facing(shifted(onPart("guitar", "body"), { y: 0.004, z: (playing === "right" ? 1 : -1) * end * 0.045 })), hold: propAct.nearly(60) };
}

function stroke(end: number, share: number, playing: AutoMovieHumanSide): AutoMovieMotionReach.IRepeat.IPlace {
  // The first stroke of a beat sets out where the beat before it ended.
  return { ...beside(end, playing), share, sets: share === 1 ? null : 1 };
}

/** The hand goes over the strings from side to side, with the seconds of each way. */
function strokes(id: string, from: Parameters<typeof propAct.passes>[1], [first, ...others]: readonly [readonly [end: number, seconds: number], ...(readonly [end: number, seconds: number])[]], playing: AutoMovieHumanSide): IAutoMovieStagingGroup {
  const goes = ([end, arrives]: readonly [end: number, seconds: number]): AutoMovieMotionReach.IThrough.IPlace => ({ ...beside(end, playing), arrives, stance: UNSTATED });
  return propAct.passes(id, from, [goes(first), ...others.map(goes)]);
}

/** Seconds of the one stroke of the chords, and before the first beat of a song. */
const STRUM: number = 0.8;
const LEAD: number = 1.2;

/** The board looks ahead, with the neck to the left, or to the right for a left hand that plays. */
const FLAT = turnedBy("x", 90);
const FLAT_LEFT = { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2, w: 0 } as const;

const TEN = bounded(10);
const ANYWHERE = { x: OPEN, y: OPEN, z: OPEN, turnX: TEN, turnY: TEN, turnZ: TEN } as const;
