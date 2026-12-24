import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieModel } from "@automovie/interface";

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

  test("digests a model that canonical JSON cannot encode by its other fields", async () => {
    // A lone surrogate has no canonical text.
    const broken: IAutoMovieModel = { ...CRATE, origin: "\ud800" as IAutoMovieModel["origin"] };
    const digest = (model: IAutoMovieModel): string => compiledLodModelDigest(new Map([["crate", model]]), "crate");
    const fields: string = JSON.stringify({
      asset: '{"value":null}', body: '{"value":null}', id: '{"value":"crate"}', materials: '{"value":[]}',
      name: '{"value":"crate"}', origin: null, parts: '{"value":[]}', skeleton: '{"value":null}',
    });
    assert.equal(digest(broken), await sha256(`{"fields":${fields},"id":"crate","unencodable":true}`));
    assert.notEqual(digest(broken), digest(CRATE));
    assert.notEqual(digest(broken), digest({ ...broken, name: "other" }));
  });
});
