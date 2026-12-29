import type { IAutoMovieFont } from "@automovie/interface";

import { takePart } from "../fault/takePart";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { MACINTOSH_LANGUAGES } from "./MACINTOSH_LANGUAGES";
import { NAME_ENCODINGS } from "./NAME_ENCODINGS";
import { WINDOWS_LANGUAGES } from "./WINDOWS_LANGUAGES";
import { fitTrueTypeRecords } from "./fitTrueTypeRecords";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";
import { sliceTrueTypeBytes } from "./sliceTrueTypeBytes";

/**
 * Reads every name record in the order of the file (ISO/IEC 14496-22 §5.2.6).
 *
 * A record in an encoding without a decoder is left out, and so is one whose text leaves
 * the table, which is told.
 */
export function readTrueTypeNames(
  reader: ITrueTypeBytes,
  findings: IAutoMovieFont.IFinding[],
): IAutoMovieFont.IName[] {
  const version: number = readTrueTypeUint16(reader, 0, "header");
  const stated: number = readTrueTypeUint16(reader, 2, "header");
  const strings: number = readTrueTypeUint16(reader, 4, "header");
  const count: number = fitTrueTypeRecords({
    source: reader,
    at: 6,
    size: 12,
    count: stated,
    what: "name record",
    findings,
  });

  const decoders: Map<string, TextDecoder> = new Map();
  // Version 1 adds its own language tags, numbered from 0x8000.
  const tags: string[] = [];
  if (version === 1 && count === stated) {
    const at: number = 6 + count * 12;
    const languages: number = fitTrueTypeRecords({
      source: reader,
      at: at + 2,
      size: 4,
      count: takePart(
        findings,
        (): number => readTrueTypeUint16(reader, at, "count of languages"),
        0,
        "The table was read without languages of its own.",
      ),
      what: "language",
      findings,
    });
    for (let index: number = 0; index < languages; ++index)
      tags.push(
        takePart(
          findings,
          (): string => string(at + 2 + index * 4, "utf-16be"),
          "und",
          "Names in this language were read as of an unknown one.",
        ),
      );
  }

  const names: IAutoMovieFont.IName[] = [];
  for (let index: number = 0; index < count; ++index) {
    const record: number = 6 + index * 12;
    const platform: number = readTrueTypeUint16(reader, record, "record");
    const encoding: number = readTrueTypeUint16(reader, record + 2, "record");
    const language: number = readTrueTypeUint16(reader, record + 4, "record");
    const label: string | undefined = NAME_ENCODINGS[platform]?.[encoding];
    if (label === undefined) continue;
    const text: string | null = takePart(
      findings,
      (): string => string(record + 8, label),
      null,
      "The name was left out.",
    );
    if (text === null) continue;
    names.push({
      id: readTrueTypeUint16(reader, record + 6, "record"),
      language:
        (language >= 0x8000
          ? tags[language - 0x8000]
          : platform === 3
            ? WINDOWS_LANGUAGES[language]
            : platform === 1
              ? MACINTOSH_LANGUAGES[language]
              : undefined) ?? "und",
      text,
    });
  }
  return names;

  /** Text whose length and offset stand at the given place. */
  function string(place: number, label: string): string {
    const length: number = readTrueTypeUint16(reader, place, "record");
    const at: number = strings +
      readTrueTypeUint16(reader, place + 2, "record");
    let decoder: TextDecoder | undefined = decoders.get(label);
    if (decoder === undefined) {
      decoder = new TextDecoder(label);
      decoders.set(label, decoder);
    }
    // Copied, since a decoder takes no view over shared memory.
    return decoder.decode(
      Uint8Array.from(sliceTrueTypeBytes(reader, at, length, "text").bytes),
    );
  }
}
