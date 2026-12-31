import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { compareReadingOrder } from "./selection/compareReadingOrder";
import { ProductionWorkflowFixture } from "./test/evidence/ProductionWorkflowFixture";
import { assertFilmCatalogLayout } from "./assertFilmCatalogLayout";

describe("assertFilmCatalogLayout", (): void => {
  test("Reject empty film catalogs and preserve exact chapter and review order", () => {
    const ordered = ["09007199254740992-a", "9007199254740992-b", "09007199254740993-c"];
    for (const input of [ordered.slice(), ordered.slice().reverse()])
      assert.deepEqual(input.sort(compareReadingOrder()), ordered);
    ProductionWorkflowFixture.withRoot((root) => {
      const write = ProductionWorkflowFixture.write;
      const caseFile = "src/composition/scenes/catalog/river.ts";
      write(root, "src/composition/films/catalog.ts", "export function river() {}");
      write(root, "docs/acceptance/catalog.md", "# River");
      write(root, caseFile, "export namespace River {}");
      assert.throws(() => assertFilmCatalogLayout(root, true), /Missing:/u);
      write(root, caseFile, "export namespace River { export function flow() {} }");
      assert.equal(assertFilmCatalogLayout(root, true), true);
    });
  });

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

  test("tells an absent input apart from a file that states nothing usable", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      const write = ProductionWorkflowFixture.write;
      const faults = (): string[] => {
        try {
          assertFilmCatalogLayout(root, true);
        } catch (error) {
          assert.ok(error instanceof Error);
          return error.message.split("\n").slice(1);
        }
        return assert.fail("An incomplete catalog was accepted");
      };
      // Nothing exists, so there is nothing to fault beyond the absence.
      assert.deepEqual(faults(), []);

      write(root, "src/composition/films/catalog.ts", "export type Name = string;\n");
      write(root, "docs/acceptance/catalog.md", " \n");
      write(root, "src/composition/scenes/catalog/barren.ts", "export const label = 'no';\n");
      write(root, "src/composition/scenes/catalog/broken.ts", "export function broken( { \n");
      const [film, record, barren, broken, ...rest] = faults();
      assert.equal(film, "No callable export in src/composition/films/catalog.ts.");
      assert.equal(record, "Empty record in docs/acceptance/catalog.md.");
      assert.equal(barren, "No callable export in src/composition/scenes/catalog/barren.ts.");
      assert.ok(broken?.startsWith("Invalid syntax in src/composition/scenes/catalog/broken.ts: "));
      assert.deepEqual(rest, []);
    });
  });

  test("accepts every export that may be callable and rejects those that cannot, and syntax errors", (): void => {
    const validCases: readonly string[] = [
      "export function reviewCase(): void {}\n",
      "const run = (): void => {}; export { run };\n",
      "export default () => {};\n",
      "export class CaseGroup { public check(): void {} }\n",
      "export namespace Cases { export const verify = () => {}; }\n",
      "export namespace Outer.Inner { export function reviewCase(): void {} }\n",
      "export let reviewCase: () => void;\n",
      "export var reviewCase: () => void;\n",
      "import { createCase } from './createCase';\nexport const reviewCase = createCase();\n",
      "export { reviewCase } from './reviewCase';\n",
      "export * from './cases';\n",
      "export const cases = { step: (): void => {} };\n",
      "import { Case } from './Case';\nexport class StepCase extends Case {}\n",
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
      "export const limits = { count: 3, names: ['a'] };\n",
      "export type { reviewCase } from './reviewCase';\n",
      "export enum Side { Left }\n",
      "export namespace Outer.Inner { export const label = 'no'; }\n",
      "export declare namespace Outer.Inner { export function reviewCase(): void; }\n",
      "export declare const { reviewCase }: { reviewCase: () => void };\n",
      "declare const { reviewCase }: { reviewCase: () => void }; export { reviewCase };\n",
      "export declare let reviewCase: () => void;\n",
      "function reviewCase(): void {}\n",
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
