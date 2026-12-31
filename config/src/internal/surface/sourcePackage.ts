import { sdkRelativePath } from "./sdkRelativePath.ts";

/** Name the package whose source or emitted tree holds a file, if one does. */
export function sourcePackage(root: string, file: string): string | undefined {
  return /^packages\/([^/]+)\/(?:src|lib)(?:\/|$)/u.exec(
    sdkRelativePath(root, file),
  )?.[1];
}
