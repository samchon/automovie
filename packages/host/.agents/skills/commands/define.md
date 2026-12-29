# Define a command

Declare each production command once in the [command table](../../../src/internal/command/HOST_COMMANDS.ts). Leave launch to the CLI and accept its original argument vector.

[Verify the command](verify.md) across productions. If one production fails, fix the general command or its dependency.

## Inputs

- Use only the supplied roots, requests, environments and installations. Isolate command state across calls.
- Read configuration as the production's tools do. Apply page requirements through Vite's API without changing the production's configuration.
- Declare tools and sibling packages needed only by specific commands as optional peers. Require them only when those commands run.
- State the source, unit and behavior at the limit for each timeout, byte limit and tolerance.
- Report missing inputs at their source. Preserve all available results and findings.

## Responsibilities

Manage browsers, encoders, files and artifact transfers in Host. Leave drawing to Render.

Supply [identity inputs](../reuse/identity.md) to the compiler. Let it decide identity, planning, admission and reuse.

Import the compiler SDK only from `@automovie/compiler`. Use it for film calculations without importing `@automovie/film` directly.

Leave verdicts, durations, staged sample decoding, frame-grid windows, world-frame conventions and cache key descriptions to their owners.

Implement a missing calculation in its owner's package for all productions or report it to that owner.
