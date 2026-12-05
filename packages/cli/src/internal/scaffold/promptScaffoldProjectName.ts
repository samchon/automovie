import * as readline from "node:readline/promises";
import { AutoMovieCliScaffold } from "../../scaffold/AutoMovieCliScaffold";

/** Ask for a project name on an interactive terminal. */
export async function promptScaffoldProjectName(): Promise<string> {
  if (process.stdin.isTTY !== true || process.stdout.isTTY !== true)
    return AutoMovieCliScaffold.DEFAULT_PROJECT_NAME;
  const terminal: readline.Interface = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    const answer: string = await terminal.question(
      `Project name (${AutoMovieCliScaffold.DEFAULT_PROJECT_NAME}): `,
    );
    return answer.trim() === ""
      ? AutoMovieCliScaffold.DEFAULT_PROJECT_NAME
      : answer;
  } finally {
    terminal.close();
  }
}
