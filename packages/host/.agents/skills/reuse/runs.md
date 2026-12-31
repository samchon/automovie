# Share runs

Open one compiler database per host.

Share a run only across requests with the same [input identity](identity.md). Allow a forced replacement to join another replacement only. Never join it to a request that could return the stored entry.

Keep shared runs alive when a client disconnects. On host shutdown, cancel them and wait for them to settle.
