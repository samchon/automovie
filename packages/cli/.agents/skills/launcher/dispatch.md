# Dispatch a request

Handle only version, `create`, `add` and their part of help locally. Leave production commands and their help to the production's host.

Resolve the host from the production's `package.json` even for a global launcher. Forward the original argument vector unchanged for production commands.

Load each command's modules only when it runs. Keep no state between calls.

## Host failures

Give setup instructions only when the host entry itself cannot be resolved. Rethrow every other failure to the launcher's error handler.

Follow the [host formatter rule](../../../../host/.agents/skills/commands/define.md) when changing error formatters. Keep the launcher usable without the host.
