import { sdkRelativePath } from "./sdkRelativePath.ts";

/** Name the package whose sources hold a file, if one does. */
export function sourcePackage(root: string, file: string): string | undefined {
  return /^packages\/([^/]+)\/src(?:\/|$)/u.exec(
    sdkRelativePath(root, file),
  )?.[1];
}
