import { ProductionWorkflowFixture } from "../../../../test/src/support/evidence/ProductionWorkflowFixture";
import { assert, describe, test } from "../../../../test/src/support/unit";
import { assertFilmCatalogLayout } from "./assertFilmCatalogLayout";

describe("assertFilmCatalogLayout", (): void => {
  test("returns false when optional and no catalog film or case source exists", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      assert.equal(assertFilmCatalogLayout(root, false), false);
    });
  });

  test("refuses incomplete catalog listing every missing required input", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      assert.throws(
        () => assertFilmCatalogLayout(root, true),
        /Missing: src\/composition\/films\/catalog\.ts, docs\/acceptance\/catalog\.md, src\/composition\/scenes\/catalog\/\*\*\/\*\.ts/u,
      );
      ProductionWorkflowFixture.write(
        root,
        "src/composition/films/catalog.ts",
        "export type OnlyType = string;\nfunction privateHelper(): void {}\n",
      );
      assert.throws(
        () => assertFilmCatalogLayout(root, false),
        /Missing: src\/composition\/films\/catalog\.ts, docs\/acceptance\/catalog\.md, src\/composition\/scenes\/catalog\/\*\*\/\*\.ts/u,
      );
    });
  });

  test("recognizes exported functions, arrows, classes with public methods, and namespaces while rejecting syntax errors", (): void => {
    const validCases: readonly string[] = [
      "export function reviewCase(): void {}\n",
      "const run = (): void => {}; export { run };\n",
      "export default () => {};\n",
      "export class CaseGroup { public check(): void {} }\n",
      "export namespace Cases { export const verify = () => {}; }\n",
    ];
    for (const source of validCases) {
      ProductionWorkflowFixture.withRoot((root: string): void => {
        ProductionWorkflowFixture.write(
          root,
          "src/composition/films/catalog.ts",
          "export function catalogFilm(): void {}\n",
        );
        ProductionWorkflowFixture.write(
          root,
          "docs/acceptance/catalog.md",
          "# Accepted\n",
        );
        ProductionWorkflowFixture.write(
          root,
          "src/composition/scenes/catalog/step/case.ts",
          source,
        );
        assert.equal(assertFilmCatalogLayout(root, true), true);
      });
    }
    const invalidCases: readonly string[] = [
      "export class Hidden { private check(): void {} }\n",
      "export const label: string = 'not-callable';\n",
      "export function broken( { \n",
    ];
    for (const source of invalidCases) {
      ProductionWorkflowFixture.withRoot((root: string): void => {
        ProductionWorkflowFixture.write(
          root,
          "src/composition/films/catalog.ts",
          "export function catalogFilm(): void {}\n",
        );
        ProductionWorkflowFixture.write(
          root,
          "docs/acceptance/catalog.md",
          "# Accepted\n",
        );
        ProductionWorkflowFixture.write(
          root,
          "src/composition/scenes/catalog/step/case.ts",
          source,
        );
        assert.throws(
          () => assertFilmCatalogLayout(root, true),
          /Missing: src\/composition\/scenes\/catalog\/\*\*\/\*\.ts/u,
        );
      });
    }
  });
});
