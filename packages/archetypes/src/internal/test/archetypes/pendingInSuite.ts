import type { RunnerTestCase, RunnerTestSuite } from "vitest";

type Case = Pick<RunnerTestCase, "mode" | "type" | "result">;
interface ISuite extends Pick<RunnerTestSuite, "mode" | "type"> {
  readonly tasks: readonly (Case | ISuite)[];
}

/** Does a serial file still have a runnable test after this completion? */
export function pendingInSuite(file: ISuite): (finished: Case) => boolean {
  // Keep one position per open suite. A later test may finish before the
  // first pending one, so an index of how many tests finished is insufficient.
  const stack = [{ tasks: file.tasks, index: 0 }];
  return (finished) => {
    while (stack.length > 0) {
      const frame = stack[stack.length - 1]!;
      const task = frame.tasks[frame.index];
      if (task === undefined) {
        stack.pop();
        continue;
      }
      if (task.mode !== "skip" && task.mode !== "todo") {
        if (task.type === "suite") stack.push({ tasks: task.tasks, index: 0 });
        else if (task !== finished && task.result === undefined) return true;
      }
      frame.index++;
    }
    return false;
  };
}
