import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { ProductionWorkflowFixture } from "../test/evidence/ProductionWorkflowFixture";
import { verifyEvidenceMetadataRewrite } from "./verifyEvidenceMetadataRewrite";

describe("verifyEvidenceMetadataRewrite", (): void => {
  test.each(["evidence", "evidenceExclude"] as const)("accepts a %s metadata edit beside BOM and CRLF and rejects any changed authored body byte", (kind: string): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      // Vary one metadata byte while keeping the BOM, line endings and body.
      function document(token: string): string {
        return `\uFEFF# Arrival\r\n<!--\r\n@${kind} x#y ${token}\r\n-->\r\nThe guest opens the door.\r\n`;
      }
      const before: string = document("a");
      const after: string = document("b");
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
