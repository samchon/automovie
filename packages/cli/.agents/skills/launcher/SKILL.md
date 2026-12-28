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

Check dispatch through the [public API or installed executable](../contracts/clauses.md#public-verification-on-unrelated-layouts) with different production hosts and with the host missing.
