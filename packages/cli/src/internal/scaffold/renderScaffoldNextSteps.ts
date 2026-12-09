import { type IAutoMovieTemplateScaffoldProps } from "@automovie/template";

const GUIDE: string = "https://automovie.dev/docs/first-film/";

/** Describe how to use the installed scaffold. */
export function renderScaffoldNextSteps(
  directory: string,
  kind: IAutoMovieTemplateScaffoldProps["kind"],
): string {
  if (kind === "workspace")
    return (
      `\n\nNext (from ${directory}):\n` +
      `  1. Run pnpm install, then git init.\n` +
      `  2. Add a film with pnpm automovie add shorts/<name> or series/<name>, then run pnpm install again.\n` +
      `  3. Open this folder in your coding agent and tell it the film you want.\n` +
      `\nThe guide: ${GUIDE}\n`
    );
  if (kind === "workspace-production")
    return (
      `\n\nNext:\n` +
      `  1. Run pnpm install at the workspace root to link the production.\n` +
      `  2. Run pnpm run dev in ${directory} and open the address it prints to play its films.\n` +
      `  3. Tell your coding agent, opened at the workspace root, the film you want in ${directory}.\n` +
      `\nThe guide: ${GUIDE}\n`
    );
  return (
    `\n\nNext (from ${directory}):\n` +
    `  1. Run pnpm install, then git init.\n` +
    `  2. Run pnpm run dev and open the address it prints to play the films; a new production has only starter.\n` +
    `  3. Open this folder in your coding agent and tell it the film you want.\n` +
    `\nThe guide: ${GUIDE}\n`
  );
}
