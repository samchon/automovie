---
name: commands
description: Publishes production command results atomically and releases leases and processes on every exit path.
---

# Production commands

## Publish a result

Stage every file in a private sibling of the destination and commit with one rename. A process killed before the rename leaves an unreferenced stage, never a partial destination.

- Create each staged file exclusively.
- Resolve the destination before staging and again before the rename. Refuse if it changed.
- Resolve parents through real paths and refuse linked or non-directory parents.
- Compare names after NFC normalization and case folding. The target file system can treat differing names as one file.
- On failure remove only this invocation's stage.

A file rename replaces an existing file. Publish a file that must be new by hard-linking its closed stage to the destination, then unlink the stage.

Claim an output shared between runs with a ticket that names the owning process. Reclaim it only when the operating system reports that the owner has exited. Bound the retries against a concurrent claimant.

To replace an earlier result, keep it until the new result and its report are both installed. Restore it if the report cannot be installed.

## Interrupt and release

Turn the first SIGINT or SIGTERM into an abort. Leave a repeated signal to Node's default termination. Check the signal between phases after letting pending signal callbacks run. Remove the handlers when the command ends.

The commit ends cancellation. A later signal or cleanup failure leaves the delivery published. Report the cleanup failure with the result.

Release each lease before returning, on success and on failure. Close a browser before the server of its page. Release an output's ticket after the last file change on that output. When the operation and its cleanup both fail, report both, with the operation's failure as the cause. Print the outcome only after release.

## Drive a child process

Serialize the input before spawning, so a serialization failure leaves no child.

Resolve a streamed write only after its callback and any required drain. Ignore stdin errors after an early exit, and report the exit status with a bounded tail of the log.

When a consumer of the child's output fails, stop the child and reject with that failure after it closes. On abort or timeout, destroy stdin, stop the child and wait for it to close. Destroy its output pipes too if it can start processes: a descendant that inherited a pipe delays the close event.

## Verify

Use real files in an isolated tree. Cover each exit path:

- A pre-aborted call reads no payload and touches no destination.
- Cancellation after a partial write leaves no destination and removes only the stage.
- Concurrent publications leave one complete tree with the original bytes and refuse an overwrite.
- Linked parents and case or normalization collisions are refused.

For a child process, cover success, a failing status, abort without a hang, an exit during a write and a failed output consumer. In unit tests, run `process.execPath` with a short inline script in place of the encoder. Leave the real encoder and browser to E2E scenarios.

The CI jobs run on Linux. After changing renames, links, path comparison or process termination, also run the affected unit tests on Windows, or report Windows as unverified. Create directory links there as junctions. Emit a signal's event instead of sending the signal, because `process.kill` terminates a Windows process without running its handlers.
