import * as path from "node:path";

/**
 * Guess whose syntax a person will paste a command into: the shell that
 * started this process where the system tells it, else the one its terminal
 * opens with.
 *
 * `SHELL` names the shell on POSIX systems and in the POSIX shells of Windows.
 * Windows itself does not tell whether PowerShell or the Command Prompt started
 * a process, and its terminal opens with PowerShell.
 *
 * @param env The process's environment.
 * @param platform The process's platform.
 * @returns The inspector's name of the shell.
 */
export function readTerminalShell(
  env: Readonly<Record<string, string | undefined>>,
  platform: NodeJS.Platform,
): "posix" | "fish" | "powershell" {
  if (env.SHELL === undefined || env.SHELL === "")
    return platform === "win32" ? "powershell" : "posix";
  // The Windows form reads both separators.
  const name: string = path.win32
    .basename(env.SHELL)
    .toLowerCase()
    .replace(/\.exe$/u, "");
  return name === "fish"
    ? "fish"
    : name === "pwsh" || name === "powershell"
      ? "powershell"
      : "posix";
}
