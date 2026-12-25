/**
 * Address below which Vite's development server answers for the files of a
 * folder outside its own root, relative to the server's origin.
 *
 * @param folder Absolute path of the folder.
 * @reference [Vite](https://vite.dev/config/server-options.html#server-fs-allow): /@fs/ serving for allowed folders outside the root
 */
export function formatPageFileBase(folder: string): string {
  const path: string = folder
    .replaceAll("\\", "/")
    .replace(/^\/+|\/+$/gu, "");
  return `/@fs/${encodeURI(path).replace(/[?#]/gu, encodeURIComponent)}/`;
}
