# Schedule motion

Assign seconds to all staging moments in one plan. Resolve durations from cues, rates and dependencies. Distinguish an unmeasured duration from zero.

1. Meet all bounds, including path and rig limits.
2. Minimize deviations from preferred times.
3. Shorten remaining durations as far as the limits allow.

For each conflict, relax one scheduling bound to obtain the nearest schedule and minimize its violation. Continue scheduling the remaining motion. Report every conflicting statement and limit with the shortfall in seconds.

Keep the original requirements for [checking the finished motion](../solving/tolerances.md). Never use a relaxed schedule to change a hard limit, certify a contact or count a missed deadline as met.

## Assign intervals

- Project each shared instant once from its owning clock.
- Use `[start, end)` for adjacent spans. Preserve both one-sided values at a cut. For a sided point request without an explicit side, use the right limit at an interior cut and the left limit at the terminal end.
- Never use frame rounding or an epsilon to decide which action owns a cut.
- Select intervals in film seconds before mapping to local time. Never choose the side of a cut from a rounded inverse.
- When the time window changes, preserve interval boundaries in the overlap unless they depend on the changed endpoint.
