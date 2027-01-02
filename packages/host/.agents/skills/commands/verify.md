# Verify a command

Vary productions, files and sizes through the public API.

Cover every exit path, including refusal, cleanup failure, cancellation after a partial write and a failed output consumer.

For concurrent publications, check that only the ticket owner can replace shared output. For exclusive creation, verify that a competing writer cannot overwrite the first result.

After changing the command entry or how `@automovie/host` exports `run`, also run the CLI's [Host loading test](../../../../cli/src/internal/command/loadProductionHost.test.ts).

## Windows

After changing renames, links, path comparisons or process termination, run the affected unit tests on Windows too or report Windows as unverified.

Use junctions for directory links.

Simulate signals directly. Never use `process.kill` to exercise Windows signal handlers. In a shared test process, invoke only the command's listener.
