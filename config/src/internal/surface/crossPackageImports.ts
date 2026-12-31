import path from "node:path";
import { isStringLiteralLikeNode, type SourceFile } from "typescript/ast";

import { declarationPeer } from "../workspace/declarationPeer.ts";
import { sdkRelativePath } from "./sdkRelativePath.ts";
import { sdkSourceLocation } from "./sdkSourceLocation.ts";
import { sourcePackage } from "./sourcePackage.ts";

/** Inspect actual module references, including dynamic imports and import types in tests. */
export function crossPackageImports(
  root: string,
  source: SourceFile,
): string[] {
  const errors: string[] = [];
  const owner: string | undefined = sourcePackage(root, source.fileName);
  const peer: string | undefined = owner && declarationPeer(owner);
  for (const node of source.imports) {
    if (!isStringLiteralLikeNode(node)) continue;
    if (
      /^(@automovie\/[^/]+|automovie)\/(src|lib)(\/|$)/u.test(node.text) ||
      (peer && (node.text === `@automovie/${peer}` || node.text.startsWith(`@automovie/${peer}/`)))
    )
      errors.push(`${sdkSourceLocation(root, node)} imports ${node.text}`);
    if (!node.text.startsWith(".")) continue;
    const target: string = path.resolve(
      path.dirname(source.fileName),
      node.text,
    );
    const other: string | undefined = sourcePackage(root, target);
    if ((other && other !== owner) ||
      (peer && sdkRelativePath(root, target).split("/").slice(0, 2).join("/") === `packages/${peer}`))
      errors.push(`${sdkSourceLocation(root, node)} imports ${node.text}`);
  }
  return errors;
}
