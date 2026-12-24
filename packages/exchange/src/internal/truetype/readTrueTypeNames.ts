import type { IAutoMovieFont } from "@automovie/interface";

import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { MACINTOSH_LANGUAGES } from "./MACINTOSH_LANGUAGES";
import { NAME_ENCODINGS } from "./NAME_ENCODINGS";
import { WINDOWS_LANGUAGES } from "./WINDOWS_LANGUAGES";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";
import { readTrueTypeUint8 } from "./readTrueTypeUint8";
import { requireTrueTypeSpan } from "./requireTrueTypeSpan";

/**
 * Reads every name record in the order of the file (ISO/IEC 14496-22 §5.2.6).
 *
 * A record in an encoding without a decoder is left out, and an out-of-bounds one throws.
 */
export function readTrueTypeNames(reader: ITrueTypeBytes): IAutoMovieFont.IName[] {
  const version: number = readTrueTypeUint16(reader, 0, "name header");
  const count: number = readTrueTypeUint16(reader, 2, "name header");
  const strings: number = readTrueTypeUint16(reader, 4, "name header");
  requireTrueTypeSpan(reader, 6, count * 12, "name records");

  // Version 1 adds its own language tags, numbered from 0x8000.
  const tags: string[] = [];
  if (version === 1) {
    const at: number = 6 + count * 12;
    const languages: number = readTrueTypeUint16(reader, at, "name header");
    for (let index: number = 0; index < languages; ++index)
      tags.push(string(at + 2 + index * 4, "utf-16be"));
  }

  const names: IAutoMovieFont.IName[] = [];
  for (let index: number = 0; index < count; ++index) {
    const record: number = 6 + index * 12;
    const platform: number = readTrueTypeUint16(reader, record, "name record");
    const encoding: number = readTrueTypeUint16(
      reader,
      record + 2,
      "name record",
    );
    const language: number = readTrueTypeUint16(
      reader,
      record + 4,
      "name record",
    );
    const label: string | undefined = NAME_ENCODINGS[platform]?.[encoding];
    if (label === undefined) continue;
    names.push({
      id: readTrueTypeUint16(reader, record + 6, "name record"),
      language:
        (language >= 0x8000
          ? tags[language - 0x8000]
          : platform === 3
            ? WINDOWS_LANGUAGES[language]
            : platform === 1
              ? MACINTOSH_LANGUAGES[language]
              : undefined) ?? "und",
      text: string(record + 8, label),
    });
  }
  return names;

  /** Text whose length and offset stand at the given place. */
  function string(place: number, label: string): string {
    const length: number = readTrueTypeUint16(reader, place, "name record");
    const at: number =
      strings + readTrueTypeUint16(reader, place + 2, "name record");
    requireTrueTypeSpan(reader, at, length, "name string");
    const bytes: Uint8Array = Uint8Array.from(
      { length },
      (_: unknown, index: number): number =>
        readTrueTypeUint8(reader, at + index, "name string"),
    );
    return new TextDecoder(label).decode(bytes);
  }
}
