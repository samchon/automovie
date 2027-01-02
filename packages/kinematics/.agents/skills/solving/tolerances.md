# Pose tolerances

For distance, angle and time, use the statement's [tolerance](../../../../../.agents/skills/optimization/solving.md#tolerance) for each quantity it specifies and the staging's for the rest.

Add no allowance.

- Resolve body-relative distances at the declared scale.
- Hold rig laws and stated couplings to one tenth of the applicable tolerance. Reserve the remainder for contacts.
- Measure excess slide travel against the distance tolerance and timing errors against the time tolerance.
- For a scheduling check, accept excess speed or acceleration if obeying the limit would delay motion by at most the time tolerance. Never apply this allowance to an independent hard limit.

Keep any coarser consumer tolerance for fitting and checking separate from the clock used to order keys, distinguish instants and decide when statements apply.
