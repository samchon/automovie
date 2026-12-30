# Check balance

Check balance only during required intervals with support. Skip the support check in flight. Preserve the coupling between takeoff and landing when correcting the motion. For an explicit support measurement with no contact, report the result as undecided.

Use Geometry for static support loads. For each supported body or coupled group in motion, compare the load from weight, acceleration and rotation with what its contacts can bear. Include friction and motion of the supports. Never infer balance from a declared hold alone.

At rest on a horizontal base under gravity alone, require the centre of mass to project into the support area. During a walk, allow the projection outside it. For hanging bodies or contacts on several planes, check the available forces and moments.

## Choose check times

Check every knot and each midpoint between knots. Leave at most 1/30 s between checks. Derive further subdivisions from motion and tolerance, independently of output frame rate.

Check only the endpoints if the body and its supports stay at rest and neither load nor contacts change. Account for carrier acceleration even when the body is fixed to it.

Report these readings as samples. To certify an interval, [bound the load and support reserve](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval) throughout it.

## Correct the root

Keep the declared or base root while contacts can bear the load. Preserve prescribed root coordinates even when support fails.

If support fails, key only free root coordinates at each affected contact change. At rest on a horizontal base under gravity alone, bring the projection of the centre of mass into the support area. In all other cases, including hanging and contacts on several planes, correct against the forces and moments the contacts can supply.

Ease between keys without adding a fixed distance margin. Never transfer a measured margin across body sizes. Check the load again on the corrected motion.

When pressure adjustments share an interval of influence, include the full end spans for every adjustment. Check both sides of a change in support, lift or torque.

Report any remaining miss as a finding and continue.
