import type { AutoMovieCommand } from "./AutoMovieCommand";
import { readCliArguments } from "../internal/command/readCliArguments";
import { runCliCommand } from "../internal/command/runCliCommand";

/** Parse and run the installed `automovie` command. */
export namespace AutoMovieCliCommand {
  /**
   * Parse command tokens after the executable and script.
   *
   * An empty list requests help. Help and version flags must stand alone.
   * `create` accepts one directory and `add` accepts one `shorts/` or
   * `series/` target. Options may precede or follow the target and may occur
   * once each. A name must be nonblank and cannot start with `-`.
   *
   * The scaffold validates the chosen name during execution. Production
   * commands receive the remaining tokens in order.
   *
   * @throws For an unknown command, excess standalone flags or invalid
   * scaffold arguments.
   */
  export function readArguments(
    args: readonly string[],
  ): AutoMovieCommand {
    return readCliArguments(args);
  }

  /**
   * Dispatch a complete process argument vector and report its exit status.
   *
   * Create and add resolve their targets from the working directory. A failed
   * write can leave earlier files and catalog changes in place. With
   * `--force`, only shipped instructions replace existing files.
   *
   * Returns 0 on success and 1 on a reported command failure. A reporting
   * failure rejects the promise.
   */
  export async function run(argv: readonly string[]): Promise<number> {
    return runCliCommand(argv, __dirname);
  }
}
