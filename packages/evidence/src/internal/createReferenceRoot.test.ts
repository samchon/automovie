import { ProductionWorkflowFixture } from "../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../test/src/support/unit";
import { createReferenceRoot } from "./createReferenceRoot";

describe("createReferenceRoot", (): void => {
  test("returns dot for identical directories and portable slash-separated paths across nesting", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      const film: string = ProductionWorkflowFixture.join(
        root,
        "movies",
        "shorts",
        "demo",
      );
      const sharedSkills: string = ProductionWorkflowFixture.join(
        root,
        ".agents",
        "skills",
      );
      const localSkills: string = ProductionWorkflowFixture.join(
        film,
        ".agents",
        "skills",
      );
      assert.equal(createReferenceRoot(film, film), ".");
      assert.equal(createReferenceRoot(film, localSkills), ".agents/skills");
      assert.equal(
        createReferenceRoot(film, sharedSkills),
        "../../../.agents/skills",
      );
    });
  });
});
