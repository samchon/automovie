import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "vitest";
import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { ProductionWorkflowFixture } from "../test/evidence/ProductionWorkflowFixture";
import { RESEARCH_FILES } from "./RESEARCH_FILES";
import { createResearchClaims } from "./createResearchClaims";

describe("createResearchClaims", (): void => {
  test("excludes research index from evidenceFiles and resolves shared contract root", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      const skills: string = path.join(root, "shared-skills");
      const claims: IEvidenceClaim[] = createResearchClaims({
        location: root,
        skills,
      });
      assert.equal(claims.length, 1);
      assert.deepEqual(claims[0], {
        name: "research studies",
        type: "markdown",
        files: [...RESEARCH_FILES],
        evidenceFiles: [
          "docs/evidence/construction/files/research/**/*.md",
          "!docs/evidence/construction/files/research/index.md",
        ],
        symbol: "file",
        reference: {
          type: "markdown",
          root: "shared-skills/contracts/story",
          files: ["principles/research.md"],
          symbol: "h2",
          checklist: true,
        },
      });
    });
  });
});
