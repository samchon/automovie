import type { IAutoMovieCommand } from "../../command/IAutoMovieCommand";
import { readScaffoldAddArguments } from "../scaffold/readScaffoldAddArguments";
import { readScaffoldCreateArguments } from "../scaffold/readScaffoldCreateArguments";

/**
 * Read a request the launcher runs itself, or keep it for the production's
 * host.
 *
 * @reference git `git.c` at master, `run_argv`: a word that names no builtin
 *   goes unread to an external command. Here the external command is the
 *   production's host, and it also answers for words nobody knows.
 */
export function readCliArguments(args: readonly string[]): IAutoMovieCommand {
  const [command, ...rest]: readonly string[] = args;
  if (command === undefined) return { command: "help" };
  if (asksHelp(command)) return standalone(command, rest, { command: "help" });
  if (command === "-v" || command === "--version")
    return standalone(command, rest, { command: "version" });
  if (command !== "create" && command !== "add")
    return { command: "production", args: [...args] };
  if (rest.length === 1 && asksHelp(rest[0]!)) return { command: "help" };
  return command === "create"
    ? readScaffoldCreateArguments(rest)
    : readScaffoldAddArguments(rest);
}

/** Whether a token is a help flag. */
function asksHelp(token: string): boolean {
  return token === "-h" || token === "--help";
}

/**
 * Admit a standalone flag only when no other argument follows it.
 */
function standalone(
  flag: string,
  rest: readonly string[],
  request: IAutoMovieCommand,
): IAutoMovieCommand {
  if (rest.length !== 0) throw new Error(`${flag} must be the only argument.`);
  return request;
}
