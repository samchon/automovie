import type { TestModule, TestSuite } from "vitest/node";

import type { IUnitRow } from "./IUnitRow";
import { heapOf } from "./heapOf.ts";
import { relativeFile } from "./relativeFile.ts";
import { translateState } from "./translateState.ts";

/** Write an ended test file as a ledger line. */
export function createModuleRow(module: TestModule): IUnitRow {
  const root: string = module.project.config.root;
  const state = translateState(module.state());
  const failures: string[] = [];
  // Vitest attaches collection and shared hook errors to their owner. A
  // failed child changes its parent's state but does not add a parent error.
  function collect(owner: TestModule | TestSuite, prefix: string): void {
    for (const error of owner.errors()) {
      const frame = error.stacks?.find(({ file }) => file === module.moduleId) ?? error.stacks?.[0];
      const site = frame ?? owner.location;
      const location = site
        ? ` at ${relativeFile(root, frame?.file ?? module.moduleId)}:${site.line}:${site.column}`
        : "";
      // Keep the mapped position and headline without copying the raw stack,
      // assertion payloads or other properties of the thrown value.
      const headline = typeof error.message === "string"
        ? error.message.trim().split(/[\r\n]/u, 1)[0]
        : "No error message";
      const name = typeof error.name === "string" ? error.name : "Error";
      failures.push(`${prefix}${name}: ${headline}${location}`.replace(/[\r\n]/gu, " ").replaceAll("##[", "## ["));
    }
  }
  if (state === "failed") {
    collect(module, "");
    for (const suite of module.children.allSuites()) collect(suite, `${suite.fullName}: `);
  }
  return {
    file: relativeFile(root, module.moduleId),
    state,
    ...(failures.length > 0 && { reason: failures.join("\n") }),
    ms: module.diagnostic().duration,
    ...heapOf(module.meta()),
  };
}
