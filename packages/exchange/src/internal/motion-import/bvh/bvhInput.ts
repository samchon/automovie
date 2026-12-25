import type { IAutoMovieMotionImport } from "@automovie/interface";

import { ImportFault } from "../../fault/ImportFault";
import type { IBvhInput } from "./IBvhInput";

/**
 * Read the hierarchy and rows without materializing one string per channel value.
 *
 * A keyword matches its prefix in any letter case, as `BVHParseString` does in
 * orangeduck's BVHView, `bvhview.c` at cd7ba3330d. MIT License, Copyright (c)
 * 2021 Daniel Holden. Bytes that are no UTF-8 are read as Windows-1252, which older
 * programs write, with a finding.
 *
 * @reference [BVHView](https://github.com/orangeduck/BVHView): a keyword read in any
 * letter case
 */
export function bvhInput(
  bytes: Uint8Array,
  findings: IAutoMovieMotionImport.IFinding[],
): IBvhInput {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    text = new TextDecoder("windows-1252").decode(bytes);
    findings.push({
      path: "text",
      reason:
        "The bytes are no UTF-8 and were read as Windows-1252, so a joint name may differ.",
    });
  }
  const token: RegExp = /[^\s{}]+|[{}]/gu;
  const visible: RegExp = /\S/gu;
  /** Where the next visible character stands, without reading it. */
  function ahead(): number {
    visible.lastIndex = token.lastIndex;
    return visible.exec(text)?.index ?? text.length;
  }
  function next(): string {
    const offset: number = token.lastIndex;
    const match: RegExpExecArray | null = token.exec(text);
    if (match === null)
      throw new ImportFault(`character ${offset}`, "The file ends here.");
    return match[0];
  }
  function expect(value: string): void {
    const start: number = ahead();
    const end: number = start + value.length;
    if (text.slice(start, end).toLowerCase() !== value.toLowerCase())
      throw new ImportFault(`character ${start}`, `BVH needs ${value} here.`);
    token.lastIndex = end;
  }
  function number(): number {
    const raw: string = next();
    const value: number = Number(raw);
    // Reject non-grammatical tokens or numeric conversion overflow to Infinity.
    if (
      !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?$/u.test(raw) ||
      Math.abs(value) === Infinity
    )
      throw new ImportFault(
        `character ${token.lastIndex - raw.length}`,
        `${JSON.stringify(raw)} is no number.`,
      );
    return value;
  }
  return {
    next,
    expect,
    number,
    remaining: (): number => text.length - token.lastIndex,
    done: (): boolean => ahead() === text.length,
  };
}
