# src/render/AutoMovieGeometryProxySource.ts#AutoMovieGeometryProxySource.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The public wrapper delegates to `src/internal/proxy-source/prepareProxySource.ts`. Geometry returns the static model bounds, depth thickness, geometry cost, invalidation digest and decision about estimated reuse. It does not draw a proxy. The earlier unit suite predates the shared inventory and cost calculation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: The descriptor needs cost and bounds even for a refused model. No mass, camera, light, atlas or image calculation is required. Empty models, dynamic parts and insufficient uses refuse before the saving calculation.
- Shape construction: `prepareRenderModelInventory` in `src/internal/render-inventory/measureRenderModel.ts` realizes each buffer representative once. A model with P identical primitive copies needs one tessellation for cost and bounds where separate per-part loops required 2P. Each occurrence retains its transform, triangle contribution and ordered diagnostics.
- Spatial queries: `measureModelLocalBounds.ts` visits the transformed vertices and delegates to `measureReductionBounds`. The midpoint handles overflowing like-signed sums. Outward differences, a scaled length and a three-ulp widening replace a sum of squares that could vanish or overflow. A single untransformed part lends its position stream directly. No tree pruning or surface tie occurs.
- Coupling: A camera-independent source can serve several views. Static geometry and materials determine invalidation. Bake, atlas and upload estimates enter one comparison against the smaller of full and supplied reference bytes.
- Numerical decisions: One exact fraction difference compares the reuse product and three original estimates. A zero or negative saving, or one that cannot be reported as a finite positive number, cannot admit a proxy. The displayed total remains a binary64 sum.
- Approximation: Twice the conservative radius bounds depth thickness for any sight line. The cost estimates do not prove a measured rendering saving. View eligibility requires a separate projection check.

The public cases in `src/render/AutoMovieGeometryProxySource.test.ts` cover invalid costs, dynamic models, low use and eight versus sixteen uses. Independent measurements for repeated recipes, transformed extreme coordinates and nearly equal total costs remain open.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The source digest includes model identity, part geometry, material bindings, attachments, local transforms and material definitions. Geometry retains no inventory across requests. A material edit requires fresh source identity. Camera and lighting changes enter the view decision separately. Current comparisons still need to count realizations per representative, verify repeated queries perform no builds and compare edits and undo with fresh descriptors.

- satisfied: false

# src/render/AutoMovieGeometryProxySource.ts#AutoMovieGeometryProxySource.certifyView

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/proxy-source/certifyProxyView.ts` takes one descriptor and a bake and query view. It returns the first refusal reason or the bounded pixel displacement for a beauty pass. The earlier unit suite did not exercise the revised displacement calculation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Unsupported passes, exact requests, mismatched projection, source or lighting edits and uncertain coverage or timing settle before frame construction. The query constructs no geometry, image or mass properties.
- Shape construction: Existing sphere bounds replace a scan of source triangles. No mesh approximation is constructed.
- Spatial queries: The source sphere supplies a radius R and bounds a rotated point's distance from its centre. There are no candidate faces or spatial indices.
- Coupling: The relative camera rotation determines the angle including roll. The Frobenius norm of the frame difference bounds its action on every unit vector. The larger of that norm and twice the sight-line displacement retains the depth-thickness allowance. This uses one frame difference in place of a second transported roll basis.
- Numerical decisions: Scale extreme vectors before normalization and apply the parallelism threshold to normalized axes. For positive depths and nonzero factors between 2⁻¹²⁸ and 2¹²⁸ the products and quotients stay normal. Outside this range or for a narrow rejection, `boundParallax` rounds a single rational expression upward. It subtracts minimum depths before adding R. Independent comparisons of the angular boundary, rounded frames and exact evaluation counts remain open.
- Approximation: With maximum focal scale F, displacement bound C, query depth z and bake depth b, perspective displacement uses FR C(1 + R/z)/z plus FR²|b − z|/((z + R)zb). The first term includes lateral motion and the depth change of a rotated point. Orthographic displacement uses FR C. A refusal retains exact geometry.

The on-axis magnification, close roll, inclusive angle, invalid view and unsupported pass cases in `src/render/AutoMovieGeometryProxySource.test.ts` need current comparisons with independently projected points, including subnormal and overflowing intermediate products.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every view reads the same prepared source without access to the original meshes. Changes of depth, orientation, projection, lighting, pass or limits recompute the decision. Matching digests after undo must recover the original result. Current ordered outcomes and zero-rebuild counts still need observation.

- satisfied: false
