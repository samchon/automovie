# Blending

Blend in preparation the transitions that [declared cuts](../laws/transitions.md#declared-cuts) and [layers](../laws/transitions.md#layers) ask for.

## Changing action

At a cut into a different action, inertialize: carry the difference in pose and velocity at the cut and let it decay. The method is Bollo 2018, "Inertialization: High-Performance Animation Transitions in Gears of War".

Derive each channel's pose offset x0 and velocity offset v0 at the cut. Decay both with Bollo's quintic. If their signs differ, limit the decay time to t1 ≤ −5·x0/v0.

Keep the goals of planted feet and gripping hands, and let only the free joints carry the decay.

Blend a joint with several rotation axes through its swing and twist or as a quaternion, never axis by axis in clinical angles. Blend a single angle on its shortest arc, ((b − a + 180) mod 360 − 180).

## Changing target within an action

When a reach target changes, add a minimum-jerk submovement from the old target to the new one (Flash and Hogan 1985; Flash and Henis 1991). Keep the ongoing path and the correction on the same clock. Then fit the summed goal within the action's reach and contact rules.

## Layers

Blend a layer from its current state when it starts, ends or changes target.
