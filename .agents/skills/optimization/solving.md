# Solve and search

## Search

- Remove from the unknowns every value the request prescribes, and describe the remaining freedom with the fewest parameters.
- Compute the range each limit allows for a parameter and intersect the ranges. Search only where you cannot compute a range. An empty intersection proves infeasibility only if no range leaves out a feasible value.
- Choose a branch, such as the side an elbow bends to, over all the keys it must serve, never key by key.
- Skip a candidate untested only if a bound proves that it fails, or that it loses under the tie rule. Compare the search with exhaustive small cases, including ties.
- Order the tests of a candidate by the candidates each rejects per unit of time. Run an exact calculation only where a faster one's error bound does not settle the answer.
- Start from a closed-form estimate, or during preparation from the previous key's solution, never from the last call's result.
- Put limits inside the solve. Never clamp a solution to meet a limit the solve left out.
- Take each tolerance from the consumer or from an established engine, and use it in the solver and in the verdict. Stop when the result meets it. Never require a zero error. Use the iteration budget that the owning compiler service documents.

## Accept

- Measure the error and every original limit on the values to publish. The solver's own success report, a small last step, a linearized limit or a change of sign proves nothing.
- When a target or limit is missed, return the best solution found with the miss as a finding under [results](../development/convention.md#results-and-errors).
- Call a request infeasible only after a proof or a residual that converged above the tolerance. When a start failed or a budget ran out, call it undecided and give its residual or bound.
