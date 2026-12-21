# Anatomical connections

Apply [lofting connections](../../../../../.agents/skills/3d-modeling/crafting/lofting.md#connections) and select the Human operator by anatomy and topology.

| Connection | Human operator |
| --- | --- |
| A child leaves a surface along a drawn line | Landmark port (nose, eyelid) |
| Children leave a parent's end (digits, arm) | [Root merge](../../../docs/techniques/root-merge.md) |
| Two children divide one parent end | Saddle split (crotch) |
| Two compatible open ends continue one field | Continuation |
| A part rises round a closed root and folds back (auricle) | [Ear rings](../../../docs/techniques/ear-rings.md) |
| One defined volume enters another | Seeded merge |
| A recess or opening removes a defined volume | Difference or trim |

The parent owns its shared loop and publishes the original curve and available transverse derivatives. The child starts at those values under the declared frame and parameter maps. Correct gaps, folds and unsupported turns at the owning source curve.

## Change a connection

Verify any required regional parameter before changing the connection. Isolate the change to the source curves it needs. Hold unrelated neighbouring surfaces fixed and verify them in matched views.

## Check the interface

For a port, cut the parent in the port bone's frame. Check the loop against its landmarks.

For a root merge, close the parent with a dome. Loft each child back into it and verify that the surfaces cross around the entire root.

For a split, stop at the last regular common section. Follow the measured web from the fork to its saddle.

For an ear, loft one family of closed rings. Join the first ring to the head through a port.

## Sample the boundary

Preserve the original section knots and evaluate the intersection on both surfaces. Measure the deviation of each boundary chord from the source curve and its clearance from neighbouring surfaces. Refine around the opening when a chord cuts across a narrow fold. Extra rows along the fold cannot recover that clearance.

Distribute samples along an intersection by arc length when its parameter speed varies, because equal parameter steps then cluster samples. Keep the original phase correspondence where facing surfaces share a gap. Verify the clearance after both joins, including the closing chord.

Compare the [armscye](../../../docs/techniques/armscye-join.md) and [joint construction](../../../docs/techniques/joint-logic.md) when a moving limb changes the shape of its opening.
