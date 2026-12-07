import { ProductionWorkflowFixture } from "../../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { createContractRoot } from "./createContractRoot";

describe("createContractRoot", (): void => {
  test("routes shared contracts through the skills tree while keeping work and language under docs/contracts", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      const film: string = ProductionWorkflowFixture.join(
        root,
        "movies",
        "shorts",
        "demo",
      );
      assert.equal(
        createContractRoot({ location: film }, "shared"),
        ".agents/skills/contracts/story",
      );
      assert.equal(
        createContractRoot(
          { location: film, skills: "../../../.agents/skills" },
          "shared",
        ),
        "../../../.agents/skills/contracts/story",
      );
      assert.equal(
        createContractRoot(
          { location: film, skills: "../../../.agents/skills" },
          "work",
        ),
        "docs/contracts",
      );
      assert.equal(
        createContractRoot(
          { location: film, skills: "../../../.agents/skills" },
          "language",
        ),
        "docs/contracts",
      );
    });
  });
});
