import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieEvidenceLayer } from "../../narrative/IAutoMovieEvidenceLayer";
import type { IStory } from "./IStory";
import type { IStoryDuty } from "./IStoryDuty";
import { createLayerStory } from "./createLayerStory";
import { findLayer } from "./findLayer";

test("gives a layer of any name its folder, files, stage and checklists", (): void => {
  const story: IStory = createLayerStory({ location: "/film" }, [
    { name: "bible", root: "docs/story/bible/", stage: "complete" },
    { name: "storyboard", cites: [{ layer: "bible" }], contracts: ["framing"] },
  ]);
  const duties = (name: string): string[] =>
    findLayer(story, name).duties.map(
      ({ family, file }: IStoryDuty): string => `${family}/${file}`,
    );
  assert.equal(findLayer(story, "bible").root, "docs/story/bible");
  assert.equal(findLayer(story, "bible").stage, "complete");
  assert.deepEqual(duties("bible"), [
    "principles/common.md",
    "principles/bible.md",
    "obligations/common.md",
    "obligations/bible.md",
    "discovery/common.md",
    "discovery/bible.md",
  ]);
  assert.equal(findLayer(story, "storyboard").root, "docs/body/storyboard");
  assert.equal(findLayer(story, "storyboard").stage, "evidence");
  assert.deepEqual(findLayer(story, "storyboard").files, ["**/*.md", "!**/index.md"]);
  assert.deepEqual(duties("storyboard"), [
    "principles/common.md",
    "principles/narratives.md",
    "principles/storyboard.md",
    "principles/framing.md",
    "upstream/storyboard.md",
    "obligations/common.md",
    "obligations/narratives.md",
    "obligations/storyboard.md",
    "obligations/framing.md",
    "discovery/common.md",
    "discovery/narratives.md",
    "discovery/storyboard.md",
  ]);
  assert.throws(() => findLayer(story, "bibel"), /The layers are: bible, storyboard/u);
});

test("refuses a name that is no folder, a repeated name, an unknown stage and a citation without a layer", (): void => {
  const cases: readonly [layers: IAutoMovieEvidenceLayer[], message: RegExp][] = [
    [[{ name: "a/b" }], /one folder name/u],
    [[{ name: ".." }], /one folder name/u],
    [[{ name: "" }], /one folder name/u],
    [[{ name: "a" }, { name: "a" }], /Two layers are named "a"/u],
    [[{ name: "a", stage: "draft" as "disabled" }], /Unknown stage of a/u],
    [[{ name: "a", cites: [{ layer: "a" }] }], /no other listed layer/u],
    [[{ name: "a", cites: [{ layer: "b" }] }], /no other listed layer/u],
  ];
  for (const [layers, message] of cases)
    assert.throws(() => createLayerStory({ location: "/film" }, layers), message);
});
