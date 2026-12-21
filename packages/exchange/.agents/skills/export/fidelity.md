# Measure a conversion

## Measure the encoded value

Encode first, then measure. Give the compiler the value a reader decodes after float32 rounding, quantization or packing. Verify its comparison against the source under the following conditions.

State each error in the requested unit where a consumer observes it. Use world-space displacement for geometry, posed displacement for changed skin weights and projected landmarks for cameras.

Bound an element through its interpolation law, as [delivering a model at rest](../../../docs/export.md#deliver-a-model-at-rest) describes for linear triangles. Curved sources and later deformation need their own measurement.

Compare changed coefficients in the same pose, surface, inverse binds and blend as the original. Record the sample and vertex that give the maximum.

## Report the outcome

Report each change with its feature, source path, status, destination and evidence. Give sampled evidence a maximum and a witness, and leave its bound null under [interval checks](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval).

Refuse a change that no [loss permission](../../../docs/export.md#read-loss-decisions) allows. Return a complete file set or located refusals.

Report effects the target cannot carry as separate outcomes, as [cameras and lights](../../../docs/export.md#cameras-and-lights) lists.
