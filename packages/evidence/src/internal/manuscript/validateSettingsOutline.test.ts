import { ProductionWorkflowFixture } from "../../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { validateSettingsOutline } from "./validateSettingsOutline";

describe("validateSettingsOutline", (): void => {
  test("accepts matching H2 parts and H3 entries in reading order while ignoring BOM, comments, and fenced examples", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/cast/hero.md",
        "\uFEFF# Hero Profile {#hero}\n\n## Voice {#voice}\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/sets/room.md",
        "# Room\n\n## Table {#table}\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/outline/index.md",
        [
          "\uFEFF# Settings Outline",
          "<!--",
          "### Ignored Comment {#ignored}",
          "-->",
          "```md",
          "### Ignored Fence {#fence}",
          "```",
          "## Core {#core}",
          "### Hero Profile {#cast--hero}",
          "### Room {#sets--room}",
          "",
        ].join("\n"),
      );
      assert.doesNotThrow(() => validateSettingsOutline(root));
    });
  });

  test("refuses missing outline, empty parts, wrong anchor order, and mismatched H1 titles", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      assert.throws(
        () => validateSettingsOutline(root),
        /settings outline is required/u,
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/cast/hero.md",
        "# Hero Profile\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/outline/index.md",
        "# Outline\n\n## Empty Part {#empty}\n",
      );
      assert.throws(
        () => validateSettingsOutline(root),
        /an outline part is empty/u,
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/outline/index.md",
        "# Outline\n\n## Core {#core}\n\n### Wrong Title {#cast--hero}\n",
      );
      assert.throws(
        () => validateSettingsOutline(root),
        /entry title must equal its single H1/u,
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/outline/index.md",
        "# Outline\n\n## Core {#core}\n\n### Hero Profile {#cast--other}\n",
      );
      assert.throws(
        () => validateSettingsOutline(root),
        /outline entries must match every numbered file once, in file order/u,
      );
    });
  });
});
