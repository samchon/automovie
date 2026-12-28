---
name: commands
description: Publishes production command results atomically and releases leases and processes on every exit path.
---

# Production commands

- Apply this atomic publication guard across every publication path. Stage each file in a private sibling of its destination. Compare names after NFC normalization and case folding. Refuse publication if the parent is linked or the destination changed since staging. Commit with one rename. Keep the previous result until the new result and report are installed.
- Share output across runs with a ticket naming the owning process. Reclaim it only after that process exits. Release it after the last output change.
- Install one shared interrupt handler for every production command. Turn the first SIGINT or SIGTERM into an abort, and leave a repeated signal to Node. The commit ends cancellation, so a later signal or cleanup failure leaves the delivery published.
- Release every lease on every exit path. Release the browser before its page server. Print the outcome only after release. If both operation and cleanup fail, report both with the operation's failure as the cause.
- Serialize child-process input before spawning so a serialization failure leaves no child. On abort, destroy its output pipes too, because a descendant that inherited one delays the close event.

## Verify

Cover [each exit path](../contracts/clauses.md#public-verification-on-unrelated-inputs), also cancellation after a partial write, concurrent publications and a failed output consumer.

CI runs on Linux. After changing renames, links, path comparison or process termination, run the affected unit tests on Windows too or report Windows as unverified. Use junctions for directory links there. Emit signal events directly because `process.kill` ends a Windows process without running its handlers.
