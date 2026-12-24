/**
 * Address below which Vite's development server answers for the files of a
 * folder outside its own root, relative to the server's origin.
 *
 * @param folder Absolute path of the folder.
 * @reference Vite, "Static Asset Handling" and `server.fs`: `/@fs/` followed by
 *   the absolute path of a file, for folders `server.fs.allow` admits.
 */
export function formatPageFileBase(folder: string): string {
  const path: string = folder
    .replaceAll("\\", "/")
    .replace(/^\/+|\/+$/gu, "");
  return `/@fs/${encodeURI(path).replace(/[?#]/gu, encodeURIComponent)}/`;
}
