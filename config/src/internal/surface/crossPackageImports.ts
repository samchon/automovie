import path from "node:path";
import { isStringLiteralLikeNode, type SourceFile } from "typescript/ast";

import { sdkSourceLocation } from "./sdkSourceLocation.ts";
import { sourcePackage } from "./sourcePackage.ts";

/** Inspect actual module references, including dynamic imports and import types in tests. */
export function crossPackageImports(
  root: string,
  source: SourceFile,
): string[] {
  const errors: string[] = [];
  const owner: string | undefined = sourcePackage(root, source.fileName);
  for (const node of source.imports) {
    if (!isStringLiteralLikeNode(node) || !node.text.startsWith(".")) continue;
    const target: string = path.resolve(
      path.dirname(source.fileName),
      node.text,
    );
    const other: string | undefined = sourcePackage(root, target);
    if (other && other !== owner)
      errors.push(`${sdkSourceLocation(root, node)} imports ${node.text}`);
  }
  return errors;
}
