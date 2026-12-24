/**
 * Refuse a name that cannot be a folder on every system. Windows reserves
 * characters and device names and drops a trailing dot or space (Microsoft,
 * "Naming Files, Paths, and Namespaces"). A slash separates nested folders.
 *
 * @param label What the name belongs to, for the refusal.
 */
export function assertFolderName(name: string, label: string): void {
  for (const part of name.split("/"))
    if (
      part === "" ||
      /[<>:"\\|?*\u0000-\u001f]|[. ]$/u.test(part) ||
      /^(?:con|prn|aux|nul|com[1-9\u00b9\u00b2\u00b3]|lpt[1-9\u00b9\u00b2\u00b3])(?:\.|$)/iu.test(part)
    )
      throw new Error(
        `${label} ${JSON.stringify(name)} cannot name a folder. Give the output folder with --out, or rename it.`,
      );
}
