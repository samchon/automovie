import { spawn, type ChildProcess } from "node:child_process";
import { createRequire } from "node:module";
import * as path from "node:path";

/** Run Vitest once in its own process, looking after it every second. */
export function runVitest(
  root: string,
  args: readonly string[],
  watch: () => void,
): Promise<number | null> {
  const vitest: string = path.join(
    path.dirname(
      createRequire(path.join(root, "package.json")).resolve(
        "vitest/package.json",
      ),
    ),
    "vitest.mjs",
  );
  return new Promise(
    (
      resolve: (code: number | null) => void,
      reject: (error: Error) => void,
    ): void => {
      const child: ChildProcess = spawn(
        process.execPath,
        [vitest, "run", "--config", "vitest.cases.config.ts", ...args],
        { cwd: root, stdio: "inherit" },
      );
      const timer: NodeJS.Timeout = setInterval(watch, 1000);
      child.once("error", (error: Error): void => {
        clearInterval(timer);
        reject(error);
      });
      child.once("close", (code: number | null): void => {
        clearInterval(timer);
        resolve(code);
      });
    },
  );
}
