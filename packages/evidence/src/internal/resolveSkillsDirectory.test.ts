import { ProductionWorkflowFixture } from "../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../test/src/support/unit";
import { resolveSkillsDirectory } from "./resolveSkillsDirectory";

describe("resolveSkillsDirectory", (): void => {
  test("defaults to location/.agents/skills and resolves relative skills against location", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      const film: string = ProductionWorkflowFixture.join(
        root,
        "movies",
        "shorts",
        "demo",
      );
      const shared: string = ProductionWorkflowFixture.join(
        root,
        ".agents",
        "skills",
      );
      assert.equal(
        resolveSkillsDirectory({ location: film }),
        ProductionWorkflowFixture.join(film, ".agents", "skills"),
      );
      assert.equal(
        resolveSkillsDirectory({
          location: film,
          skills: "../../../.agents/skills",
        }),
        shared,
      );
      assert.equal(
        resolveSkillsDirectory({ location: film, skills: shared }),
        shared,
      );
    });
  });
});
