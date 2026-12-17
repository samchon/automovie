import type { Node, SourceFile } from "typescript/unstable/ast";

import { sdkRelativePath } from "./sdkRelativePath.ts";

/** Locate the declaration or reference after any leading comments. */
export function sdkSourceLocation(directory: string, node: Node): string {
  const file: SourceFile = node.getSourceFile();
  const line: number = file.getLineAndCharacterOfPosition(node.getStart()).line +
    1;
  return `${sdkRelativePath(directory, file.fileName)}:${line}`;
}
