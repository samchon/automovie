# Verify compiled motion

Compile declarations written after the implementation.

- Include infeasible targets and intended misses. Distinguish proven conflicts, intended misses and undecided searches.
- Include a choice with an impossible untaken group. Verify that [binding](../compiler/binding.md) checks its structure without solving it.

Check the final composed pose on drawn frames and on both sides of every cut. Verify joint limits, contact gaps, slip, penetration, clearance and ownership transfers.

After changing a [balance correction](../solving/balance.md#correct-the-root), compare positions, rates, support residuals and ordered findings with an independent control. Include a flight between supports and a change in lift. Check inside each interval and on both sides of its boundaries.

Reorder bodies and statements without changing precedence or dependencies. Require each moment to retain its time in seconds.

For conflicting time shifts on a shared instant, reverse the competing statements. Check that the first selected statement determines the shift and the conflict remains visible.
