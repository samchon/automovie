import { AutoMovieArchetypePourVessel } from "@automovie/archetypes";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { here } from "../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { IMotionFeatureCase } from "./feature/IMotionFeatureCase";
import { authoredMotionFeatureStage } from "./feature/authoredMotionFeatureStage";
import { listMotionFeatureFamilies } from "./feature/listMotionFeatureFamilies";
import { captureFeatureCases } from "./captureFeatureCases";
import { listMotionCaptureCases } from "./listMotionCaptureCases";

function feature(input: Partial<IMotionFeatureCase> & { name: string }): IMotionFeatureCase {
  return {
    location: here(),
    performers: [{ subject: "a", body: "m-average" }, { subject: "b", body: "f-average" }],
    composition: [AutoMovieMotionHumanChain.subject("a"), AutoMovieMotionHumanChain.subject("b")],
    promises: [{ type: "end", base: "standing" }],
    ...input,
  };
}

describe("capture sets", () => {
  test("every name of every set has a case, and every set is a listed capture", async () => {
    const names = (await listMotionFeatureFamilies(authoredMotionFeatureStage()))
      .flatMap(({ cases }) => cases.map(({ name }) => name));
    for (const [set, patterns] of Object.entries(captureFeatureCases.SETS)) {
      for (const pattern of patterns)
        assert.ok(
          names.some((name) => pattern.endsWith("*") ? name.startsWith(pattern.slice(0, -1)) : name === pattern),
          `${set}: ${pattern}`,
        );
      for (const listed of [set, `${set}-sweep`]) assert.ok(listMotionCaptureCases().includes(listed), listed);
    }
  });

  test("a name without a case and a family without a list are refused captures", () => {
    const captures = [...captureFeatureCases([
      { family: "broken", cases: [], failure: new Error("the model is missing") },
      { family: "whole", cases: [] },
    ], ["whole-act", "whole-other-*"])];
    assert.deepEqual(captures.map(({ name }) => name), [
      "broken-cases-cannot-be-listed", "no-case-whole-act", "no-case-whole-other-",
    ]);
    for (const { verdicts } of captures) assert.ok(verdicts?.some(({ passed }) => !passed));
    assert.match(captures[0]!.verdicts![0]!.detail, /the model is missing/);
  });

  test("a filtered case is not played, and its set is not refused for it", () => {
    assert.deepEqual([...captureFeatureCases(
      [{ family: "whole", cases: [feature({ name: "whole-act" })] }], ["whole-act"], ["f-average"], (name) => name !== "whole-act-f-average",
    )], []);
  });
});

describe("a case played by a survey body", () => {
  test("replaces the average man alone and names the body", () => {
    const shown = captureFeatureCases.embody(feature({ name: "act" }), "child-7");
    assert.equal(shown.name, "act-child-7");
    assert.equal(shown.seed, "act");
    assert.deepEqual(shown.performers.map(({ subject, body }) => [subject, body]), [["a", "child-7"], ["b", "f-average"]]);
    assert.equal(captureFeatureCases.embody(feature({ name: "act", seed: "own" }), "child-7").seed, "own");
  });

  test("reaches the cast that a measured site places", () => {
    const measured = feature({
      name: "act",
      placement: {
        model: AutoMovieArchetypePourVessel.create({ location: here(), kind: "cup", id: "cup" }, 1),
        site: "handle",
        place: ({ z }) => ({ performers: [{ subject: "a", body: "m-average", at: { x: 0, y: 0, z } }] }),
      },
    });
    assert.deepEqual(
      captureFeatureCases.embody(measured, "child-7").placement!.place({ x: 0, y: 0, z: 2 }),
      { performers: [{ subject: "a", body: "child-7", at: { x: 0, y: 0, z: 2 } }] },
    );
  });

  test("leaves what the case computes on reading to the play", () => {
    const missing = feature({ name: "act" });
    Object.defineProperty(missing, "composition", {
      get(): never { throw new Error("The bed is missing."); }, enumerable: true,
    });
    const shown = captureFeatureCases.embody(missing, "child-7");
    assert.throws(() => shown.composition, /The bed is missing/);
  });
});
