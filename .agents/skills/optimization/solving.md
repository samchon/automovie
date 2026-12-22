# Solve and search

## Reduce the problem

- Remove from the unknowns every value the request prescribes.
- Describe the remaining freedom with the fewest parameters. Two fixed points on a rigid body leave one angle.
- Compute the range each limit allows for a parameter and intersect the ranges. Search only where you cannot compute a range.
- An empty intersection proves infeasibility only if no range leaves out a feasible value. If a range includes infeasible values, check the chosen point against the original limit.
- Choose a branch, such as the side an elbow bends to, over all the keys it must serve. A choice made key by key can lead to a key where that branch has no solution.
- Solve groups separately, and join two groups only where a limit connects them.
- Prepare once what all candidates share. For each candidate, compute only what its next test reads.

## Order the tests

- Run first the test that rejects the most candidates per unit of time.
- Reject a candidate at its first violation.
- When a fast calculation has an error bound that settles the answer, accept it. Run the exact calculation only for the rest.
- Skip a candidate untested only if a bound proves that it fails, or that it loses under the tie rule.
- Compare the search with exhaustive small cases, including ties.

## Start and stop

- Start from a closed-form estimate, or from the previous key's solution if both keys share a branch and contacts. If that start fails, solve again from the estimate.
- Use the previous key only during preparation, in key order. A start taken from the last call makes the result depend on call order.
- Put limits inside the solve. Never clamp a solution to meet a limit the solve left out.
- Stop when the result meets the consumer's tolerance.
- Never require a zero error. Take each tolerance from the consumer or from an established engine, and use it in the solver and in the verdict.
- When a target is missed, keep the best pose found and measure its error.

## Accept

- Measure the error and every original limit on the values to publish. The solver's own success report, a small last step, a linearized limit or a change of sign proves nothing.
- Refuse a request only for a proven infeasibility or a residual that converged above the tolerance. Report the measured error with the refusal.
- Report a request as undecided, with its residual or bound, when a start failed or a budget ran out.
- Return the last attempt only if the result marks it as failed.
