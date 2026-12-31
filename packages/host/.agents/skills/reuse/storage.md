# Store and restore results

Write an entry in place only if the reader treats an incomplete write as a cache miss. Otherwise use [atomic publication](../commands/publish.md).

When resuming from a checkpoint, report and preserve damaged files in the user's directory. Redraw affected frames and reuse intact ones only if their [inputs match](identity.md).

Open saved takes with current inputs. Name each changed input in a warning.
