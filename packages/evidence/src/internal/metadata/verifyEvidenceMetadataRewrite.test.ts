import { ProductionWorkflowFixture } from "../../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { verifyEvidenceMetadataRewrite } from "./verifyEvidenceMetadataRewrite";

describe("verifyEvidenceMetadataRewrite", (): void => {
  test("accepts an evidence-only edit beside BOM and CRLF and rejects any changed authored body byte", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      const before: string =
        "\uFEFF# Arrival\r\n<!--\r\n@evidence principles/common.md#scope Original evidence.\r\n-->\r\nThe guest opens the door.\r\n";
      const after: string = before.replace(
        "Original evidence.",
        "Rechecked evidence.",
      );
      const beforeRoot: string = ProductionWorkflowFixture.join(root, "before");
      const afterRoot: string = ProductionWorkflowFixture.join(root, "after");
      ProductionWorkflowFixture.write(root, "before/scene.md", before);
      ProductionWorkflowFixture.write(root, "after/scene.md", after);

      const report = verifyEvidenceMetadataRewrite({
        beforeRoot,
        afterRoot,
        ownership: "comments",
      });
      assert.equal(report.bulk, false);
      assert.equal(report.files.length, 1);
      assert.equal(report.files[0]?.metadataChanged, true);

      ProductionWorkflowFixture.write(
        root,
        "after/scene.md",
        after.replace("opens", "shuts"),
      );
      assert.throws(
        () =>
          verifyEvidenceMetadataRewrite({
            beforeRoot,
            afterRoot,
            ownership: "comments",
          }),
        /protected authored bytes changed/u,
      );
    });
  });

  test("rejects added or removed protected files during metadata-only rewrites", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      const beforeRoot: string = ProductionWorkflowFixture.join(root, "before");
      const afterRoot: string = ProductionWorkflowFixture.join(root, "after");
      ProductionWorkflowFixture.write(root, "before/scene.md", "# A\n");
      ProductionWorkflowFixture.write(root, "after/scene.md", "# A\n");
      ProductionWorkflowFixture.write(root, "after/extra.md", "# B\n");
      assert.throws(
        () =>
          verifyEvidenceMetadataRewrite({
            beforeRoot,
            afterRoot,
            ownership: "comments",
          }),
        /cannot add, remove, or follow a non-file protected path/u,
      );
    });
  });
});
