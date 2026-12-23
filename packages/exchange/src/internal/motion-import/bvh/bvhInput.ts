import type { IBvhInput } from "./IBvhInput";

/**
 * Read the hierarchy and rows without materializing one string per channel value.
 *
 * A keyword matches its prefix in any letter case, as `BVHParseString` does in
 * orangeduck's BVHView, `bvhview.c` at cd7ba3330d. MIT License, Copyright (c)
 * 2021 Daniel Holden.
 */
export function bvhInput(bytes: Uint8Array): IBvhInput {
  const text: string = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const token: RegExp = /[^\s{}]+|[{}]/gu;
  const visible: RegExp = /\S/gu;
  function next(): string {
    const offset: number = token.lastIndex;
    const match: RegExpExecArray | null = token.exec(text);
    if (match === null)
      throw new Error(`Unexpected end of BVH at character ${offset}.`);
    return match[0];
  }
  function expect(value: string): void {
    visible.lastIndex = token.lastIndex;
    const start: number = visible.exec(text)?.index ?? text.length;
    const end: number = start + value.length;
    if (text.slice(start, end).toLowerCase() !== value.toLowerCase())
      throw new Error(`BVH expected ${value} near character ${start}.`);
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
      throw new Error(`Invalid BVH number near character ${token.lastIndex}.`);
    return value;
  }
  return {
    next,
    expect,
    number,
    remaining: (): number => text.length - token.lastIndex,
    done: (): boolean => token.exec(text) === null,
  };
}
