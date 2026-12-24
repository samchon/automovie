import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { decodeJson } from "./decodeJson";

/** Decodes a text and returns the reasons of its findings beside the value. */
function decode(text: string): { value: unknown; reasons: string[] } {
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const value: unknown = decodeJson(new TextEncoder().encode(text), findings);
  return { value, reasons: findings.map(({ reason }): string => reason) };
}

describe("decodeJson", (): void => {
  test("handles repeated member names in different objects and keeps decoded string contents", (): void => {
    assert.deepEqual(
      decode('{"list":[{"id":"[{}]"},{"id":"two"}],"id":"root"}'),
      { value: { list: [{ id: "[{}]" }, { id: "two" }], id: "root" }, reasons: [] },
    );
  });

  test("reads the last of two members and names a decoded-equivalent spelling", (): void => {
    const { value, reasons } = decode('{"é":1,"\\u00e9":2}');
    assert.deepEqual(value, { "é": 2 });
    assert.equal(reasons.length, 1);
    assert.match(reasons[0]!, /member "é" twice/u);
  });

  test("finds a repeated member inside a nested object or an array element", (): void => {
    for (const [text, name] of [
      ['{"extras":{"owner":"left","owner":"right"}}', "owner"],
      ['{"list":[1,{"k":1,"k":2}]}', "k"],
    ] as const)
      assert.match(decode(text).reasons.join(), new RegExp(`member "${name}" twice`, "u"));
  });

  test("scans nesting far deeper than a call stack would allow", (): void => {
    const depth: number = 100_000;
    assert.deepEqual(decode(`{"a":${"[".repeat(depth)}${"]".repeat(depth)}}`).reasons, []);
    assert.match(
      decode(`${'{"k":'.repeat(depth)}{"d":1,"d":2}${"}".repeat(depth)}`).reasons.join(),
      /member "d" twice/u,
    );
  });

  test("admits the GLB JSON chunk's space padding and names NUL padding", (): void => {
    assert.deepEqual(decode('{"a":1}   '), { value: { a: 1 }, reasons: [] });
    const padded = decode('{"a":1}\u0000\u0000\u0000');
    assert.deepEqual(padded.value, { a: 1 });
    assert.match(padded.reasons.join(), /NUL bytes/u);
  });

  test("refuses ill-formed bytes and text that is no JSON", (): void => {
    const bytes: Uint8Array = Uint8Array.of(0x22, 0xc3, 0x22);
    assert.throws((): unknown => decodeJson(bytes, []), /External model JSON is invalid.*UTF-8/iu);
    assert.throws((): unknown => decode("{"), /External model JSON is invalid/u);
  });
});
