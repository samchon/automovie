# Staging passes

Return each pass's best value with its [findings](findings.md) and continue with that value. An error must never discard the value, suppress another statement or restart staging.

- After an edit, repeat folding, checks and measurements only for pieces that read a [changed input](dependencies.md) and their affected dependents.
- Reuse a span's report while its inputs remain unchanged.
- Match each proof to its staging revision, interval and cut sides.
- Write the whole motion once at the end only when requested. For a point query, write only the pieces needed at that instant and cut side.

## Continuation state

Carry new state through all of these steps in one change.

1. Initialize each body.
2. Preserve the state at decision cuts and when renumbering later legs.
3. Write the state into the motion and preserve it when sampling.
4. Pass the state to the next staging, including engagement history and carried marks.
