# Coarse forms

A coarse form can serve the finished picture when the adopted look calls for simple forms.

Preserve the volumes and arrangement that identify the subject in the staged view, the dimensions in its record and the travel its action requires. Keep the parts that [form tiers](crafting/construction.md#form-tiers) keep at any projected size, and every part that interaction, support, collision or travel depends on, such as a hidden drawer runner. Apply the tiers' limits to optional detail at the shot's [image scale](#image-scale).

Use primitives, straight extrusions or a correctly sized [low-poly mesh](sources.md), within the [segment budget](crafting/construction.md#segment-budget).

Check the silhouette from the scene cameras beside a figure or object of known size. Correct scale, silhouette and arrangement before adding detail.

## Image scale

For a perspective camera with image height $H$ pixels and vertical field of view $\theta$, one metre at positive depth $d$ covers $p=H/(2d\tan(\theta/2))$ pixels. Use the depth of the part's nearest point visible in the shot. A detail of period $s$ metres, its smallest feature and the adjacent gap together, spans $ps$ pixels.

A circle of radius $r$ with $n$ equal segments leaves its curve by $r(1-\cos(\pi/n))$. Keep that error below one pixel footprint $1/p$ of the closest view and below the contact or clearance tolerance. Bound the triangle count within the consumer's limits before generating geometry.
