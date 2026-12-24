/**
 * Identify the paths of AutoMovie's instructions, which an installer brings to
 * its version while nobody has changed them.
 */
export function isScaffoldInstruction(relative: string): boolean {
  return relative === "AGENTS.md" || relative.startsWith(".agents/");
}
