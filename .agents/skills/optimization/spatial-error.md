# Spatial approximation errors

Apply each limit once to the final composed result, including transforms, accumulation, resampling and rounding. Accept errors at or below the limit and reject larger errors.

| Approximation | Error | Limit |
| --- | --- | --- |
| Rotation | Shortest angle between orientations, including twist | 0.5° |
| Position | Length of the displacement in a common local frame | 0.5% of the relevant reference extent |
| Size | Absolute difference | 0.5% of the reference size's magnitude |

- Compare directions alone only when twist is unconstrained. Treat equivalent orientations as equal.
- Check displacement at the tips of rotating parts even when the rotation meets its angular limit.
- Choose the extent from the reference geometry before optimizing. Never derive it from world coordinates or distance to the origin.
- For a zero reference, use a positive characteristic extent of the feature or its owner. Record the extent with the feature or its owner and use it across consumers. Report a missing reference if none is justified.
- Check explicit constraints, exact requirements, events, attachment intervals and declared limits independently. Never extend these percentages to other quantities.
