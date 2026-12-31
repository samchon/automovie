import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test, vi } from "vitest";

import type { IAutoMovieEvidenceLayer } from "../../narrative/IAutoMovieEvidenceLayer";
import { createDutyReference } from "../contracts/references/createDutyReference";
import { createLanguageReferences } from "../contracts/references/createLanguageReferences";
import { prefixFiles } from "../selection/prefixFiles";
import { ProductionWorkflowFixture } from "../test/evidence/ProductionWorkflowFixture";
import type { IStory } from "./IStory";
import type { IStoryDuty } from "./IStoryDuty";
import { createLayerStory } from "./createLayerStory";
import { findLayer } from "./findLayer";
import { isCitable } from "./isCitable";

test("resolves each installed contract root once for all shared and local duties", () => {
  ProductionWorkflowFixture.withRoot((root) => {
    for (const size of [8, 16]) {
      const skills = "shared-" + size;
      const shared = skills + "/contracts/story";
      const local = "docs/contracts";
      for (const folder of [shared, local + "/language"])
        ProductionWorkflowFixture.write(root, folder + "/principles/common.md", "# Common\n");
      const relative = vi.spyOn(path, "relative");
      try {
        const story = createLayerStory({ location: root, skills },
          Array.from({ length: size }, (_, i) => ({ name: "layer" + i })));
        for (const layer of story.layers) {
          const duty = layer.duties[0]!;
          assert.equal(createDutyReference(story, duty)?.root, shared);
          const references = createLanguageReferences(story, layer, "principles");
          assert.deepEqual(references.map(({ root }) => root), [local]);
        }
        for (const folder of [shared, local]) {
          const directory = path.join(root, folder);
          assert.equal(relative.mock.calls.filter(([from, to]) =>
            from === root && to === directory).length, 1);
        }
      } finally {
        relative.mockRestore();
      }
    }
  });
});

test("lists a cited folder once per story and sees later edits", () => {
  ProductionWorkflowFixture.withRoot((root) => {
    const layers = [{ name: "notes", root: "notes" }];
    const notes = path.join(root, "notes");
    ProductionWorkflowFixture.write(root, "notes/a.md", "# A\n");
    for (const size of [8, 16]) {
      const story = createLayerStory({ location: root }, layers);
      const list = vi.spyOn(fs, "readdirSync");
      try {
        assert.equal(isCitable(story, { layer: "notes", exclusion: false }), true);
        assert.equal(list.mock.calls.length, 0);
        for (let i = 0; i < size; ++i)
          assert.equal(isCitable(story, { layer: "notes" }), true);
        assert.equal(isCitable(story, { layer: "notes", except: ["a.md"] }), false);
        assert.equal(list.mock.calls.filter(([file]) => file === notes).length, 1);
      } finally {
        list.mockRestore();
      }
    }
    ProductionWorkflowFixture.write(root, "notes/b.md", "# B\n");
    assert.equal(isCitable(createLayerStory({ location: root }, layers),
      { layer: "notes", except: ["a.md"] }), true);
  });
});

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
    [[{ name: "a", root: "" }], /relative folder path/u],
    [[{ name: "a", root: "/abs/path" }], /inside the production folder/u],
    [[{ name: "a", root: "C:/abs" }], /inside the production folder/u],
    [[{ name: "a", root: "../escape" }], /relative folder path/u],
    [[{ name: "a", root: "docs//body" }], /relative folder path/u],
    [[{ name: "a", root: "docs/*" }], /relative folder path/u],
  ];
  for (const [layers, message] of cases)
    assert.throws(() => createLayerStory({ location: "/film" }, layers), message);
});

test("normalizes layer roots including production root and keeps prefixFiles and isCitable consistent", (): void => {
  ProductionWorkflowFixture.withRoot((root: string): void => {
    ProductionWorkflowFixture.write(root, "001-open.md", "# Open\n");
    const story: IStory = createLayerStory({ location: root }, [
      { name: "rootLayer", root: "." },
      { name: "winLayer", root: ".\\docs\\story\\bible\\" },
    ]);
    assert.equal(findLayer(story, "rootLayer").root, "");
    assert.equal(findLayer(story, "winLayer").root, "docs/story/bible");
    assert.deepEqual(prefixFiles(".", ["**/*.md", "!**/index.md"]), [
      "**/*.md",
      "!**/index.md",
    ]);
    assert.deepEqual(prefixFiles("", ["**/*.md", "!**/index.md"]), [
      "**/*.md",
      "!**/index.md",
    ]);
    assert.deepEqual(
      prefixFiles("docs/bible", ["./**/*.md", "!./index.md", "!./world\\**"]),
      ["docs/bible/**/*.md", "!docs/bible/index.md", "!docs/bible/world/**"],
    );
    assert.equal(isCitable(story, { layer: "rootLayer" }), true);
    assert.equal(isCitable(story, { layer: "winLayer" }), false);
  });
});
