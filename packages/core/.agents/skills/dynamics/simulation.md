# Simulation

## Integrate

Step position-based dynamics in substeps of length $h$. A positional correction $\Delta x$ and a multiplier $\lambda$ along a constraint normal $n$ stand for an acceleration and a force (Müller, Macklin, Chentanez, Jeschke and Kim 2020, §3.3):

```math
a=\frac{\Delta x}{h^{2}},\qquad f=\frac{\lambda n}{h^{2}}.
```

Convert every physical limit through these relations. A torque cap $\tau$ becomes an impulse cap $\tau h$ over the substep. Fix each substep's mass blocks before projecting its constraints.

## Checkpoints

A checkpoint must restore an identical future. Write the settings, bodies, colliders and joints in creation order, the warm-started contacts and the next handle. Omitting warm contacts or the handle counter makes a resumed run diverge from an uninterrupted one.

After an edit, resume from the last checkpoint whose inputs are unchanged and integrate only the rest. Identify a run by a digest of its admitted inputs. Before borrowing the prefix of a run the caller supplies, recompute that digest from the run's own inputs. A mismatch restarts from the first step.

Compare a resumed run with an uninterrupted one over the whole interval, including contacts, ownership changes and diagnostics.
