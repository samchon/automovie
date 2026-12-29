---
name: commands
description: Publishes production command results atomically and releases leases and processes on every exit path.
---

# Production commands

The CLI launches commands. Host manages browsers, encoders, files and artifact transfers. Render draws the frames. The compiler decides identity, planning, admission and reuse.

## Define a command

- Use only supplied roots, requests, environments and installations. Never let module state change a later call. Report missing inputs at their source and preserve all available results and findings.
- Give each timeout, byte limit and tolerance its source, unit and behavior at the limit.
- Declare each general command once in the [command table](../../../src/internal/command/HOST_COMMANDS.ts). When one production fails, repair the general command or its dependency.
- Accept the launcher's original argument vector and preserve [production configuration](../../../../cli/.agents/skills/scaffold/SKILL.md#what-a-production-owns).
- Declare each tool or sibling package a command uses as an optional peer. Require it only when the command runs.
- Import the compiler SDK only from `@automovie/compiler`. Use it for film calculations without importing `@automovie/film` directly.
- Leave verdicts, durations, staged sample decoding, frame-grid windows, world-frame conventions and cache-key descriptions to the compiler or their owning packages. Add a missing calculation in general form at its owner or report it there.

## Publish and release

- Apply this atomic publication guard across every publication path. Stage each file in a private sibling of its destination. Compare names after NFC normalization and case folding. Refuse publication if the parent is linked or the destination changed since staging. Commit with one rename. Keep the previous result until the new result and report are installed.
- Share output across runs with a ticket naming the owning process. Reclaim it only after that process exits. Release it after the last output change.
- Install one shared interrupt handler for every production command. Turn the first SIGINT or SIGTERM into an abort, and leave a repeated signal to Node. The commit ends cancellation, so a later signal or cleanup failure leaves the delivery published.
- Release every lease on every exit path. Release the browser before its page server. Print the outcome only after release. If both operation and cleanup fail, report both with the operation's failure as the cause.
- Serialize child-process input before spawning so a serialization failure leaves no child. On abort, destroy its output pipes too, because a descendant that inherited one delays the close event.

## Verify

After changing the executable entry or its `./executable` export, also run the launcher's [host loading test](../../../../cli/src/internal/command/loadProductionHost.test.ts).

Through the public API, vary productions, files and sizes. Cover each exit path, including refusal, failed cleanup, cancellation after a partial write, concurrent publications and a failed output consumer.

CI runs on Linux. After changing renames, links, path comparison or process termination, run the affected unit tests on Windows too or report Windows as unverified. Use junctions for directory links there. Emit signal events directly because `process.kill` ends a Windows process without running its handlers.
