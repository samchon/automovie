# Join moving actions

Start from the displayed state at the cut. Carry its rates, active supports, held objects and engagement state.

When shortening an action, discard its events at or after the cut.

Preserve constraints first. Reduce residual offsets to zero while keeping value and velocity continuous. At a moving cut, correct each component to preserve angular velocity perpendicular to the offset axis. Projection onto that axis loses this component.

When adding state, update body initialization, decision cuts, renumbering in later legs, writing, sampling and continuation together. Preserve carried marks and engagement history.
