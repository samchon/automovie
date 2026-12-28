import { afterAll, onTestFinished, type RunnerTestCase, TestRunner } from "vitest";

import { pendingInSuite } from "./pendingInSuite";

/**
 * Keep one bounded session per serial file, including suites collected
 * under isolate: false. A session started at collection uses afterAll.
 */
export function suiteCompiler<T extends { close(): void }>(open: () => T): {
  readonly active: () => T;
  readonly close: () => void;
} {
  let session: T | undefined;
  let owner: RunnerTestCase["file"] | undefined;
  let pending: ReturnType<typeof pendingInSuite> | undefined;
  let last: RunnerTestCase | undefined;
  let collected = false;

  function close(): void {
    session?.close();
    session = undefined;
    owner = undefined;
    pending = undefined;
    last = undefined;
    collected = false;
  }

  function active(): T {
    const current = TestRunner.getCurrentTest();
    const file = current?.file;
    if (owner !== undefined && (!current || (file !== undefined && file !== owner))) close();
    if (!session) {
      if (!current) {
        afterAll(close);
        collected = true;
      }
      session = open();
    }
    owner ??= file;
    if (!collected && current && file && last !== current) {
      last = current;
      onTestFinished(() => {
        if (owner !== file) return;
        pending ??= pendingInSuite(file);
        if (!pending(current)) close();
      });
    }
    return session;
  }

  return { active, close };
}
