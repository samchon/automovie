import type { IBvhInput } from "./IBvhInput";

/** Read the hierarchy and rows without materializing one string per channel value. */
export function bvhInput(bytes: Uint8Array): IBvhInput {
  const text: string = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const token: RegExp = /[^\s{}]+|[{}]/gu;
  function next(): string {
    const offset: number = token.lastIndex;
    const match: RegExpExecArray | null = token.exec(text);
    if (match === null)
      throw new Error(`Unexpected end of BVH at character ${offset}.`);
    return match[0];
  }
  function expect(value: string): void {
    if (next() !== value)
      throw new Error(`BVH expected ${value} near character ${token.lastIndex}.`);
  }
  function number(): number {
    const raw: string = next();
    const value: number = Number(raw);
    if (
      !Number.isFinite(value) ||
      !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?$/u.test(raw)
    )
      throw new Error(`Invalid BVH number near character ${token.lastIndex}.`);
    return value;
  }
  return {
    next,
    expect,
    number,
    done: (): boolean => token.exec(text) === null,
  };
}
