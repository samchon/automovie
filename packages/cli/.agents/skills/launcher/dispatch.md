# Dispatch a request

Handle only version, `create`, `add` and their part of help locally. The production's host declares and runs its commands and supplies their help.

Resolve the host from the production's `package.json` so a global launcher uses the production's SDK. Forward the original argument vector unchanged for production commands.

Load each command's modules only when it runs. Keep no state between calls.

## Host failures

Give setup instructions only when the host entry itself cannot be resolved. Rethrow every other failure to the launcher's error handler.

Change the launcher and host error formatters together. The launcher must work without the host.
