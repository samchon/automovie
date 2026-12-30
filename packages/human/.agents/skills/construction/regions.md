# Regions and seams

Build one closed skin manifold with outward winding, no open edges and no self-intersections.

Exclude genitals and nipples from the modeled skin.

## Construction

Build realistic skin in this order. Keep the anatomical decisions in Human and use Geometry for the geometric operations.

1. Draw each part as ordered 2D section sketches from its [measurements and laws](parameters.md). Locate landmarks, poles, rims and the [shared boundaries](../../../../../.agents/skills/3d-modeling/crafting/construction.md#representation) in anatomical frames.
2. Project the sketches into their 3D section planes and [loft](../../../../../.agents/skills/3d-modeling/crafting/lofting.md) each part. Preserve the correspondence of landmarks between sections.
3. Evaluate the actual union of the participating lofts at each joined interface. Evaluate each difference on its designated material with the specified cutters. Preserve the operation tree, including nested cuts, order, paired occurrences and blend widths.
4. Fit [connectors](#seams) to the exposed boundaries of that result. Resolve measurement and projection residuals on the intended surfaces. Never substitute a bridge for a solid operation.
5. Mesh the corrected surface. Preserve section and boundary correspondence through trimming, sealing, normal calculation and binding. Never use postprocessing to conceal a missing operation.

When both sides are drawn in one side's frame, reflect the other side once, even if it has its own measurements. Check landmark positions and outward winding on both sides.

| Connection | Operation |
| --- | --- |
| Limbs or neck to trunk, foot to leg | Unite the roots and fit the saddle at each branch |
| Digits to palm or foot | Unite each digit with its base while preserving webs and gaps |
| Continuous relief such as a brow ridge | Shape the underlying profiles |
| Lips and lids | Keep opposing margins distinct even at closure. Share their corners |
| Broad roots such as ears | Scale the transition with the feature. On the ear, trim the buried back of the helix and the overlap with the concha floor |
| Eye, mouth or nostril opening | Subtract the cavity and continue the skin around the exposed rim into the lining |
| Independently moving or rigid pieces such as eyes and teeth | Use separate solids with measured clearance |

## Sampling

Choose row spacing from the longest chord across all sampled bearings, including on digits. Check the outside of bends beyond the four cardinal directions.

Search stations in order. Predict from the previous limiting chord only on smooth spans split at tapes and extrema where a chord that reaches the limit stays at least that long. After a tape, cap or forced step, check the adjacent station in full before predicting again.

Check every bearing on the accepted row. Step back until the spacing fits or only one step remains. Check posterior neck curvature at every skipped station. Compare the result with an exhaustive search for the first crossing, including a single step longer than the limit.

For a wholly posterior head sample, carry its height before blending only with that exact point, station and bearing in the same fit. Reevaluate the height for a copy or a point from another fit. Keep both branches of the transition behind the jaw.

## Seams

Define each connector by the two exposed rims it joins. Match their landmarks in a fixed traversal order. Solve shared endpoints once, then fit the interior from both ends. Use a deterministic order for equal candidates. Match tangent planes across smooth seams and preserve deliberate creases.

Project along the local anatomical direction onto the composed surface. Keep the material-to-air crossing on the intended branch. Keep a cavity wall on its lining even when the outer skin is nearer. Resolve singular sections from the local crossing and orientation before accepting a root.

Keep measured sites fixed. Limit a local adjustment to the same surface between its neighboring constraints. Preserve outward orientation, adjacent slopes, gaps and openings. Report ambiguous crossings, failed connectors and unresolved residuals with part, side, location, measured error, units and applicable limit. Reject unresolved fits even when the point is retained.

Compare profiles, slopes and curvature on both sides in the same physical frame on the generating surface and final skin. If an original profile is wrong, correct its law.

For solid blends, extend each root beyond the blend band into its neighbor.

- Where a limb or the neck meets the trunk, or a foot meets a leg, extend both solids into each other and scale the blend width with the smaller part's half breadth.
- At lips and lids, blend only enough to close the seam.

Limit projection to the surfaces that form the seam, including where the thighs meet.

For the nearest surface, bound all emitted triangles, including caps. Use a surviving vertex only to bound the search distance. Visit every candidate within reach and tie tolerance in emission order. When distance and normal alignment tie, keep the first chart. Compare with an exhaustive search at narrow sides and caps.

When projecting vertices of an existing mesh, compute normals at moving vertices from all incident faces. Use the whole mesh's signed volume for orientation. For local smoothing, gather incident edge pairs in triangle order within the call. Read the same starting positions for every vertex in a pass and apply their updates together. Compute final normals everywhere.

For connector patches on the union, start each thigh column where it clears the pelvic rim before smoothing the boundary. Bridge the outer hip between full-width trunk and thigh sections and taper the bridge toward the local saddle blend. If the inner upper arm intersects the flank, move its start to the first clear section and return gradually to the authored spacing by the elbow.

For ripples introduced at a seam, check landmark order, winding and mesh spacing. For [solid joins and cuts](../../../../../.agents/skills/3d-modeling/crafting/lofting.md#solid-joins-and-cuts), also check crossing angle, burial depth and blend width. Correct the cause in every affected part.

## Check the assembled form

[Check openings and contacts](contacts.md) through movement.
