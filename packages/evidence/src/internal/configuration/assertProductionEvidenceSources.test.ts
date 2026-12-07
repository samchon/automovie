import { ProductionWorkflowFixture } from "../../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { assertProductionEvidenceSources } from "./assertProductionEvidenceSources";
import type { IProductionConfigProps } from "./IProductionConfigProps";

describe("assertProductionEvidenceSources", (): void => {
  test("accepts disabled, evidence, and complete on valid route layers and long outline index", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      const longProps: IProductionConfigProps = ProductionWorkflowFixture.props(
        root,
        "long",
      );
      longProps.construction = {
        index: "complete",
        settings: "complete",
        treatments: "evidence",
        scripts: "disabled",
        screenplay: "disabled",
      };
      assert.doesNotThrow(() => assertProductionEvidenceSources(longProps));

      const shortProps: IProductionConfigProps = ProductionWorkflowFixture.props(
        root,
        "short",
      );
      shortProps.construction.brief = "complete";
      shortProps.construction.screenplay = "evidence";
      assert.doesNotThrow(() => assertProductionEvidenceSources(shortProps));
    });
  });

  test("refuses out-of-route evidence or complete stages, non-long outline index, and asset narrative claims", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      for (const badStage of ["evidence", "complete"] as const) {
        const shortSettings: IProductionConfigProps =
          ProductionWorkflowFixture.props(root, "short");
        shortSettings.construction.settings = badStage;
        assert.throws(
          () => assertProductionEvidenceSources(shortSettings),
          /Layers outside the production route must stay disabled/u,
        );

        const shortIndex: IProductionConfigProps =
          ProductionWorkflowFixture.props(root, "short");
        shortIndex.construction.index = badStage;
        assert.throws(
          () => assertProductionEvidenceSources(shortIndex),
          /Only long productions author a settings outline/u,
        );

        const longBrief: IProductionConfigProps =
          ProductionWorkflowFixture.props(root, "long");
        longBrief.construction.brief = badStage;
        assert.throws(
          () => assertProductionEvidenceSources(longBrief),
          /Layers outside the production route must stay disabled/u,
        );
      }

      const assetProps: IProductionConfigProps = ProductionWorkflowFixture.props(
        root,
        "asset",
      );
      assetProps.claims = [
        {
          name: "disallowed narrative claim",
          type: "markdown",
          files: ["docs/body/**/*.md"],
          symbol: "file",
          reference: { type: "markdown", files: ["docs/a.md"], symbol: "h2" },
        },
      ];
      assert.throws(
        () => assertProductionEvidenceSources(assetProps),
        /Asset productions use supportClaims rather than narrative claims/u,
      );
    });
  });

  test("refuses unknown route, outline stage, and layer stage values", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      const badRoute: IProductionConfigProps = {
        ...ProductionWorkflowFixture.props(root, "long"),
        mode: "unknown" as "long",
      };
      assert.throws(
        () => assertProductionEvidenceSources(badRoute),
        /Unknown production route/u,
      );

      const badIndex: IProductionConfigProps = ProductionWorkflowFixture.props(
        root,
        "long",
      );
      badIndex.construction.index = "draft" as "disabled";
      assert.throws(
        () => assertProductionEvidenceSources(badIndex),
        /Unknown outline stage/u,
      );

      const badLayer: IProductionConfigProps = ProductionWorkflowFixture.props(
        root,
        "long",
      );
      badLayer.construction.settings = "draft" as "disabled";
      assert.throws(
        () => assertProductionEvidenceSources(badLayer),
        /Unknown stage: a layer is disabled, evidence, or complete/u,
      );
    });
  });
});
