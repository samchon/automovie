---
name: launcher
description: Routes production commands to the installed host and distinguishes setup errors from command failures.
---

# Launcher

Handle only version, `create`, `add` and their part of help locally. The production's host declares and runs its commands.

- Resolve the host from the production's `package.json` so a global launcher respects the production's SDK version.
- Forward the original argument vector unchanged. Load a command's modules only when it runs.
- Give setup instructions only when the host entry itself cannot be resolved. Rethrow every other failure.
- Change both copies of the error formatter together. The launcher ships without the host.
- For identical arguments, working directories and files, issue identical requests and return identical output and exit status. Keep no state between calls.
- Validate arguments, names, folders and settings before writing. Identify the failing input and exit with failure. Write only to the target and its workspace file. Report completed changes.

Test the public API or installed executable with different hosts, missing hosts, layout changes and refusals. Verify paths and renames on Windows too or report them unverified.
