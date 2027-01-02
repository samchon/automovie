# Staging passes

Return each pass's best value with its [findings](findings.md). Continue without discarding it, suppressing another statement or restarting staging on error.

Track [session dependencies](dependencies.md) per pass under Kinematics's [read and edit-reuse rules](../../../../kinematics/.agents/skills/compiler/reads.md). Invalidate spans and reports when phase boundaries change. Match reused proofs to staging revision, interval and cut sides.

## Continuation state

Bind the next staging to the state Kinematics [carries through cuts and sampling](../../../../kinematics/.agents/skills/compiler/joins.md). Track anchor identity, local offset, prior motion, join instant, cut side and structural rig identity as dependencies. Never substitute an uncomputed rest pose for a missing continuation.
