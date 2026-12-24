---
name: commands
description: Publishes production command results atomically and releases leases and processes on every exit path.
---

# Production commands

## Publish a result

Stage every file in a private sibling of the destination and commit with one rename. Refuse a destination that changed since staging and a linked parent, and compare names after NFC normalization and case folding. On failure remove only this invocation's stage.

Claim an output shared between runs with a ticket that names the owning process, and reclaim it only when that process has exited. Release the ticket only after the last change to that output. Keep an earlier result until the new result and its report are both installed.

## Interrupt and release

Turn the first SIGINT or SIGTERM into an abort, and leave a repeated signal to Node's default termination. The commit ends cancellation, so a later signal or cleanup failure leaves the delivery published.

Release each lease on every exit path, a browser before the server of its page, and print the outcome only after release. When the operation and its cleanup both fail, report both, with the operation's failure as the cause.

## Drive a child process

Serialize the input before spawning, so that a failure there leaves no child. When a consumer of the child's output fails, stop the child and reject with that failure after it closes. On abort, destroy its output pipes too if it can start processes: a descendant that inherited a pipe delays the close event. Report the exit status with a bounded tail of the log.

## Verify

Cover each exit path: abort before the start, cancellation after a partial write, concurrent publications, linked parents, name collisions, a failing child, an exit during a write and a failed output consumer.

The CI jobs run on Linux. After changing renames, links, path comparison or process termination, also run the affected unit tests on Windows, or report Windows as unverified. Create directory links there as junctions. Emit a signal's event instead of sending the signal, because `process.kill` terminates a Windows process without running its handlers.
