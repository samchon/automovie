# Staging passes

Return each pass's best value with its [findings](findings.md) and continue with that value. Never discard it, suppress another statement or restart staging on error.

Track [session dependencies](dependencies.md) for each pass. Request only the pieces Kinematics needs at the queried instant and cut side. Request the complete motion once when required. Invalidate spans and reports that depend on changed phase boundaries. Match reused proofs to the staging revision, interval and cut sides.

## Continuation state

Bind the next staging to the state Kinematics [carries through cuts and sampling](../../../../kinematics/.agents/skills/compiler/joins.md). Track the prior motion, join instant, cut side and structural rig identity as dependencies. Never replace a missing continuation with an uncomputed rest pose.
