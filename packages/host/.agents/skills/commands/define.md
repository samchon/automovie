# Define a command

Keep every command, flag and path general across productions. Never add one for a single production or name a production, action, body or kind of object in the call path.

Declare each production command once in the [command table](../../../src/internal/command/HOST_COMMANDS.ts). Leave launch to the CLI and accept its original argument vector. Change host and launcher error formatters together.

Update help, scaffold scripts and affected production callers with each command change. Check [installed guidance placement](../../../../cli/.agents/skills/guidance/placement.md) when instruction updates are authorized. [Verify the command](verify.md) across productions.

## Inputs

- Use only the supplied roots, requests, environments and installations. Keep no module state across calls.
- Respect [production configuration](../../../../cli/.agents/skills/scaffold/ownership.md).
- Declare tools and sibling packages needed only by specific commands as optional peers. Require them only when those commands run.
- State the source, unit and behavior at the limit for each constant, timeout, byte limit and tolerance.
- Report missing inputs at their source.

## Responsibilities

Publish the SDK's animation curves, attachment events and findings. Never generate replacement motion in a command or archive writer. Report unsupported targets without starting a simulator.

- Supply [identity inputs](../reuse/identity.md) to the compiler. Leave query planning, admission, cache identity and reuse to the SDK and take and delivery admission to Film.
- Import the compiler SDK only from `@automovie/compiler`. Route film calculations through it without importing `@automovie/film` directly.
- Leave verdicts, durations, staged sample decoding, frame-grid windows, world-frame conventions and cache key descriptions to their owners.

Resolve missing calculations through the [SDK handoff](../../../../compiler/.agents/skills/mission/ownership.md#missing-capabilities). Return and verify results and findings through each affected command.
