import { at } from "../../../internal/statement/at";
import { shoulders } from "../../../internal/expression/shoulders";
import { valuesOf } from "../../../internal/expression/valuesOf";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionSignal } from "../../../primitives/pose/AutoMovieMotionSignal";
import type { IStagedCase } from "./IStagedCase";
import type { playRows } from "./playRows";
import { standingCase } from "./standingCase";

/**
 * A laugh shakes the chest and opens the mouth twice, a scream and a shout open it once and lay
 * the head back. Mouth, chest, head and shoulders follow the loudness of the voice.
 *
 * All weights, degrees and seconds are chosen.
 */
export function voiceCases(): readonly IStagedCase[] {
  const laughs = (jawOpen: number, chest: number): playRows.IShown => ({ jawOpen, "chest.flexion": chest, ...shoulders({ up: 1.5 * chest }) });
  return [
    // A soft voice moves the mouth alone.
    sounds("expression-laugh", 1.7, [[0, 0], [0.2, 0.2], [0.35, 1], [0.55, 0.2], [0.7, 0.8], [0.9, 0.2], [1.2, 0]], [[0, laughs(0, 0)], [0.2, laughs(0.1, 0)], [1, laughs(0.5, 4)]]),
    ...([["scream", 0.85, -10], ["shout", 0.6, -6]] as const).map(([kind, jawOpen, head]) =>
      sounds(`expression-vocalize-${kind}`, 1.8, [[0, 0], [0.25, 1], [0.85, 1], [1.2, 0]], [
        [0, { jawOpen: 0, "head.flexion": 0, ...shoulders({}) }], [1, { jawOpen, "head.flexion": head, ...shoulders({ up: -head }) }],
      ])),
  ];
}

type ILoudness = readonly [second: number, loudness: number];
type IRow = readonly [loudness: number, shown: playRows.IShown];

/** One voice by its loudness from 0 to 1 at some seconds, and what shows at which loudness. Every row names the same channels and joints. */
function sounds(name: string, seconds: number, [begins, ...goesOn]: readonly [ILoudness, ...ILoudness[]], [silent, ...louder]: readonly [IRow, ...IRow[]]): IStagedCase {
  const sample = ([second, number]: ILoudness): AutoMovieMotionSignal.IMeasure.ISample => ({ second, number });
  const [first, ...others] = Object.keys(silent[1]).map((key): AutoMovieMotionSignal.IMeasure.IRead => {
    const [{ of, axis }] = valuesOf("a", { [key]: 0 });
    const row = ([number, shown]: IRow): AutoMovieMotionSignal.IMeasure.IRow => ({ number, value: shown[key]! });
    return { of, ...(axis === undefined ? {} : { axis }), owned: true, rows: [row(silent), ...louder.map(row)] };
  });
  return standingCase(name, seconds, () => [AutoMovieMotionSignal.measure({
    id: "voice", location: here(), from: at(STAGE_START.id, 0.3), body: "a", samples: [sample(begins), ...goesOn.map(sample)], reads: [first!, ...others], ramp: 0,
  })]);
}
