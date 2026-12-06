import { readScaffoldAddArguments } from "../scaffold/readScaffoldAddArguments";
import { readScaffoldCreateArguments } from "../scaffold/readScaffoldCreateArguments";
import type { AutoMovieCommand } from "../../command/AutoMovieCommand";

/** Route command tokens to their declared CLI input form. */
export function readCliArguments(
  args: readonly string[],
): AutoMovieCommand {
  if (args.length === 0) return { command: "help" };
  const [command, ...rest]: readonly string[] = args;
  if (command === "-h" || command === "--help")
    return standalone(command, rest, { command: "help" });
  if (command === "-v" || command === "--version")
    return standalone(command, rest, { command: "version" });
  if (command === "create")
    return readScaffoldCreateArguments(rest);
  if (command === "add") return readScaffoldAddArguments(rest);
  if (command === "capture") return { command: "capture", args: [...rest] };
  if (command === "inspect") return { command: "inspect", args: [...rest] };
  if (command === "render") return { command: "render", args: [...rest] };
  if (command === "review") return { command: "review", args: [...rest] };
  if (command === "check") return { command: "check", args: [...rest] };
  if (command === "physics") return { command: "physics", args: [...rest] };
  if (command === "candidate") return { command: "candidate", args: [...rest] };
  if (command === "test") return { command: "test", args: [...rest] };
  if (command === "build") return { command: "build", args: [...rest] };
  if (command === "motion-take")
    return { command: "motion-take", args: [...rest] };
  throw new Error(
    `Unknown command ${JSON.stringify(command)}. See automovie --help.`,
  );
}

/**
 * Admit a standalone flag only when no other argument follows it.
 */
function standalone(
  flag: string,
  rest: readonly string[],
  request: AutoMovieCommand,
): AutoMovieCommand {
  if (rest.length !== 0) throw new Error(`${flag} must be the only argument.`);
  return request;
}
