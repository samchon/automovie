import { realpathSync, statSync } from "node:fs";
import type { ResolveFnOutput, ResolveHookContext } from "node:module";
import * as path from "node:path";

import { readErrorCode } from "../../file/readErrorCode";
import { isProductionCheckPathWithin } from "./isProductionCheckPathWithin";

/**
 * Resolve a native production import, including an extensionless local source.
 *
 * The first ending that exists wins, and a file wins over a folder's index.
 *
 * `root` is the production's real path from `realpathSync.native`. Node names
 * the importing file by a real path that may keep a Windows short name, so the
 * importing folder is compared in the same native form.
 */
export function resolveProductionImport(
  root: string,
  parent: string,
  specifier: string,
  context: ResolveHookContext,
  next: (
    specifier: string,
    context?: Partial<ResolveHookContext>,
  ) => ResolveFnOutput,
): ResolveFnOutput {
  try {
    return next(specifier, context);
  } catch (error) {
    const code: unknown = readErrorCode(error);
    if (
      (code !== "ERR_MODULE_NOT_FOUND" &&
        code !== "MODULE_NOT_FOUND" &&
        code !== "ERR_UNSUPPORTED_DIR_IMPORT") ||
      (!specifier.startsWith("./") && !specifier.startsWith("../")) ||
      path.extname(specifier) !== "" ||
      /[?#\\]/u.test(specifier)
    )
      throw error;
    const folder: string = realpathSync.native(path.dirname(parent));
    if (!isProductionCheckPathWithin(root, folder)) throw error;
    const index: string = `${specifier.replace(/\/$/u, "")}/index`;
    for (const candidate of [specifier, index].flatMap(
      (name: string): string[] =>
        ENDINGS.map((ending: string): string => name + ending),
    )) {
      const file: string = path.resolve(folder, candidate);
      if (
        isProductionCheckPathWithin(root, file) &&
        statSync(file, { throwIfNoEntry: false })?.isFile() === true &&
        isProductionCheckPathWithin(root, realpathSync.native(file))
      )
        return next(candidate, context);
    }
    throw error;
  }
}

/**
 * The endings an import may leave out: those the TypeScript compiler tries, in
 * its order, then the ones only Vite tries. The type check and the page
 * therefore find the same file as Node.
 *
 * @reference [TypeScript extensionless relative paths](https://www.typescriptlang.org/docs/handbook/modules/reference.html#extensionless-relative-paths)
 * @reference [Vite resolve.extensions](https://vite.dev/config/shared-options.html#resolve-extensions)
 */
const ENDINGS: readonly string[] = [
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mts",
  ".mjs",
];
