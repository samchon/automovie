# Resolution

For a perspective camera with image height $H$ pixels and vertical field of view $\theta$, the image scale in pixels per metre at positive camera depth $d$ is

```math
p=\frac{H}{2d\tan(\theta/2)}.
```

When the part spans several depths, use the depth of its nearest point visible in the shot.

A detail of period $s$ metres, its smallest feature and the adjacent gap together, spans $ps$ pixels. Judge that number under [form tiers](crafting/construction.md#form-tiers).

A circle of radius $r$ with $n$ equal segments leaves its curve by $r(1-\cos(\pi/n))$. Where the [segment budget](crafting/construction.md#segment-budget) calls for a count, keep that error below one pixel footprint $1/p$ of the closest view and below the contact or clearance tolerance.

Bound the triangle count from the resolution, repeats and vertex splits before generating geometry, and keep it within the consumer's limits.
