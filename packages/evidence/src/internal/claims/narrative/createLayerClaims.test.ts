import type { IEvidenceClaim } from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IStory } from "../../manuscript/IStory";
import { createLayerStory } from "../../manuscript/createLayerStory";
import { findLayer } from "../../manuscript/findLayer";
import { ProductionWorkflowFixture } from "../../test/evidence/ProductionWorkflowFixture";
import { createLayerClaims } from "./createLayerClaims";

const summarize = (claims: readonly IEvidenceClaim[]): unknown[] =>
  claims.map((claim) => [claim.name, claim.symbol, claim.disabled]);

test("gives a source layer one unit claim, disabled outside the evidence stage", (): void => {
  ProductionWorkflowFixture.withRoot((root: string): void => {
    for (const [stage, disabled] of [
      ["evidence", false],
      ["complete", true],
      ["disabled", true],
    ] as const) {
      const story: IStory = ProductionWorkflowFixture.story(root, "long", {
        settings: stage,
      });
      assert.deepEqual(summarize(createLayerClaims(story, findLayer(story, "settings"))), [
        ["settings H2 units answer their principle checklists", "h2", disabled],
      ]);
    }
  });
});

test("binds a long screenplay's files to one script scene each and to every treatment event", (): void => {
  ProductionWorkflowFixture.withRoot((root: string): void => {
    const story: IStory = ProductionWorkflowFixture.story(root, "long", {
      screenplay: "evidence",
    });
    const [files] = createLayerClaims(story, findLayer(story, "screenplay"));
    assert.deepEqual(files?.reference, [
      {
        type: "markdown",
        root: "docs/body",
        files: ["scripts/**/*.md", "!scripts/**/index.md"],
        symbol: "h2",
        noEvidenceExclude: true,
        uniqueEvidence: true,
        singleEvidencePerSymbol: true,
      },
      {
        type: "markdown",
        root: ".",
        files: ["docs/body/treatments/**/*.md", "!docs/body/treatments/**/index.md"],
        symbol: "file",
        noEvidenceExclude: true,
      },
    ]);
  });
});

test("connects a short's screenplay to its brief once the brief holds a file", (): void => {
  ProductionWorkflowFixture.withRoot((root: string): void => {
    const consumers = (): IEvidenceClaim | undefined => {
      const story: IStory = ProductionWorkflowFixture.story(root, "short", {
        screenplay: "evidence",
      });
      return createLayerClaims(story, findLayer(story, "screenplay")).find(
        ({ name }) => name === "screenplay H2 consumers cite their brief dependencies",
      );
    };
    assert.equal(consumers()?.disabled, true);
    ProductionWorkflowFixture.write(root, "docs/body/brief/animals/horse.md", "# Horse\n");
    assert.equal(consumers()?.disabled, false);
  });
});

test("lets a described layer cite another from its own files, by the path from the production", (): void => {
  ProductionWorkflowFixture.withRoot((root: string): void => {
    ProductionWorkflowFixture.write(root, "docs/bible/rules/a.md", "# A\n");
    const story: IStory = createLayerStory({ location: root }, [
      { name: "bible", root: "docs/bible" },
      { name: "storyboard", cites: [{ layer: "bible", except: ["world/**"] }] },
    ]);
    assert.deepEqual(createLayerClaims(story, findLayer(story, "storyboard")).at(-1), {
      name: "bible cited by storyboard",
      type: "markdown",
      files: ["docs/body/storyboard/**/*.md", "!docs/body/storyboard/**/index.md"],
      disabled: false,
      reference: {
        type: "markdown",
        files: ["docs/bible/**/*.md", "!docs/bible/**/index.md", "!docs/bible/world/**"],
        symbol: "h2",
      },
    });
  });
});
