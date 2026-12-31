import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test, vi } from "vitest";

import type { AutoMovieEvidenceNarrativeScope } from "../../narrative/AutoMovieEvidenceNarrativeScope";
import type { AutoMovieEvidenceProductionStage } from "../../narrative/AutoMovieEvidenceProductionStage";
import { selectFiles } from "../selection/selectFiles";
import { ProductionWorkflowFixture } from "../test/evidence/ProductionWorkflowFixture";
import type { IStory } from "./IStory";
import { createRouteStory } from "./createRouteStory";
import { findLayer } from "./findLayer";

const SCREENPLAY: string = "docs/body/screenplay";

test("checks pilot membership in the original layer listing", () => {
  for (const size of [8, 16])
    ProductionWorkflowFixture.withRoot((root) => {
      for (let i = 0; i < size; ++i)
        ProductionWorkflowFixture.write(root, `${SCREENPLAY}/${i}/open/1.md`, "# A\n");
      const folder = path.join(root, SCREENPLAY);
      const list = vi.spyOn(fs, "readdirSync");
      try {
        const story = ProductionWorkflowFixture.story(root, "long", {}, {
          mode: "first-part-pilot", part: "open",
        });
        const visits = list.mock.calls.filter(([name]) => String(name).startsWith(folder));
        assert.equal(visits.length, 1 + 2 * size);
        assert.equal(selectFiles(folder, findLayer(story, "screenplay").files).length, size);
      } finally {
        list.mockRestore();
      }
      assert.throws(() => ProductionWorkflowFixture.story(root, "long", {}, {
        mode: "first-part-pilot", part: "absent",
      }), /matches no files/u);
    });
});

test("finds a scene at every depth, with and without a film folder, in the work and in a pilot", (): void => {
  ProductionWorkflowFixture.withRoot((root: string): void => {
    const scenes: string[] = [
      "001-part/001-ep/001-s.md",
      "film/001-part/001-ep/1000-s.md",
      "film/002-part/001-ep/001-s.md",
      "short/010-open.md",
    ];
    for (const scene of [...scenes, "film/index.md"])
      ProductionWorkflowFixture.write(root, `${SCREENPLAY}/${scene}`, "# S\n");
    const select = (part?: string): string[] => {
      const story: IStory = ProductionWorkflowFixture.story(
        root,
        "long",
        {},
        part === undefined ? undefined : { mode: "first-part-pilot", part },
      );
      return selectFiles(
        `${root}/${SCREENPLAY}`,
        findLayer(story, "screenplay").files,
      );
    };
    assert.deepEqual([...select()].sort(), [...scenes].sort());
    assert.deepEqual(select("001-part"), scenes.slice(0, 2));
    assert.deepEqual(select("film/002-part"), [scenes[2]]);
  });
});

test("selects subject records in any folder and leaves the outline out", (): void => {
  ProductionWorkflowFixture.withRoot((root: string): void => {
    for (const file of ["vehicles/crane.md", "cast/mira.md", "flat.md", "outline/index.md"])
      ProductionWorkflowFixture.write(root, `docs/body/settings/${file}`, "# S\n");
    assert.deepEqual(
      selectFiles(
        `${root}/docs/body/settings`,
        findLayer(ProductionWorkflowFixture.story(root, "long"), "settings").files,
      ),
      ["cast/mira.md", "flat.md", "vehicles/crane.md"],
    );
  });
});

test("refuses unknown routes, stages and layers, and a part that is no folder", (): void => {
  const refuse = (
    mode: string,
    construction: Record<string, string>,
    message: RegExp,
  ): void => {
    assert.throws(
      () =>
        createRouteStory(
          { location: "/film" },
          {
            mode: mode as "long",
            construction: construction as Record<
              string,
              AutoMovieEvidenceProductionStage
            >,
          },
        ),
      message,
    );
  };
  refuse("toString", {}, /Unknown production route/u);
  refuse("long", { settings: "draft" }, /Unknown stage of settings/u);
  refuse("long", { index: "draft" }, /Unknown stage of index/u);
  for (const stage of ["evidence", "complete"]) {
    refuse("short", { settings: stage }, /must stay disabled: settings/u);
    refuse("long", { brief: stage }, /must stay disabled: brief/u);
    refuse("short", { index: stage }, /Only long productions author a settings outline/u);
  }
  for (const part of ["", "001-*", "../001-part", "a//b"])
    assert.throws(
      () =>
        createRouteStory(
          { location: "/film" },
          { mode: "long", scope: { mode: "first-part-pilot", part } },
        ),
      /one exact part folder/u,
      part,
    );
  assert.throws(
    () =>
      createRouteStory(
        { location: "/film" },
        {
          mode: "short",
          scope: {
            mode: "first-part-pilot",
            part: "001-opening",
          } as AutoMovieEvidenceNarrativeScope as { mode: "complete-work" },
        },
      ),
    /Only partitioned production routes support a first-part pilot/u,
  );
});
