import path from "node:path";
import {
  isStringLiteralLikeNode,
  type SourceFile,
} from "typescript/unstable/ast";

import { sdkRelativePath } from "./sdkRelativePath.ts";
import { sdkSourceLocation } from "./sdkSourceLocation.ts";

/** Inspect actual module references, including dynamic imports and import types in tests. */
export function crossPackageImports(
  root: string,
  source: SourceFile,
): string[] {
  const errors: string[] = [];
  const owner: string | undefined = packageName(root, source.fileName);
  for (const node of source.imports) {
    if (!isStringLiteralLikeNode(node) || !node.text.startsWith(".")) continue;
    const target: string = path.resolve(
      path.dirname(source.fileName),
      node.text,
    );
    const other: string | undefined = packageName(root, target);
    if (other && other !== owner)
      errors.push(`${sdkSourceLocation(root, node)} imports ${node.text}`);
  }
  return errors;
}

function packageName(root: string, file: string): string | undefined {
  return /^packages\/([^/]+)\/src(?:\/|$)/u.exec(
    sdkRelativePath(root, file),
  )?.[1];
}
