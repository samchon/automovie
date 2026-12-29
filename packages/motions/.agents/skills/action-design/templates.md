# Write a template

Compose only the declarations of [primitives](primitives.md), other templates or both on one clock. Refer to their named moments.

State an observable outcome. When the action calls for a miss, declare it as a valid outcome.

1. Return a named group of statements. Expose its moments by path so other actions can refer to them.
2. Order the phases and name each for its starting instant. State when the windup and hold begin because the compiler cannot infer either.
3. Let the compiler time each movement unless the author or the action's data specifies seconds.
4. Declare the body's supports and when weight transfers, or the path that carries the body.
5. Name the decisive event and each permitted cut. Specify which contacts and grips continue across the cut.

## Combine movements

[Coordinate simultaneous movements and handovers](coordination.md). Declare [performance choices](variation.md).

[Check playback](../verification/playback.md) and inspect [findings](findings.md) for missed targets.
