# Check mesh construction

Reuse a rejected join's indices in a later join. Check that no vertex, seam or extremum from the rejected join survives.

Check that an odd number of axis reflections reverses triangle winding and an even number preserves it. In both cases, verify that each face retains its original source mapping.

## Drawing checks

When skipping topology or volume calculations, compare the drawing and ordered findings with a full check. Include invalid indices, degenerate triangles, welds through unused vertices, invalid physical vertex data and volume overflow.

With malformed coordinate tuples or indices, verify that welding never reads them. Require independent findings, including errors in physical vertex correspondence.

Test [triangle area and ray parity](../geometry/queries.md#triangle-tests) on tiny and large faces, alone and beside ordinary faces. Reverse winding and cycle corners. Include shared edges, signed zeros and adjacent representable coordinates. Check that a face wholly on one side of the ray needs no X or Z reads.

## Implicit surfaces

Check for hidden crossings before accepting enclosed volume. Include a cell with every corner inside and its center outside. If the interior remains unresolved, keep the finding even when the extracted mesh is closed.

Bound density error over whole faces, including edges and interiors, at the current tolerance. Test a face whose vertices pass while its interior fails. Repeat both checks on retained cells and after undo. Compare the mesh and findings with a fresh extraction.

## Skin folds

For a local fold, include the stationary neighbors read by each active vertex. Compare every relaxation pass with a full mesh update from the same previous pass. Alternate disjoint folds and return to rest to detect stale offsets on duplicated vertices.

For morph normals, test both a dense patch and distant sparse patches. Keep first-visit order for pose callbacks and sums. Publish affected vertices once each in mesh order. Check normals against a full pass, including when a callback requests another target.

## Curved spans

Compare traversal direction, endpoints and intermediate marks with the generating curve. Through a curved loft interval, check that the outer surface and the inner wall or each hole use corresponding section stations after refinement.

Compare a sweep along an elliptic arc with the same sweep through the explicit samples, using both round and mitred corners. Check varying sections and station positions after expansion. Count consecutive coincident points once. In both corner modes, require findings for duplicates and invalid arcs at the original spine entries, including after a preceding arc expands. Reject a spine with fewer than two distinct points.

Compare a station specified by two directions with the equivalent quaternion at the station and between stations. Include a component of Y along X. Check the normal against X crossed with Y. Reject zero and collinear directions. Test proportional inputs before normalization, including oblique directions with different lengths.

On a bent spine, check both fixed and transported axes. For each station, express its model rotation relative to that station's base frame. Use the identity offset for an omitted rotation. Hold the end offsets outside the station range.

Check an off-center point in each of two unequal intervals. Negate the second offset quaternion only for a negative dot product. Interpolate the components by the fraction of the local interval, normalize and apply the offset to the base frame at the query. Include a half-turn tie and a single station.

Check the finish against the physical surface in the finish's own units. Include a reversed arc and a flared wall.

For an elliptic ring profile, compare the radius used for formation and finish sizing with the largest radius sampled along the physical sectors' signed meridian arcs. For matching profiles, inherit omitted subdivision counts from the rest shape along corresponding meridian arcs and around the axis. Preserve explicit counts.

## Strut drawings

Compare the drawing with the physical strut after length, rim and overlap adjustments. Check the center and both ends with the longitudinal axis along the span and the transverse axis along the stated section direction. Keep ports and sites in the leaf's frame.

For a tapered wall, compare inner and outer radii at both ends. Include a reflected placement.

## Transfer to another surface

Test unchanged connectivity, a new crossing and a lost crossing. Use the same freshly prepared target surface for projection and join checks, including its shared holds and folds.

Measure a gap to a rounded child against the blended surface even when all its leaves clear the gap. Compare with a fresh mesh for a real bridge, a local decrease in a part's share of the skin and a new crossing between parts that already intersect elsewhere. Report unresolved cases when the bounds cannot decide.

For a closed cut with several exits along a meridian, preserve the crossing order along mesh edges. Project chord samples onto both surfaces. If the projection changes branches, follow the intersection tangent in bounded steps, correcting on both surfaces. Use arc length only after tracing a continuous path to the next crossing.

Reserve the intersection repair for closed loops. Group open arcs by the two lofts they join, regardless of part order. Before pinning any open crossing by arc length, check that every open arc of that pair has a continuous correspondence. If one fails, leave all open crossings of that pair unpinned and spread them together. Keep closed loops and other pairs independent.

Test a missing arc during preparation and a complete cut that loses an arc during transfer. In both traversal orders, check which crossings were pinned. Require exact agreement with a reference that spreads every open crossing of the affected pair while retaining the other correspondences.

At each projection, interpolate the target's hold and fold on the current triangle. Use the saved value only for a field the target omits. Test varying holds alone, folds alone, both together and then neither. Preserve the original surface locations and saved values throughout.

Within a transfer, start a vertex's next projection from its last accepted cells. If the first normal projection fails at a junction, try increasing fractions along incident edges. At the first fraction with successful projections, choose the nearest projected point on the joined skin. Keep the original tolerance.

For a narrow outward patch that survives untangling and single-corner repairs, solve tangent shifts together against the face quality limits. Combine contributions from reflected corners that share a shift. Recheck both sides and their boundary neighbors on the target surface. Keep the original cut's allowance for thin faces. Reject new inversions and attempts that fail to improve the patch. Publish chart changes only for accepted moves.

Measure the residual at every returned vertex by evaluating the complete target surface independently of the projection. Check vertex normals and face winding independently against the target surface.
