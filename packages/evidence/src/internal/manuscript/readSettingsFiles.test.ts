import { ProductionWorkflowFixture } from "../../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { readSettingsFiles } from "./readSettingsFiles";

describe("readSettingsFiles", (): void => {
  test("reads domain folders in canonical domain order and ignores outline", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      const settingsRoot: string = ProductionWorkflowFixture.join(
        root,
        "docs/body/settings",
      );
      assert.deepEqual(readSettingsFiles(settingsRoot), []);
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/outline/index.md",
        "# Outline\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/sound/rain.md",
        "# Rain\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/cast/zeta.md",
        "# Zeta\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/cast/alpha.md",
        "# Alpha\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/world/city.md",
        "# City\n",
      );
      assert.deepEqual(readSettingsFiles(settingsRoot), [
        "world/city.md",
        "cast/alpha.md",
        "cast/zeta.md",
        "sound/rain.md",
      ]);
    });
  });

  test("refuses mixed layouts, numbered files inside domain folders, duplicate numbers, and empty folders", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      const settingsRoot: string = ProductionWorkflowFixture.join(
        root,
        "docs/body/settings",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/cast/hero.md",
        "# Hero\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/legacy.md",
        "# Legacy\n",
      );
      assert.throws(
        () => readSettingsFiles(settingsRoot),
        /flat, domain and numbered settings layouts cannot be mixed/u,
      );
    });

    ProductionWorkflowFixture.withRoot((root: string): void => {
      const settingsRoot: string = ProductionWorkflowFixture.join(
        root,
        "docs/body/settings",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/cast/001-hero.md",
        "# Hero\n",
      );
      assert.throws(
        () => readSettingsFiles(settingsRoot),
        /unnumbered lower-kebab-case/u,
      );
    });

    ProductionWorkflowFixture.withRoot((root: string): void => {
      const settingsRoot: string = ProductionWorkflowFixture.join(
        root,
        "docs/body/settings",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/001-first/001-a.md",
        "# A\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/001-dup/001-b.md",
        "# B\n",
      );
      assert.throws(
        () => readSettingsFiles(settingsRoot),
        /distinct order numbers/u,
      );
    });

    ProductionWorkflowFixture.withRoot((root: string): void => {
      const settingsRoot: string = ProductionWorkflowFixture.join(
        root,
        "docs/body/settings",
      );
      ProductionWorkflowFixture.mkdir(root, "docs/body/settings/cast");
      assert.throws(
        () => readSettingsFiles(settingsRoot),
        /an empty settings folder has no canon/u,
      );
    });
  });
});
