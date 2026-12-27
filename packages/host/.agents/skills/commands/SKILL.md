---
name: commands
description: Publishes production command results atomically and releases leases and processes on every exit path.
---

# Production commands

- Stage every published file in a private sibling of the destination and commit with one rename. Refuse a destination that changed since staging and a linked parent, and compare names after NFC normalization and case folding. Keep an earlier result until both the new one and its report are installed.
- Share an output between runs by a ticket that names the owning process. Reclaim it only when that process has exited, and release it after the last change to the output.
- Turn the first SIGINT or SIGTERM into an abort, and leave a repeated signal to Node. The commit ends cancellation, so a later signal or cleanup failure leaves the delivery published.
- Release each lease on every exit path, a browser before the server of its page, and print the outcome only after release. When the operation and its cleanup both fail, report both, with the operation's failure as the cause.
- Serialize child-process input before spawning so a serialization failure leaves no child. On abort, destroy its output pipes too, because a descendant that inherited one delays the close event.

## Verify

Cover [each exit path](../contracts/clauses.md#public-verification-on-unrelated-inputs), also cancellation after a partial write, concurrent publications and a failed output consumer.

CI runs on Linux. After changing renames, links, path comparison or process termination, also run the affected unit tests on Windows, or report it as unverified. Create directory links there as junctions. Emit a signal's event instead of sending it, because `process.kill` ends a Windows process without running its handlers.
