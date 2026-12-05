import { type IAutoMovieTemplateScaffoldProps } from "@automovie/template";

/** Describe how to use the installed scaffold. */
export function renderScaffoldNextSteps(
  directory: string,
  kind: IAutoMovieTemplateScaffoldProps["kind"],
): string {
  if (kind === "workspace")
    return (
      `\n\nNext (from ${directory}):\n` +
      `  1. Read README.md and AGENTS.md. The workspace has no production yet.\n` +
      `  2. Run pnpm install.\n` +
      `  3. Add a production with pnpm automovie add shorts/<name> or series/<name>, then pnpm install again.\n`
    );
  if (kind === "workspace-production")
    return (
      `\n\nNext:\n` +
      `  1. Run pnpm install at the workspace root to link the production.\n` +
      `  2. Read README.md in ${directory} and the workspace AGENTS.md. This is an empty harness.\n` +
      `  3. Author the production in TypeScript under src with the public AutoMovie package APIs.\n` +
      `  4. Run pnpm run lint and pnpm run evidence there.\n`
    );
  return (
    `\n\nNext (from ${directory}):\n` +
    `  1. Read README.md and AGENTS.md. This is an empty harness.\n` +
    `  2. Run pnpm install.\n` +
    `  3. Author the production in TypeScript under src with the public AutoMovie package APIs.\n` +
    `  4. Run pnpm run lint for source and pnpm run evidence for checklist answers.\n`
  );
}
