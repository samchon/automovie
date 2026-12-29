import type { IAutoMovieScore } from "@automovie/interface";

import type { IXmlElement } from "./IXmlElement";
import { finiteNumber } from "./finiteNumber";
import { xmlChildren } from "./xmlChildren";
import { xmlText } from "./xmlText";

/**
 * Read the instruments that a part declares, by id.
 *
 * @reference W3C MusicXML 4.0, elements `score-instrument` and
 *   `midi-unpitched`, whose keys count from 1.
 * @param tell Told of a key that is no number, which counts as none.
 */
export function readMusicXmlInstruments(
  declaration: IXmlElement | null,
  tell: (reason: string) => void,
): Map<string, IAutoMovieScore.IInstrument> {
  const found: Map<string, IAutoMovieScore.IInstrument> = new Map();
  if (declaration === null) return found;
  const midiById: Map<string, IXmlElement> = new Map();
  for (const element of xmlChildren(declaration, "midi-instrument")) {
    const id: string | undefined = element.attributes.id;
    if (id !== undefined && !midiById.has(id)) midiById.set(id, element);
  }
  for (const instrument of xmlChildren(declaration, "score-instrument")) {
    const id: string = instrument.attributes.id ?? "";
    const sound: IXmlElement | undefined = midiById.get(id);
    const text: string | null =
      sound === undefined ? null : xmlText(sound, "midi-unpitched");
    const key: number | null = text === null ? null : finiteNumber(text);
    if (text !== null && key === null)
      tell(
        `The instrument "${id}" has the key "${text}", which is no number. It was read without a key.`,
      );
    found.set(id, {
      id,
      name: xmlText(instrument, "instrument-name"),
      key: key === null ? null : key - 1,
    });
  }
  return found;
}
