import type {
  AutoMovieViseme,
  IAutoMovieConstraintError,
  IAutoMovieProductionViseme,
} from "@automovie/interface";

import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import { IPA_FEATURES } from "./IPA_FEATURES";
import { IPA_FEATURE_NAMES } from "./IPA_FEATURE_NAMES";

/** Letters that stand for a sound of the table, with the older ligatures. */
const SPELLINGS: ReadonlyMap<string, string> = new Map([
  ["g", "ɡ"],
  ["ʧ", "t͡ʃ"],
  ["ʤ", "d͡ʒ"],
  ["ʦ", "t͡s"],
  ["ʣ", "d͡z"],
  ["ʨ", "t͡ɕ"],
  ["ʥ", "d͡ʑ"],
  ["ɚ", "ə"],
  ["ɝ", "ɜ"],
  ["ᵻ", "ɨ"],
]);
/** Precomputed feature indices so `visemeOf` runs once at table preparation. */
const FEATURE_INDEX: Readonly<Record<(typeof IPA_FEATURE_NAMES)[number], number>> =
  Object.fromEntries(
    IPA_FEATURE_NAMES.map((name, index): [string, number] => [name, index]),
  ) as Readonly<Record<(typeof IPA_FEATURE_NAMES)[number], number>>;

/**
 * Hissing affricates are one sound also without a tie; k and p in a row are two.
 * Each known sound and spelling alias maps directly to its MPEG-4 mouth shape
 * once at module initialization so `readPhonemes` performs no runtime feature
 * lookup.
 */
const VISEMES: ReadonlyMap<string, AutoMovieViseme> = ((): ReadonlyMap<
  string,
  AutoMovieViseme
> => {
  const table: Map<string, AutoMovieViseme> = new Map();
  for (const [symbol, features] of IPA_FEATURES) {
    const viseme: AutoMovieViseme = visemeOf(features);
    table.set(symbol, viseme);
    if (has(features, "cor") && has(features, "strid"))
      table.set(symbol.replace("\u0361", ""), viseme);
  }
  for (const [alias, canonical] of SPELLINGS) {
    const viseme: AutoMovieViseme | undefined = table.get(canonical);
    if (viseme !== undefined) table.set(alias, viseme);
  }
  return table;
})();

const LONGEST: number = Math.max(
  ...[...VISEMES.keys()].map((symbol): number => Array.from(symbol).length),
);
/**
 * Read a phonetic spelling in the International Phonetic Alphabet, of any
 * language, as sounds with their mouth shapes.
 *
 * A sound is the longest base sound that the table knows and the diacritics
 * that follow it. They name a second articulation, such as breath, voice or a
 * nasal opening, and leave the class of the mouth shape.
 *
 * @param errors Takes a finding for each letter that is no sound of the alphabet. It is
 *   passed over, and its neighbours share its time.
 */
export function readPhonemes(
  phonemes: string,
  chunk: number,
  errors: IAutoMovieConstraintError[],
): Pick<IAutoMovieProductionViseme, "phoneme" | "viseme">[] {
  const points: string[] = Array.from(phonemes.normalize("NFD"));
  const output: Pick<IAutoMovieProductionViseme, "phoneme" | "viseme">[] = [];
  for (let at: number = 0; at < points.length;) {
    const head: string = points[at]!;
    if (UNTIMED.test(head)) {
      ++at;
      continue;
    }
    const maxEnd: number = Math.min(points.length, at + LONGEST);
    let matchedEnd: number = at;
    let viseme: AutoMovieViseme | undefined;
    let candidate: string = "";
    for (let cursor: number = at; cursor < maxEnd; ++cursor) {
      const point: string = points[cursor]!;
      candidate += point === "\u035c" ? "\u0361" : point;
      const hit: AutoMovieViseme | undefined = VISEMES.get(candidate);
      if (hit !== undefined) {
        matchedEnd = cursor + 1;
        viseme = hit;
      }
    }
    if (viseme === undefined) {
      errors.push(productionSoundFinding(
        "range", `$input.chunks[${chunk}].phonemes`, head, "A sound of the International Phonetic Alphabet",
        `Phoneme chunk ${chunk} contains "${head}" (U+${head.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}), which is no sound of the International Phonetic Alphabet, so the mouth passes over it.`,
        "Spell the sound with a letter of the alphabet.",
      ));
      ++at;
      continue;
    }
    let end: number = matchedEnd;
    while (end < points.length && DIACRITIC.test(points[end]!)) ++end;
    let raw: string = "";
    for (let cursor: number = at; cursor < end; ++cursor) raw += points[cursor]!;
    output.push({
      phoneme: raw.normalize("NFC"),
      viseme,
    });
    at = end;
  }
  return output;
}
/** Spaces, stress, length, tone, breaks, and diacritics without a letter. */
const UNTIMED: RegExp = /[\s\p{P}\p{M}\p{Lm}\p{Sk}|↗↘]/u;

/** Diacritics and raised letters, but neither stress nor length. */
const DIACRITIC: RegExp = /(?![ˈˌːˑ])[\p{M}\p{Lm}]/u;

/**
 * The MPEG-4 mouth shape, ISO/IEC 14496-2 Annex C, of a sound's articulation.
 *
 * A sound without a place in the mouth, such as h or a glottal stop, is `sil`,
 * so that its neighbours shape the mouth. Taps and trills touch the ridge as t
 * does; `RR` is the shape of the English r, which touches nothing.
 */
function visemeOf(features: string): AutoMovieViseme {
  if (has(features, "syl")) {
    if (has(features, "round")) return has(features, "hi") ? "U" : "O";
    if (has(features, "hi")) return "I";
    return has(features, "lo") || (has(features, "back") && has(features, "tense"))
      ? "aa"
      : "E";
  }
  if (has(features, "cons") && has(features, "lab") && !has(features, "cont"))
    return "PP";
  if (has(features, "cor")) {
    if (has(features, "nas") || has(features, "lat")) return "nn";
    if (!has(features, "cons")) return "RR";
    if (has(features, "strid")) return has(features, "ant") ? "SS" : "CH";
    return has(features, "cont") && !has(features, "son") ? "TH" : "DD";
  }
  if (has(features, "cons")) {
    if (has(features, "lab")) return "FF";
    // The table gives h the consonant feature, but no place.
    return has(features, "son") && !has(features, "nas") && !has(features, "hi")
      ? "sil"
      : "kk";
  }
  if (has(features, "round")) return "U";
  if (has(features, "lab")) return "FF";
  return has(features, "hi") ? "I" : "sil";
}

function has(
  features: string,
  name: (typeof IPA_FEATURE_NAMES)[number],
): boolean {
  return features[FEATURE_INDEX[name]] === "+";
}
