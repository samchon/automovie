/** Resolve a defining module, original public operation and direct caller. */
export function describeCommonCall([folder, name, method, original, caller]: readonly [string, string, string, string, string]) {
  const layer = folder.split("/")[0]!;
  const exportName = "AutoMovieArchetype" + name;
  const module = folder + "/" + exportName + ".ts";
  const [previous, operation] = original.split(".");
  const sibling = "AutoMovieArchetype" + previous;
  return {
    layer, module, exportName, method,
    owner: module + "#" + exportName + "." + method,
    original: folder + "/" + sibling + ".ts#" + sibling + "." + operation,
    caller: "internal/" + layer + "/" + caller + ".ts",
  };
}
