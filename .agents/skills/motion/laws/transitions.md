# Transitions and layers

## Declared cuts

Declare each cut's target action, legal window, target entry and transition kind. A plan with an undeclared cut is refused when it is built.

Use inertialization for a change of action, redirection for a new target in the same family and phase alignment for a cyclic join. Preserve the gait phase in force at the boundary, including flight where admitted.

Keep active supports in their owners' frames across the cut until their actual release. Held objects stay held under [held objects](contacts.md#held-objects). Check corresponding channels and contacts in the displayed state on both sides of the cut.

## Layers

Add gaze, breathing and expression as pose layers. A layer preserves the action's timing, transitions and contact goals, and moves only free joints or trunk offsets the contact fits can absorb.

At each start, end and target change, a layer continues from its pose and velocity at that second, without a jump. Take its timing and amplitude from the study, and vary them by skill and seed within those bounds.
