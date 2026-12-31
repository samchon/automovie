import fs from "node:fs";

/** Read each reached folder once while assembling one story. */
export function createDirectoryReader(): (folder: string) => fs.Dirent[] {
  const directories = new Map<string, fs.Dirent[]>();
  return (folder) => {
    let entries = directories.get(folder);
    if (entries === undefined) {
      entries = fs.readdirSync(folder, { withFileTypes: true });
      directories.set(folder, entries);
    }
    return entries;
  };
}
