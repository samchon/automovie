# Track staging reads

Trace demand through holders, anchors and partners before preparing inputs. Skip only bodies, spans and outputs unused by results and checks.

Mark uncomputed states explicitly. For a confirmed miss, skip reads needed only for a hit.

Treat a known trajectory as a one-way input. Couple only bodies and spans that constrain each other.

Share a pose across probes when body, motion, time, cut side, carrier, corrections and requested rates agree.

Write the complete motion once at the end of staging when requested. For a point query, write only the pieces needed at the requested instant and cut side.

## Reuse after edits

After an edit or correction, recompute only [affected pieces](../../../../../.agents/skills/optimization/reuse.md#change-an-input) and their invalidated dependents. Reuse unaffected curves and reports.

Track the phase boundaries each calculation reads. After a contact edit, account for changes to other bodies' attachment and rate-limit intervals even if their statements and times stay fixed.

Pass valid proofs directly to reports. Match each proof to the staging revision, interval and cut sides.
