import type { IAutoMovieStagingCondition, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieStagingValue } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { eyesOn } from "./eyesOn";
import { promised } from "./promised";
import { standsStill } from "./standsStill";

/**
 * A blink closes both lids and opens them, a double blink and a flutter close them again, a
 * wink closes one eye alone, and a jump of the eyes brings them to a target while the head
 * keeps still or follows.
 */
export function oculomotorCases(): readonly IStagedCase[] {
  return [
    acting("blink-natural", 1, () => [
      blink(NATURAL), shows("eyeBlinkLeft", 1, { least: 0.9 }), shows("eyeBlinkRight", 1, { least: 0.9 }), shows("eyeBlinkLeft", 3, { most: 0 }),
    ]),
    // A blink that is meant, over eyes that blink on their own 15 times a minute.
    acting("blink-living", 8, () => [
      AutoMovieMotionPosture.groove({
        id: "lives", location: here(), from: STAGE_START, period: { least: 4, most: 4 }, count: 2,
        voices: [{
          phase: 0, body: "a", pace: { type: "keyed" },
          keys: [{ share: 0, values: opened(CLOSED) }, { share: 0.01875, values: CLOSED }, { share: 0.02375, values: CLOSED }, { share: 0.0625, values: opened(CLOSED) }, { share: 1, values: opened(CLOSED) }],
        }],
      }),
      blink(NATURAL, 2), shows("eyeBlinkLeft", 1, { least: 0.9 }),
    ]),
    acting("blink-slow", 1.4, () => [
      blink({ ...NATURAL, close: 0.18, dwell: 0.3, open: 0.26 }), shows("eyeBlinkLeft", 2, { least: 0.9 }), shows("eyeBlinkLeft", 3, { most: 0 }),
    ]),
    acting("blink-double", 1.4, () => [
      blink({ ...NATURAL, count: 2, gap: 0.22 }), shows("eyeBlinkLeft", 5, { least: 0.9 }), shows("eyeBlinkLeft", 4, { most: 0 }), shows("eyeBlinkLeft", 7, { most: 0 }),
    ]),
    // The lids do not quite meet.
    acting("blink-flutter", 1.2, () => [
      blink({
        close: 0.05, dwell: 0.01, open: 0.08, count: 3, gap: 0.05,
        shut: [{ of: "eyeBlinkLeft", value: 0.7 }, { of: "eyeBlinkRight", value: 0.7 }, { of: "eyeSquintLeft", value: 0.1 }, { of: "eyeSquintRight", value: 0.1 }],
      }),
      shows("eyeBlinkLeft", 9, { least: 0.6 }), shows("eyeBlinkLeft", 1, { most: 0.75 }), shows("eyeBlinkLeft", 11, { most: 0 }),
    ]),
    acting("wink", 1.2, () => [
      blink({
        close: 0.1, dwell: 0.12, open: 0.18, count: 1, gap: 0,
        shut: [{ of: "eyeBlinkLeft", value: 1 }, { of: "cheekSquintLeft", value: 0.5 }, { of: "eyeSquintLeft", value: 0.3 }, { of: "eyeBlinkRight", value: 0.12 }],
      }),
      shows("eyeBlinkLeft", 1, { least: 0.9 }), shows("cheekSquintLeft", 1, { least: 0.4 }), shows("eyeBlinkRight", 1, { most: 0.2 }), shows("cheekSquintRight", 1, { most: 0 }),
    ]),
    acting("saccade-eye-only", 2, () => [
      ...jumps(1), promised("the head keeps still", here(), during(STAGE_START, null), {
        type: "angle", a: held(onPart("a", "head"), STAGE_START), axisA: AHEAD, b: onPart("a", "head"), axisB: AHEAD,
      }, { most: 1 }),
    ]),
    acting("saccade-eye-lead-head", 2.8, () => {
      const turns = (id: string) => ({
        id, location: here(), frame: onPart("a", "head"), axis: AHEAD,
        by: ["neck", "head"].flatMap((of) => ["flexion", "abduction", "twist"].map((axis) => ({ body: "a", of, axis }))),
      });
      return [
        ...jumps(1.5), blink(NATURAL), shows("eyeBlinkLeft", 1, { least: 0.9 }),
        AutoMovieMotionReach.look({ ...turns("head"), from: at(STAGE_START.id, 0.45), toward: worldAt(PLACE), within: 12, arrives: 0.5, lasts: at("eyesLeft/end") }),
        AutoMovieMotionReach.look({ ...turns("headBack"), from: at("eyesLeft/end"), toward: worldAt(STRAIGHT), within: 3, arrives: 0.6, lasts: 0 }),
      ];
    }),
    acting("saccade-glimpse", 2.1, () => jumps(0.6)),
  ];
}

/** Lids that close, stay shut and open, once or several times. */
interface IBlink {
  /** Seconds in which they close. */
  readonly close: number;

  /** Seconds for which they are shut. */
  readonly dwell: number;

  /** Seconds in which they open. */
  readonly open: number;

  /** How often. */
  readonly count: number;

  /** Seconds between two of them. */
  readonly gap: number;

  /** What the face shows while they are shut. */
  readonly shut: Values;
}

/** One performer who stands and does something with the eyes. */
function acting(name: string, seconds: number, does: () => readonly IAutoMovieStagingStatement[]): IStagedCase {
  return {
    name: `oculomotor-${name}`,
    stage: () => {
      const placed: IPlacedModel = placePerson({ id: "a", person: "m-average", at: { x: 0, y: 0, z: 0 } });
      return { seconds, bodies: [GROUND, placed.body], declarations: [placed.declaration], statements: [standsStill("a", here()), ...does()] };
    },
  };
}

/** The act `blink`. Each closure has four postures: shut, still shut, open, and open until the next one. */
function blink({ close, dwell, open, count, gap, shut }: IBlink, second: number = 0.3): IAutoMovieStagingGroup {
  return AutoMovieMotionPosture.play({
    id: "blink", location: here(), from: at(STAGE_START.id, second), body: "a", pace: { type: "keyed" },
    keys: [
      { when: 0, values: opened(shut) },
      ...Array.from({ length: count }, (_, index) => [
        { when: close, values: shut }, { when: dwell, values: shut }, { when: open, values: opened(shut) },
        ...(index === count - 1 ? [] : [{ when: gap, values: opened(shut) }]),
      ]).flat(),
    ],
  });
}

/** A channel of the face has a weight at a posture of the blink. */
function shows(channel: string, key: number, within: { readonly least?: number; readonly most?: number }): IAutoMovieStagingCondition {
  return promised(`${channel} at ${key}`, here(), at(`blink/key${key}`), { type: "coordinate", coordinate: { body: "a", of: channel } }, within, 0.01);
}

/** The eyes jump to the place, stay there for some seconds and come back. */
function jumps(hold: number): readonly IAutoMovieStagingGroup[] {
  return [
    // About 30 degrees by the main sequence of the eyes: 2.2 ms for each degree and 21 ms.
    ...eyesOn({ person: "a", id: "eyes", location: here(), from: at(STAGE_START.id, 0.3), toward: worldAt(PLACE), arrives: 0.09, lasts: hold }),
    ...eyesOn({ person: "a", id: "eyesBack", location: here(), from: at("eyesLeft/end"), toward: worldAt(STRAIGHT), arrives: 0.4, lasts: 0 }),
  ];
}

/** The same channels at rest. */
function opened([first, ...others]: Values): Values {
  return [{ ...first, value: 0 }, ...others.map((one) => ({ ...one, value: 0 }))];
}

type Values = readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]];

const AHEAD = { x: 0, y: 0, z: 1 };

/** A place a step ahead and to the left, at eye height. */
const PLACE = { x: 1.2, y: 1.55, z: 2 };

/** A place straight ahead. */
const STRAIGHT = { x: 0, y: 1.55, z: 3 };

/** The face of closed lids: they tighten, the brows sink and the eyes lift a little below them. The weights are chosen. */
const CLOSED: Values = [
  { of: "eyeBlinkLeft", value: 1 }, { of: "eyeBlinkRight", value: 1 }, { of: "eyeSquintLeft", value: 0.1 }, { of: "eyeSquintRight", value: 0.1 },
  { of: "browDownLeft", value: 0.05 }, { of: "browDownRight", value: 0.05 },
  { of: "leftEye", axis: "flexion", value: -4.2 }, { of: "rightEye", axis: "flexion", value: -4.2 },
];

/**
 * A natural blink takes about a quarter of a second and closes in clearly less time than it
 * opens. The numbers are chosen within that.
 *
 * @see https://pubmed.ncbi.nlm.nih.gov/18565090/
 */
const NATURAL: IBlink = { close: 0.075, dwell: 0.02, open: 0.155, count: 1, gap: 0, shut: CLOSED };
