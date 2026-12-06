import { ProductionWorkflowFixture } from "../../../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { createSettingReferences } from "./createSettingReferences";

describe("createSettingReferences", (): void => {
  test("emits H2 references in reading order and excludes the settings outline", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      assert.deepEqual(createSettingReferences(root, "settings"), []);
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/outline/index.md",
        "# Outline\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/sets/room.md",
        "# Room\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/cast/hero.md",
        "# Hero\n",
      );
      assert.deepEqual(createSettingReferences(root, "settings"), [
        {
          type: "markdown",
          root: "docs/body",
          files: ["settings/cast/hero.md"],
          symbol: "h2",
        },
        {
          type: "markdown",
          root: "docs/body",
          files: ["settings/sets/room.md"],
          symbol: "h2",
        },
      ]);
    });
  });
});
