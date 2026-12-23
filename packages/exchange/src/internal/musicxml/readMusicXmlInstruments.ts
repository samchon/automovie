import type { IAutoMovieScore } from "../../score/IAutoMovieScore";
import type { IXmlElement } from "./IXmlElement";
import { xmlChildren } from "./xmlChildren";
import { xmlText } from "./xmlText";

/**
 * Read the instruments that a part declares, by id.
 *
 * @reference W3C MusicXML 4.0, elements `score-instrument` and
 *   `midi-unpitched`, whose keys count from 1.
 */
export function readMusicXmlInstruments(
  declaration: IXmlElement | null,
): Map<string, IAutoMovieScore.IInstrument> {
  const found: Map<string, IAutoMovieScore.IInstrument> = new Map();
  if (declaration === null) return found;
  const midi: IXmlElement[] = xmlChildren(declaration, "midi-instrument");
  for (const instrument of xmlChildren(declaration, "score-instrument")) {
    const id: string = instrument.attributes.id ?? "";
    const sound: IXmlElement | undefined = midi.find(
      ({ attributes }: IXmlElement): boolean => attributes.id === id,
    );
    const key: string | null =
      sound === undefined ? null : xmlText(sound, "midi-unpitched");
    found.set(id, {
      id,
      name: xmlText(instrument, "instrument-name"),
      key: key === null ? null : Number(key) - 1,
    });
  }
  return found;
}
