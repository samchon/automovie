# Check balance

Check balance only during required intervals with support. Skip flight.

For each supported body, compare the load from weight, acceleration and rotation with what its contacts can bear.

At rest, require the centre of mass to project into the support area. During a walk, the projection may fall outside it.

## Choose check times

Check every knot and each midpoint between knots. Leave at most 1/30 s between checks. Derive further subdivisions from motion and tolerance, independently of output frame rate.

Check only the endpoints if the body and its supports stay at rest and neither load nor contacts change. A body fixed to a moving carrier can still accelerate.

## Correct the root

Keep the declared or base root while contacts can bear the load.

If support fails, key the root at each contact change to place the mass over the support. Ease between keys without adding a fixed distance margin. A margin measured on one body does not hold for other sizes.

Report any remaining miss as a finding and continue.
