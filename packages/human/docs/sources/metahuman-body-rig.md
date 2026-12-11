# Body helpers, skin weights and pose drivers

## Measurement source and limits

The body laws in [body-rig](../../src/internal/body-rig/) describe measurements of the Epic Games Unreal Engine 5.8 MetaHuman plugin's FixedCompatibility body DNA under `MetaHumanCharacter/Content/Optional/Body`. The reference was one parametric archetype solved locally to F1's proportions. The local measurement pipeline evaluated the fitted body, its joint groups and RigLogic 4 controls. The results describe this fit alone. They do not establish population ranges.

The source assets and evaluation remain local. The tables identify the observed joints and solvers and record dimensionless locations, weight fits, angular samples and ratios of motion to body measurements. Neither the model files, vertex bindings, control buffers nor Epic source code accompany these tables.

## Joint placement

The local reference frame uses forward X, up Y and anatomical right Z. Each segment runs from its proximal joint toward its distal joint. Project forward into the normal plane for anterior, using up near a forward-pointing segment. Orient the perpendicular toward the measured side. The segment frame expresses a station as a fraction of joint separation and a radial direction as degrees from anterior toward outward.

The [helper measurements](../../src/internal/body-rig/HUMAN_BODY_HELPERS_METAHUMAN.ts) express radial depth as the radius to a joint divided by the distance to the skin on its ray. The Human rig measures that distance again on its own skin. A hand station uses forearm length because the two hand skeletons end the segment at different landmarks. The ankle's posterior station can leave a lean body's heel. The implementation draws an exterior station toward its proximal joint before measuring the local radius.

The twist fractions account for parenting. A helper already riding the upper arm subtracts 0.8 of its twist to retain 0.2 at the first station. The second retains 0.8. The corresponding thigh fractions are zero and one half. Forearm and shank use the Human's own segment twists in place of distal input controls. A corrective root keeps half the swing and removes twist. Reflection reverses the sign of an axial rotation vector relative to a reflected displacement.

## Weight fit

The [joint shares](../../src/internal/body-rig/HUMAN_BODY_WEIGHTS_METAHUMAN.ts) fit a Gaussian in station and a von Mises distribution in radial direction to the local joint weights. The score for joint `j` is

```
bias_j - (station - centre_j)^2 / (2 width_j^2) + concentration_j (cos(angle - centreAngle_j) - 1)
```

The softmax within each family divides its original weight among the members. Each fit uses vertices carrying that family's weight. The table reports mean and maximum absolute errors by family. The largest measured share error is 0.242 on the upper arm. Those residuals concern the family partition before the four-influence limit. They give no bound on posed vertex error.

## Pose examples

The [driver measurements](../../src/internal/body-rig/HUMAN_BODY_DRIVERS_METAHUMAN.ts) record seven left-side solvers and their swing directions. The other side is reflected. Longitudinal slides scale with segment length. Transverse slides scale with helper radius, falling back to segment length for a helper on the axis. Turns are rotation vectors in degrees. Scales store departures from one in helper axes.

The reference names end in `_l_UERBFSolver` and `_r_UERBFSolver`. Both sides have the same number of examples and the same measured radius. Counts include the neutral example.

| Human source after the side prefix | Reference stem | Examples per side | Radius in degrees |
| --- | --- | ---: | ---: |
| Shoulder | clavicle | 5 | 51.248 |
| UpperArm | upperarm | 12 | 74 |
| LowerArm | lowerarm | 9 | 58.111 |
| Hand | hand | 4 | 93.342 |
| UpperLeg | thigh | 14 | 48 |
| LowerLeg | calf | 6 | 50 |
| Foot | foot | 3 | 32.5 |

For angular swing distance `d` and measured radius `r`, both in radians, the observed interpolation kernel is `exp(-d / r²)`. The engine's exponential kernel therefore receives the degree equivalent of `r²`. The solve interpolates the example matrix, clamps to the unit interval, normalizes and drops weights at or below 0.001. This threshold belongs to the observed solver. Reproducing its samples checks interpolation at the knots. Visual comparisons at intervening poses and limits remain necessary.
