import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { renderScaffoldNextSteps } from "./renderScaffoldNextSteps";

describe("renderScaffoldNextSteps", () => {
  test("names the directory to work from for a workspace and a standalone production", () => {
    for (const kind of ["workspace", "production"] as const)
      assert.ok(
        renderScaffoldNextSteps("my films", kind).startsWith("\n\nNext (from my films):\n"),
      );
  });

  test("tells a new workspace to add its first production and a standalone production to author one", () => {
    const workspace: string = renderScaffoldNextSteps("w", "workspace");
    const production: string = renderScaffoldNextSteps("p", "production");
    assert.match(workspace, /pnpm automovie add shorts\/<name>/u);
    assert.doesNotMatch(production, /automovie add/u);
    assert.match(production, /Author the production/u);
  });

  test("installs a workspace production from the workspace root and reads its README in place", () => {
    const steps: string = renderScaffoldNextSteps("shorts/rain", "workspace-production");
    assert.ok(steps.startsWith("\n\nNext:\n"));
    assert.match(steps, /pnpm install at the workspace root/u);
    assert.match(steps, /README\.md in shorts\/rain/u);
  });
});
