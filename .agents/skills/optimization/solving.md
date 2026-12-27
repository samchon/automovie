# Solve and search

## Simplify

- Prepare common coefficients once. Use analytic derivatives where they replace finite differences at lower cost.
- Try a simpler formula or a recurrence for successive terms. Check accumulated error against the [tolerance](#tolerance).

## Search

- Fix every value the request prescribes, and search only the freedom that remains.
- Compute the ranges the limits allow before you search. An empty range proves a request infeasible only if each limit's range holds every value that limit allows.
- Choose a branch, such as the side an elbow bends to, once for all the keys it serves.
- Prune or stream combinatorial search spaces lazily with certified outward-rounded bounds; skip a candidate untested only when a bound proves that it fails or loses.
- Start from a closed-form estimate or, within one preparation, from the previous key. Never start from the last call's result, because equal inputs would then give different results.
- Put limits inside the solve. Never clamp a solution afterwards.

## Linear systems

- Use linear programming for a linear objective under linear constraints. Within one preparation, start the next program from the previous basis only if it remains valid and preserves the choice among ties.
- Split independent or block-diagonal subsystems by connected components and solve each block at its own size instead of assembling one coupled matrix.
- Share the matrix across right-hand sides and solve them together. Reuse the symbolic factorization while the sparsity pattern holds and the numeric factorization while the matrix stays the same.

## Tolerance

- Use the tolerance the request states. Only when none is given, derive it from what the consumer can show, such as a pixel of the closest view, or from an established engine. Never ask for more accuracy. The solver, the check and the splitting of time all read that one value. Where a later stage adds error, such as resampling, give each stage a share of it, and check the end result against the whole.
- A miss within the tolerance splits nothing, starts no round and is no finding.
- A loop of corrections must bring its largest miss down. When new misses of the same size keep appearing, the method is at fault. Repair it, and never answer with a smaller limit on the rounds.
- Keep an iteration budget as a guard against a hang. When it runs out, return the best solution with the error that remains.

## Accept

- Measure the error and every original limit on the values you publish. Prefer a candidate that meets every required limit to one with a smaller total error that misses a limit.
- Call a request infeasible only after a proof. When a start failed or a budget ran out, call it undecided.
