import type { IAutoMovieModel } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compiledLodModelDigest } from "./compiledLodModelDigest";

const CRATE: IAutoMovieModel = {
  id: "crate",
  name: "crate",
  origin: "generated",
  skeleton: null,
  materials: [],
  parts: [],
  asset: null,
  body: null,
};

async function sha256(text: string): Promise<string> {
  const bytes: Uint8Array = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
  );
  return (
    "sha256:" +
    Array.from(bytes, (b: number): string => b.toString(16).padStart(2, "0")).join("")
  );
}

describe("compiledLodModelDigest", () => {
  test("digests a model's canonical JSON", async () => {
    const expected: string = await sha256(
      '{"asset":null,"body":null,"id":"crate","materials":[],"name":"crate","origin":"generated","parts":[],"skeleton":null}',
    );
    assert.equal(
      compiledLodModelDigest(new Map([["crate", CRATE]]), "crate"),
      expected,
    );
  });

  test("digests a missing model as a marked record of its id", async () => {
    const expected: string = await sha256('{"id":"crate","missing":true}');
    assert.equal(compiledLodModelDigest(new Map(), "crate"), expected);
  });

  test("digests a model canonical JSON cannot encode as a marked record of its id", async () => {
    // A non-plain prototype fails canonical JSON encoding and triggers the fallback record.
    const invalid: IAutoMovieModel = Object.assign(
      Object.create({ inherited: true }) as IAutoMovieModel,
      CRATE,
    );
    const expected: string = await sha256('{"id":"crate","unencodable":true}');
    assert.equal(
      compiledLodModelDigest(new Map([["crate", invalid]]), "crate"),
      expected,
    );
  });
});
