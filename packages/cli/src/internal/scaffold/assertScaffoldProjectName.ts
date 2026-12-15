/** Admit one portable project directory name. */
export function assertScaffoldProjectName(name: string): string {
  const trimmed: string = name.trim();
  if (trimmed.length === 0) throw new Error("scaffold requires a project name");
  if (
    trimmed === "." ||
    trimmed === ".." ||
    trimmed.endsWith(".") ||
    /[<>:"/\\|?*\u0000-\u001f]/u.test(trimmed) ||
    /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/iu.test(trimmed)
  )
    throw new Error(
      `scaffold project name "${trimmed}" must be one portable directory segment`,
    );
  return trimmed;
}
