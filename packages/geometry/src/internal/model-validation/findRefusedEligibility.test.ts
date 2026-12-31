import type {
  IAutoMovieAssetEligibility,
  IAutoMovieAssetProvenance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { findRefusedEligibility } from "./findRefusedEligibility";

const digest = (digit: string): string => `sha256:${digit.repeat(64)}`;
const permitted: IAutoMovieAssetEligibility.IGrant = {
  verdict: "permitted",
  term: "1",
};

/** Two variants of one item that share their display name, "Knight". */
function variant(
  id: string,
  outputs: IAutoMovieAssetEligibility.IOutputGrant[],
): Pick<IAutoMovieAssetProvenance, "digest" | "processing" | "eligibility"> {
  return {
    digest: digest("a"),
    eligibility: {
      item: "knight",
      variant: id,
      terms: { url: "https://example.invalid/terms", read: "2026-01-02" },
      digest: digest("a"),
      byteLength: 8,
      acquisition: permitted,
      upload: { verdict: "refused", term: "3" },
      adaptation: permitted,
      outputs,
      sourceSharing: { verdict: "unknown", term: "no term names sharing" },
      redistribution: { verdict: "refused", term: "5" },
    },
  };
}

const trailer = variant("trailer-licence", [
  { production: "game-trailer", verdict: "permitted", term: "2" },
  { production: "unrelated-film", verdict: "refused", term: "4" },
]);

test("permits only the named output of the decided variant", (): void => {
  assert.equal(findRefusedEligibility(trailer, "game-trailer"), null);
  assert.equal(
    findRefusedEligibility(trailer, "unrelated-film"),
    'its output in production "unrelated-film" is refused: 4',
  );
  assert.match(
    findRefusedEligibility(trailer, "reusable-rig")!,
    /no term was decided for its output in production "reusable-rig"/u,
  );
  // The same display name grants nothing to another variant.
  assert.match(
    findRefusedEligibility(variant("store-licence", []), "game-trailer")!,
    /no term was decided/u,
  );
});

test("asks for a new decision when the bytes under one record change", (): void => {
  assert.equal(
    findRefusedEligibility({ ...trailer, digest: digest("b") }, "game-trailer"),
    `its eligibility was decided on the bytes ${digest("a")}, not ${digest("b")}; decide each use again`,
  );
});

test("treats unknown as refused and needs adaptation only for a processed file", (): void => {
  const decision: IAutoMovieAssetEligibility = {
    ...trailer.eligibility!,
    adaptation: { verdict: "unknown", term: "silent on editing" },
  };
  const record = { ...trailer, eligibility: decision };
  assert.equal(findRefusedEligibility(record, "game-trailer"), null);
  assert.equal(
    findRefusedEligibility(
      { ...record, processing: [{ tool: "t@1", command: "trim", parameters: {} }] },
      "game-trailer",
    ),
    "its adaptation is unknown: silent on editing",
  );
  assert.equal(
    findRefusedEligibility(
      { ...record, eligibility: { ...decision, acquisition: { verdict: "refused", term: "6" } } },
      "game-trailer",
    ),
    "its acquisition is refused: 6",
  );
});

test("judges no record that carries no decision", (): void => {
  assert.equal(findRefusedEligibility({ digest: digest("a") }, "any"), null);
});
