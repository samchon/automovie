import { realpathSync, statSync } from "node:fs";
import type { ResolveHookSync } from "node:module";
import * as path from "node:path";

import { readErrorCode } from "../../file/internal/readErrorCode";
import { isProductionCheckPathWithin } from "./isProductionCheckPathWithin";

/* Resolve a native production import, including extensionless local TypeScript. */
export function resolveProductionImport(
  root: string,
  parent: string,
  specifier: string,
  context: Parameters<ResolveHookSync>[1],
  next: Parameters<ResolveHookSync>[2],
): ReturnType<ResolveHookSync> {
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
      /[?#\\]/u.test(specifier) ||
      !isProductionCheckPathWithin(root, parent)
    )
      throw error;
    for (const candidate of [
      `${specifier}.ts`,
      `${specifier.replace(/\/$/u, "")}/index.ts`,
    ]) {
      const file: string = path.resolve(path.dirname(parent), candidate);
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
