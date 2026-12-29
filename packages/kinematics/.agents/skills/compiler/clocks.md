# Schedule motion

Assign seconds to all staging moments in one plan. Distinguish an unmeasured duration from zero.

1. Meet all bounds, including path and rig limits.
2. Minimize deviations from preferred times.
3. Shorten remaining durations as far as the limits allow.

For each conflict, relax one bound and minimize its violation. Continue scheduling the remaining motion. Report every conflicting statement and limit with the shortfall in seconds.

## Assign intervals

- Project each shared instant once from its owning clock.
- Use `[start, end)` for adjacent spans. Preserve both one-sided values at a cut.
- Never use frame rounding or an epsilon to decide which action owns a cut.
- Select intervals in film seconds before mapping to local time. A rounded inverse can select the wrong side of a cut.
- When the time window changes, preserve interval boundaries in the overlap unless they depend on the changed endpoint.
