import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readTerminalShell } from "./readTerminalShell";

describe("readTerminalShell", () => {
  test("reads the shell the environment names on any system", () => {
    assert.equal(readTerminalShell({ SHELL: "/bin/zsh" }, "darwin"), "posix");
    assert.equal(readTerminalShell({ SHELL: "/usr/bin/fish" }, "linux"), "fish");
    assert.equal(readTerminalShell({ SHELL: "/usr/bin/pwsh" }, "linux"), "powershell");
    assert.equal(readTerminalShell({ SHELL: "C:\\Git\\usr\\bin\\bash.exe" }, "win32"), "posix");
  });

  test("falls back to the shell the system's terminal opens with", () => {
    assert.equal(readTerminalShell({}, "win32"), "powershell");
    assert.equal(readTerminalShell({ SHELL: "" }, "linux"), "posix");
  });
});
