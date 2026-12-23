import { runNamedProgram } from "#config/internal/bundle/runNamedProgram";

/**
 * Runs the TypeScript program that the first argument of this process names,
 * for the package in the working directory.
 *
 * The program reads its own arguments from `process.argv` as if Node ran it
 * directly.
 */
export async function runProgram(): Promise<void> {
  await runNamedProgram();
}
