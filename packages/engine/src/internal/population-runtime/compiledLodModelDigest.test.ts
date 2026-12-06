import type { IAutoMovieModel } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineCanonicalJson } from "../../text/AutoMovieEngineCanonicalJson";
import { compiledLodModelDigest } from "./compiledLodModelDigest";

const digest = (value: unknown): string =>
  AutoMovieEngineRenderTarget.autoMovieRenderDigest(AutoMovieEngineCanonicalJson.canonicalize(value));

describe("compiledLodModelDigest", () => {
  test("digests a model's canonical JSON", () => {
    const model = { id: "crate", nodes: [] } as unknown as IAutoMovieModel;
    assert.equal(compiledLodModelDigest(new Map([["crate", model]]), "crate"), digest(model));
  });

  test("digests a missing model as a marked record of its id", () => {
    assert.equal(compiledLodModelDigest(new Map(), "crate"), digest({ id: "crate", missing: true }));
  });

  test("digests a model canonical JSON cannot encode as a marked record of its id", () => {
    // Canonical JSON refuses a bigint; a NaN would only become null.
    const model = { id: "crate", scale: 1n } as unknown as IAutoMovieModel;
    assert.equal(compiledLodModelDigest(new Map([["crate", model]]), "crate"), digest({ id: "crate", unencodable: true }));
  });
});
