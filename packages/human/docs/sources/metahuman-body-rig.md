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

The [joint shares](../../src/internal/body-rig/HUMAN_BODY_WEIGHTS_METAHUMAN.ts) are a multinomial logistic regression of the local joint weights. A vertex's place on the family's segment is read in units of the segment's reference length: `s` along it, `a` anterior and `o` outward. The logit for joint `j` is a full quadratic in those coordinates,

```
bias_j + along_j s + anterior_j a + outward_j o
  + alongAlong_j s^2 + alongAnterior_j s a + alongOutward_j s o
  + anteriorAnterior_j a^2 + anteriorOutward_j a o + outwardOutward_j o^2
```

with the first member's logit zero. That is the logit of Gaussian class conditionals with their own covariances. The softmax within each family divides its original weight among the members. Eight helpers per side carry their children without a direct skin weight in the reference. These are the four arm and leg corrective roots and both twist parents on the upper arm and thigh. All 35 helpers per side with direct skin weights enter the partition.

An earlier fit used a Gaussian in station times a von Mises distribution in polar angle. A polar angle has no continuous extension to the segment's axis: the angular term's slope grows as `κ / r`.
- On the heel, which lies on the backward extension of the foot axis, the conditional gradient reached 539.999 per metre. The quadratic logit gives 4.577 there.
- Two points 2 nm apart across the shoulder's axis received `leftShoulder` shares of 0.9909 and 0.1099.

A polynomial in the segment's coordinates is smooth everywhere, its axis included. A logit affine across the segment (plus `s^2`) was smooth too, but it fitted the upper chest worse than the polar law: weighted mean 0.0261 against 0.0161. The full quadratic fits every family better than both.

Fit: each observation is a vertex with positive family weight `W` and joint masses `w_j`. The loss is the soft-label cross-entropy `Σ w_j (log Σ_k exp z_k − z_j)`. Newton's method with an Armijo backtracking search minimizes it until the largest gradient component, divided by the total mass, falls below `√ε`.

That follows scikit-learn's multinomial [Hessian](https://github.com/scikit-learn/scikit-learn/blob/d42ef1273969e650154eeb0239fe51b740c35e87/sklearn/linear_model/_linear_loss.py#L675-L790), [zero reference logit](https://github.com/scikit-learn/scikit-learn/blob/d42ef1273969e650154eeb0239fe51b740c35e87/sklearn/linear_model/_glm/_newton_solver.py#L745-L767) and [Armijo search](https://github.com/scikit-learn/scikit-learn/blob/d42ef1273969e650154eeb0239fe51b740c35e87/sklearn/linear_model/_glm/_newton_solver.py#L317-L411).

The left side is fitted and the right side checks it. The right side's errors match the left's within 1e-5, except the upper arm's maximum share error (0.8826 on the right), at a vertex whose family weight is 2.1e-4. For the central chest family, each paired member also scores with `o` negated under the other side's prefix, and the central bone is the zero logit. Coefficients are rounded to four significant figures.

Inputs, all local:
- the parametric body evaluation `f1_parametric.json`, SHA-256 `84d3dcb2c3515d9b4478ff617e16e21c44ece7c81d66acf0fd970833b5bcf3d1`;
- the rig reader `mhRig.ts`, SHA-256 `a3d0bf7fe664bb1414ebcdb3d3e58406581ff6cb5ec4e4cd6292adc87dbc4b60`;
- the fit, `fitBodyShares.ts` (SHA-256 `6c7fc61b3ad2d9da0944b572b990e9734c8c14d582e574de93c3d163f457b578`) and `fitQuadraticLaws.ts` (SHA-256 `670b1052c0713a7d55885e6148d0ed860f84926f9176c79cb2c2910e56c107ce`).

The following measurements use the published rounded fit on the reference mesh at rest. For every vertex with positive family weight `W`, compare the observed joint weight `w` with the model share `s`:
- the share error is `abs(w / W - s)`;
- the joint error is `abs(w - W s)`;
- the mean divides the sum of joint errors by the sum of `W` over the same vertex and joint pairs.

A share can differ by nearly one at a vertex where its family carries little weight; there the joint error stays small. The shoulder (`clavicle`) and upper arm (`upperarm`) share one coupled 11-member law in the upper-arm segment frame so the clavicle-to-deltoid transition follows the MetaHuman rig rather than the helper-free HM08 inter-bone boundary (where `Shoulder + UpperArm` total mass matches within 0.02 while the uncoupled HM08 split doubles medial `UpperArmOuter` weight on the trapezius). Likewise, the upper chest (`spine_05 + spine_04`) and chest (`spine_03`) share one bilaterally symmetric mirrored 5-member law in the anatomically invariant inter-shoulder frame (`origin = midpoint(leftUpperArm, rightUpperArm)`, `reference = |leftUpperArm - rightUpperArm|`, invariant to 5-bone vs 3-bone spine subdivision and thoracic tilt; `Pectoral` and `Latissimus` helpers are also placed in this frame) with `chest` constrained even in `o` (`outward = alongOutward = anteriorOutward = 0`) and three strictly negative-definite paired members (`Pectoral`, `Latissimus`, and `Shoulder`, fitted on torso weight > 0.05 across 4,862 vertices), so HM08's `upperChest + chest` weight across the axillary floor and back-medial trapezius transfers smoothly to `Latissimus`, `Pectoral`, and `Shoulder` rather than anchoring the armpit floor statically to the ribcage while preserving `Shoulder`'s own strain radius and keeping lower-thorax (`y < 1150 mm`) distal helper leak ≤ 0.036. The largest joint error is 0.1918 on the coupled shoulder-and-upper-arm family (weighted mean per-joint error 0.0115 across 3,641 vertices, distal leak ≤ 0.00105 across 2.14M F1 vertices). Likewise, the central pelvis (`pelvis`, bone `hips`) shares its weight via a mirrored 2-helper quadratic-logit law (`UpperLegInner` and `UpperLegBack`, fitted on `pelvis` weight > 0.05 across 2,531 vertices in the inter-hip frame with strictly negative diagonal quadratic terms on all three axes) so helper-free HM08 `hips` weight across the anterior pubic arch and gluteal cleft blends smoothly onto bilateral 50%-swing hip correctives rather than anchoring the groin midline statically during deep hip flexion and abduction. These measurements precede the eight-influence limit and give no bound on posed vertex error.

| Family | Vertices | Weighted mean share error | Maximum share error | Maximum joint error | Polar fit: mean, maximum joint |
| --- | ---: | ---: | ---: | ---: | ---: |
| Shoulder + Upper arm | 3,641 | 0.0115 | 1.0000 | 0.1918 | — |
| Forearm | 2,630 | 0.0063 | 0.9991 | 0.0611 | 0.0111, 0.1135 |
| Hand | 1,401 | 0.0178 | 0.9950 | 0.0798 | 0.0359, 0.1136 |
| Thigh | 3,953 | 0.0113 | 1.0000 | 0.1066 | 0.0199, 0.1622 |
| Shank | 2,820 | 0.0121 | 0.9989 | 0.1551 | 0.0166, 0.2326 |
| Foot | 1,936 | 0.0020 | 0.9455 | 0.0367 | 0.0070, 0.1438 |
| Upper chest + Chest | 4,862 | 0.0133 | 0.2225 | 0.1427 | 0.0161, 0.1862 |
| Hips | 2,531 | 0.0162 | 0.3876 | 0.0535 | — |

The last column is the earlier polar fit. Against it, the weighted mean and the maximum joint error fall on every family. The maximum share error rises on the shoulder (0.6676), forearm (0.9655) and upper chest (0.6840). The family weight at each maximum is 2.6e-4 on the shoulder, 1.9e-11 on the forearm and 6.7e-20 on the upper chest. Every other family's maximum share error also falls at a family weight below 2.1e-4.

The largest share error over vertices whose family weight reaches each bound:

| Family | Weight ≥ 0.1 | Weight ≥ 0.25 | Weight ≥ 0.5 |
| --- | ---: | ---: | ---: |
| Shoulder | 0.1764 | 0.1206 | 0.0760 |
| Upper arm | 0.3697 | 0.3697 | 0.2104 |
| Forearm | 0.1634 | 0.0831 | 0.0831 |
| Hand | 0.1650 | 0.1376 | 0.0958 |
| Thigh | 0.4677 | 0.2671 | 0.1233 |
| Shank | 0.1551 | 0.1551 | 0.1551 |
| Foot | 0.0794 | 0.0733 | 0.0494 |
| Upper chest + Chest | 0.1834 | 0.1746 | 0.1434 |
| Hips | 0.3574 | 0.1964 | 0.0922 |

Measured by `shareArgmax.ts` (SHA-256 `d7cfd82e02d735964966af06bd056019fddbda529c3817e380ea2e18e839fa45`), a local script outside the repository, over the same rows and rounded table as the fit.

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
