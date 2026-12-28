# Spatial approximation errors

<!-- @reference [Unity 6000.0 recorder](https://github.com/Unity-Technologies/UnityCsReference/blob/6000.0/Editor/Mono/Animation/GameObjectRecorder.bindings.cs#L28-L36) [key reduction settings](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/Animations.CurveFilterOptions.html) use 0.5% for position, scale and float curves and 0.5° for rotation. -->

Apply each limit once to the final composed result, including transforms, accumulation, resampling and rounding. Accept errors at or below the limit and reject larger errors.

| Approximation | Error | Limit |
| --- | --- | --- |
| Rotation | Shortest angle between orientations, including twist | 0.5° |
| Position | Length of the displacement in a common local frame | 0.5% of the relevant reference extent |
| Size | Absolute difference | 0.5% of the reference size's magnitude |

- Compare directions alone only when twist is unconstrained. Equivalent orientations have zero error.
- Choose the extent from the reference geometry before optimizing. Never derive it from world coordinates or distance to the origin.
- For a zero reference, use a positive characteristic extent of the feature or its owner. Document the extent and use it across consumers. Report a missing reference if none is justified.
- Check explicit constraints, exact requirements, events, decisions and physical limits independently. Never extend these percentages to other quantities.

A 0.5° rotation moves a tip 200 mm from the axis by about 1.75 mm. This exceeds the 1 mm position limit for a 200 mm reference extent.
