# Body helpers, skin weights and pose drivers

## Measurement source and limits

The body laws in [body-rig](../../src/internal/body-rig/) describe measurements of the Epic Games Unreal Engine 5.8 MetaHuman plugin's FixedCompatibility body DNA under `MetaHumanCharacter/Content/Optional/Body`. The reference was one parametric archetype solved locally to F1's proportions. The local measurement pipeline evaluated the fitted body, its joint groups and RigLogic 4 controls. The results describe this fit alone. They do not establish population ranges.

The source assets and evaluation remain local. The tables identify the observed joints and solvers and record dimensionless locations, weight fits, angular samples and ratios of motion to body measurements. Neither the model files, vertex bindings, control buffers nor Epic source code accompany these tables.

## Joint placement

The local reference frame uses forward X, up Y and anatomical right Z. Each segment runs from its proximal joint toward its distal joint. Project forward into the normal plane for anterior, using up near a forward-pointing segment. Orient the perpendicular toward the measured side. The segment frame expresses a station as a fraction of joint separation and a radial direction as degrees from anterior toward outward.

The [helper measurements](../../src/internal/body-rig/HUMAN_BODY_HELPERS_METAHUMAN.ts) express radial depth as the radius to a joint divided by the distance to the skin on its ray. The Human rig measures that distance again on its own skin. A hand station uses forearm length because the two hand skeletons end the segment at different landmarks.

For stations behind the proximal joint, reflect the reference segment about that joint and clip it at its first skin intersection. Divide the source offset by the resulting span and multiply by the destination span. This follows the measurement ratio in OpenSim's [ModelScaler](https://github.com/opensim-org/opensim-core/blob/7e60ab548bd77562a78d1fdac1447a7bec64c17f/OpenSim/Tools/ModelScaler.cpp#L244-L265) and the local scaling of a [Station](https://github.com/opensim-org/opensim-core/blob/7e60ab548bd77562a78d1fdac1447a7bec64c17f/OpenSim/Simulation/Model/Station.cpp#L83-L95). The reflected segment is our estimate of the available span on one body. It prevents a long forefoot from placing a posterior helper beyond a short heel. Drawing such a point to the nearest interior station left almost no radial support for driver translations. Keeping the finite segment also avoids scaling a chest station by the distance down to the pelvis.

The twist fractions account for parenting. A helper already riding the upper arm subtracts 0.8 of its twist to retain 0.2 at the first station. The second retains 0.8. The corresponding thigh fractions are zero and one half. Forearm and shank use the Human's own segment twists in place of distal input controls. A corrective root keeps half the swing and removes twist. Reflection reverses the sign of an axial rotation vector relative to a reflected displacement.

## Weight fit

The [joint shares](../../src/internal/body-rig/HUMAN_BODY_WEIGHTS_METAHUMAN.ts) are a multinomial logistic regression of the local joint weights. A vertex's place on the family's segment is read in units of the segment's reference length: `s` along it, `a` anterior and `o` outward. The logit for joint `j` is

```
bias_j + along_j s + curvature_j s^2 + anterior_j a + outward_j o
```

with the first member's logit zero. The softmax within each family divides its original weight among the members. Eight helpers per side carry their children without a direct skin weight in the reference. These are the four arm and leg corrective roots and both twist parents on the upper arm and thigh. All 35 helpers per side with direct skin weights enter the partition.

An earlier fit used a Gaussian in station times a von Mises distribution in polar angle. A polar angle has no continuous extension to the segment's axis: the angular term's slope grows as `κ / r`. On the heel, which lies on the backward extension of the foot axis, the conditional gradient reached 539.999 per metre. Two points 2 nm apart across the shoulder's axis received `leftShoulder` shares of 0.9909 and 0.1099. The logit above is affine across the segment: a direction preference whose strength vanishes on the axis, so the shares are smooth everywhere. On the same heel it gives 10.196 per metre.

Fit: each observation is a vertex with positive family weight `W` and joint masses `w_j`. The loss is the soft-label cross-entropy `Σ w_j (log Σ_k exp z_k − z_j)`. Newton's method with an Armijo backtracking search minimizes it until the largest gradient component, divided by the total mass, falls below `√ε`.

That follows scikit-learn's multinomial [Hessian](https://github.com/scikit-learn/scikit-learn/blob/d42ef1273969e650154eeb0239fe51b740c35e87/sklearn/linear_model/_linear_loss.py#L675-L790), [zero reference logit](https://github.com/scikit-learn/scikit-learn/blob/d42ef1273969e650154eeb0239fe51b740c35e87/sklearn/linear_model/_glm/_newton_solver.py#L745-L767) and [Armijo search](https://github.com/scikit-learn/scikit-learn/blob/d42ef1273969e650154eeb0239fe51b740c35e87/sklearn/linear_model/_glm/_newton_solver.py#L317-L411).

The left side is fitted and the right side checks it; the right side's errors match the left's within 1e-5. For the central chest family, each paired member also scores with `o` negated under the other side's prefix, and the central bone is the zero logit. Coefficients are rounded to four significant figures.

Inputs, all local:
- the parametric body evaluation `f1_parametric.json`, SHA-256 `84d3dcb2c3515d9b4478ff617e16e21c44ece7c81d66acf0fd970833b5bcf3d1`;
- the rig reader `mhRig.ts`, SHA-256 `a3d0bf7fe664bb1414ebcdb3d3e58406581ff6cb5ec4e4cd6292adc87dbc4b60`;
- the fit, `fitBodyShares.ts` (SHA-256 `6c7fc61b3ad2d9da0944b572b990e9734c8c14d582e574de93c3d163f457b578`) and `fitAxialLaws.ts` (SHA-256 `5a8944bbddef6b2d95625a1f7f1ebd1ce9fc8892b7e8a748557c02e38754c17c`).

The following measurements use the published rounded fit on the reference mesh at rest. For every vertex with positive family weight `W`, compare the observed joint weight `w` with the model share `s`:
- the share error is `abs(w / W - s)`;
- the joint error is `abs(w - W s)`;
- the mean divides the sum of joint errors by the sum of `W` over the same vertex and joint pairs.

A share can differ by nearly one at a vertex where its family carries little weight. The largest joint error is 0.2384 on the upper arm. These measurements precede the four-influence limit and give no bound on posed vertex error.

| Family | Vertices | Weighted mean share error | Maximum share error | Maximum joint error | Polar fit, weighted mean |
| --- | ---: | ---: | ---: | ---: | ---: |
| Shoulder | 2,760 | 0.0282 | 0.7002 | 0.0883 | 0.0280 |
| Upper arm | 2,997 | 0.0250 | 0.9998 | 0.2384 | 0.0269 |
| Forearm | 2,630 | 0.0090 | 0.7428 | 0.0971 | 0.0111 |
| Hand | 1,401 | 0.0283 | 0.9966 | 0.0960 | 0.0359 |
| Thigh | 3,953 | 0.0186 | 1.0000 | 0.1520 | 0.0199 |
| Shank | 2,820 | 0.0158 | 0.9998 | 0.2055 | 0.0166 |
| Foot | 1,936 | 0.0044 | 0.9805 | 0.0733 | 0.0070 |
| Upper chest | 6,117 | 0.0261 | 0.9511 | 0.2146 | 0.0161 |

The last column is the earlier polar fit. The upper chest fits worse. A likely cause, not yet measured, is that its two paired members split the front and the side of a wide, flat section, a boundary that is not affine across the segment. Its polar angle is defined on all of its skin, since the chest's axis lies inside the body. The next construction there would be a full quadratic logit across the segment (Gaussian class conditionals), still smooth on the axis. It is not adopted before a measured posed defect.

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
