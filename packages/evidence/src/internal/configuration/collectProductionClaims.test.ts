import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { ProductionWorkflowFixture } from "../../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { collectProductionClaims } from "./collectProductionClaims";

describe("collectProductionClaims", (): void => {
  test("attaches detached evidenceFiles to body claims, filters empty references, and appends supportClaims", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      ProductionWorkflowFixture.write(
        root,
        "docs/instructions/001-tone.md",
        "# Tone\n\n## Voice {#voice}\n",
      );
      const supportClaim: IEvidenceClaim = {
        name: "support engineering claim",
        type: "typescript",
        files: ["src/**/*.ts"],
        symbol: "function",
        reference: {
          type: "markdown",
          root: ".agents/skills",
          files: ["contracts/development/common.md"],
          symbol: "h2",
          checklist: true,
        },
      };
      const props = ProductionWorkflowFixture.props(root, "short");
      props.construction.brief = "complete";
      props.construction.screenplay = "evidence";
      props.supportClaims = [supportClaim];

      const claims: IEvidenceClaim[] = collectProductionClaims(props);
      assert.equal(claims.at(-1)?.name, "support engineering claim");
      const instructionClaim: IEvidenceClaim | undefined = claims.find(
        (claim: IEvidenceClaim): boolean =>
          claim.name === "the screenplay canon realizes every user instruction",
      );
      assert.equal(instructionClaim?.disabled, false);
      assert.deepEqual(instructionClaim?.evidenceFiles, [
        "docs/evidence/construction/units/screenplay/*/???-*.md",
        "docs/evidence/construction/units/screenplay/*/*/???-*.md",
      ]);
      // Short route never emits long-only settings instruction claims.
      assert.equal(
        claims.some(
          (claim: IEvidenceClaim): boolean =>
            claim.name?.includes("settings canon realizes") === true,
        ),
        false,
      );
    });
  });
});
