# Pose tolerances

For distance, angle and time, use the statement's [tolerance](../../../../../.agents/skills/optimization/solving.md#tolerance) for each quantity it specifies and the staging's for the rest. Resolve body-relative distances at the declared scale. Add no allowance.

- Hold rig laws and stated couplings to one tenth of that tolerance. Leave the rest for contacts.
- Use distance tolerance for a slide beyond its range and time tolerance for an instant.
- Accept excess speed or acceleration if obeying the limit would delay movement by no more than the time tolerance.

When a target lies beyond a chain's reach, extend the chain toward it and move the free joints outside the chain that help. Report the remaining distance.

## Hold balance

Check balance only over required intervals. For each supported body, test the load from weight, acceleration and rotation against its contacts. Keep the declared or base root unless the contacts cannot bear that load. At rest the mass must lie over the contact area. It may move outside during a walk. Flight has no contact to test.

Check every knot, each midpoint between knots, at least every 1/30 s and any further subdivisions derived from the motion and its tolerance, never from an output frame rate. Check only the endpoints if the body and its supports stay at rest and neither load nor contacts change. A body fixed to a moving carrier can still accelerate. Report a miss as a finding and continue.

If contacts cannot bear the load, key the root at each contact change to place the mass over the support. Ease between keys and report any remaining miss. Add no margin in meters. A margin measured on one body does not hold for other sizes.
