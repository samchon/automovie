# Regions and seams

Build one closed skin manifold with outward winding, no open edges and no self-intersections.

Exclude genitals and nipples from the modeled skin.

## Construction

1. Draw each part as ordered 2D section sketches from its [measurements and laws](parameters.md). Locate landmarks, poles, rims and the [shared boundaries](../../../../../.agents/skills/3d-modeling/crafting/construction.md#representation) in anatomical frames.
2. Project the sketches into their 3D section planes and [loft](../../../../../.agents/skills/3d-modeling/crafting/lofting.md) each part. Preserve the correspondence of landmarks between sections.
3. Evaluate the actual union of the participating lofts at each joined interface. Evaluate each difference on its designated material with the specified cutters. Preserve the operation tree, including nested cuts, order, paired occurrences and blend widths.
4. Fit [connectors](#seams) to the exposed boundaries of that result. Resolve measurement and projection residuals on the intended surfaces. Never substitute a bridge for a solid operation.
5. Mesh the corrected surface. Preserve section and boundary correspondence through trimming, sealing, normal calculation and binding. Never use postprocessing to conceal a missing operation.

When both sides are drawn in one side's frame, reflect the other side once, even if it has its own measurements. Check landmark positions and outward winding on both sides.

| Connection | Operation |
| --- | --- |
| Limbs or neck to trunk, foot to leg | Unite the roots, extending both solids past the blend band into each other, scale the blend width with the smaller part's half breadth and fit the saddle at each branch |
| Digits to palm or foot | Unite each digit with its base while preserving webs and gaps |
| Continuous relief | Shape the underlying profiles |
| Lips and lids | Blend only enough to close the seam, keeping opposing margins distinct even at closure and sharing their corners |
| Broad roots, including ears | Scale the transition with the feature. On the ear, trim the buried back of the helix and the overlap with the concha floor |
| Eye, mouth or nostril opening | Subtract the cavity and continue the skin around the exposed rim into the lining |
| Independently moving or rigid pieces | Use separate solids with measured clearance |

## Sampling

Choose row spacing from the longest chord across all sampled bearings, including digits and outer bends beyond cardinal directions.

## Seams

Define each connector by the two exposed rims it joins. Match their landmarks in a fixed traversal order. Solve shared endpoints once, then fit the interior from both ends. Use a deterministic order for equal candidates. Match tangent planes across smooth seams and preserve deliberate creases.

Project along the local anatomical direction onto the composed surface. Keep the material-to-air crossing on the intended branch. Keep a cavity wall on its lining even when the outer skin is nearer. Resolve singular sections from the local crossing and orientation before accepting a root.

Keep measured sites fixed. Limit a local adjustment to the same surface between its neighboring constraints. Preserve outward orientation, adjacent slopes, gaps and openings. Report ambiguous crossings, failed connectors and unresolved residuals with part, side, location, measured error, units and applicable limit. Report unresolved fits as failed even when the constrained point is retained.

Compare profiles, slopes and curvature on both sides in the same physical frame on the generating surface and final skin. If an original profile is wrong, correct its law.

Limit projection to the surfaces that form the seam, including where the thighs meet. Start limb connector columns clear of trunk intersections and taper saddle transitions into the local blend.

For ripples introduced at a seam, check landmark order, winding and mesh spacing. For [joins and cuts](../../../../../.agents/skills/3d-modeling/crafting/lofting.md#joins-and-cuts), also check crossing angle, burial depth and blend width. Correct the cause in every affected part.

## Check the assembled form

[Check openings and contacts](contacts.md) through movement.
