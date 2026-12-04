import { assert, describe, test } from "../../../../../../test/src/support/unit";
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
      () => decodeJson(new TextEncoder().encode('{"é":1,"\\u00e9":2}')),
      /duplicate member "é"/u,
    );
  });

  test("reports ill-formed bytes before JSON parsing could replace them", (): void => {
    const bytes: Uint8Array = Uint8Array.of(0x22, 0xc3, 0x22);
    assert.throws(() => decodeJson(bytes), /External model JSON is invalid.*UTF-8/iu);
  });
});
