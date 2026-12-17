import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { decodeJson } from "./decodeJson";

describe("decodeJson", (): void => {
  test("handles repeated member names in different objects and keeps decoded string contents", (): void => {
    assert.deepEqual(
      decodeJson(new TextEncoder().encode('{"list":[{"id":"[{}]"},{"id":"two"}],"id":"root"}')),
      { list: [{ id: "[{}]" }, { id: "two" }], id: "root" },
    );
  });

  test("refuses decoded-equivalent spelling within one object", (): void => {
    assert.throws(
      (): ReturnType<typeof decodeJson> => decodeJson(new TextEncoder().encode('{"é":1,"\\u00e9":2}')),
      /duplicate member "é"/u,
    );
  });

  test("refuses a duplicate inside a nested object or an array element", (): void => {
    for (const text of ['{"extras":{"owner":"left","owner":"right"}}', '{"list":[1,{"k":1,"k":2}]}'])
      assert.throws((): ReturnType<typeof decodeJson> => decodeJson(new TextEncoder().encode(text)), /duplicate member/u);
  });

  test("scans nesting far deeper than a call stack would allow", (): void => {
    const depth: number = 100_000;
    assert.doesNotThrow((): ReturnType<typeof decodeJson> => decodeJson(new TextEncoder().encode(`{"a":${"[".repeat(depth)}${"]".repeat(depth)}}`)));
    assert.throws(
      (): ReturnType<typeof decodeJson> => decodeJson(new TextEncoder().encode(`${'{"k":'.repeat(depth)}{"d":1,"d":2}${"}".repeat(depth)}`)),
      /duplicate member "d"/u,
    );
  });

  test("admits the GLB JSON chunk's space padding and refuses NUL padding", (): void => {
    assert.deepEqual(decodeJson(new TextEncoder().encode('{"a":1}   ')), { a: 1 });
    assert.throws(
      (): ReturnType<typeof decodeJson> => decodeJson(new TextEncoder().encode('{"a":1}\u0000\u0000\u0000')),
      { message: /^External model JSON is invalid: /u },
    );
  });

  test("reports ill-formed bytes before JSON parsing could replace them", (): void => {
    const bytes: Uint8Array = Uint8Array.of(0x22, 0xc3, 0x22);
    assert.throws((): ReturnType<typeof decodeJson> => decodeJson(bytes), /External model JSON is invalid.*UTF-8/iu);
  });
});
