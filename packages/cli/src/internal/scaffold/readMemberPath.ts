import * as path from "node:path";

import { isPortableSegment } from "./isPortableSegment";

/**
 * Read a typed folder as a path inside the workspace.
 *
 * @param root The absolute workspace root.
 * @param directory The folder as typed, absolute or relative to the root.
 * @returns The path from the root, with forward slashes.
 * @throws When the folder is the root or outside it, or a file system refuses
 *   one of its names.
 */
export function readMemberPath(root: string, directory: string): string {
  const relative: string = path.relative(root, path.resolve(root, directory));
  const segments: string[] = relative.split(path.sep);
  if (relative === "" || path.isAbsolute(relative) || segments[0] === "..")
    throw new Error(
      `add needs a folder inside the workspace ${root}; received ${JSON.stringify(directory)}.`,
    );
  const refused: string | undefined = segments.find(
    (segment: string): boolean => !isPortableSegment(segment),
  );
  if (refused !== undefined)
    throw new Error(
      `add cannot create ${JSON.stringify(refused)}: not every file system accepts that folder name.`,
    );
  return segments.join("/");
}
