import type { InstalledFileHash } from "../file/InstalledFileHash";
import { createInstalledFileHash } from "../file/createInstalledFileHash";
import { hashText } from "../file/hashText";
import { hashPackageFiles } from "../production/imports/hashPackageFiles";
import type { IMotionTakeDigests } from "./IMotionTakeDigests";

/**
 * Measure files and packages for one command, each package folder once.
 *
 * The next command takes new ones, so it sees what was installed since.
 */
export function createMotionTakeDigests(): IMotionTakeDigests {
  const file: InstalledFileHash = createInstalledFileHash();
  const folders: Map<string, Promise<string>> = new Map();
  return {
    file,
    folder: (folder: string): Promise<string> => {
      let digest: Promise<string> | undefined = folders.get(folder);
      if (digest === undefined) {
        digest = hashPackageFiles(folder, "", file).then(
          (rows: readonly (readonly [string, string | null])[]): string =>
            hashText(JSON.stringify(rows)),
        );
        folders.set(folder, digest);
      }
      return digest;
    },
  };
}
