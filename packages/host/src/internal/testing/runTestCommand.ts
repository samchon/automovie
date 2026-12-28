import { AutoMovieHostTest } from "../../testing/AutoMovieHostTest";
import { selectProductionTestFiles } from "./selectProductionTestFiles";
export async function runTestCommand(
  root: string,
  args: readonly string[],
  write: (text: string) => void = (text: string): void => {
  process.stdout.write(text);
},
  error: (text: string) => void = (text: string): void => {
  process.stderr.write(text);
},
  signal?: AbortSignal,
): Promise<number> {
  const { executed, failures, elapsed }: AutoMovieHostTest.IReport =
    await AutoMovieHostTest.run(root, {
      select: (names: readonly string[]): Set<string> =>
        selectProductionTestFiles(args, names),
      observe: ({ name, failed, duration }: AutoMovieHostTest.IEntry): void =>
        write(
          `${failed ? "FAIL" : "PASS"} ${name} (${duration === null ? "import" : Math.round(duration) + " ms"})\n`,
        ),
      signal,
    });
  write(
    `${executed - failures.length}/${executed} passed in ${Math.round(elapsed)} ms\n`,
  );
  for (const failure of failures)
    error(`${failure.name}\n${describe(failure.error)}\n`);
  return failures.length === 0 ? 0 : 1;
}

function describe(error: unknown): string {
  return error instanceof Error
    ? (error.stack ?? error.message)
    : String(error);
}
