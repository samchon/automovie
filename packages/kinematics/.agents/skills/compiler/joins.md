# Join moving actions

Start from the displayed state at the cut. Carry its rates, active anchors and offsets, held objects and engagement state.

When shortening an action, discard its events at or after the cut.

Preserve constraints first. Reduce residual offsets to zero while keeping value and velocity continuous.

At a moving cut, correct each component to preserve angular velocity perpendicular to the offset axis. Never project the velocity onto that axis alone.

When adding state, update body initialization, decision cuts, renumbering in later legs, writing, sampling and continuation together. Preserve carried marks and engagement history.
