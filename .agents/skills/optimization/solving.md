# Solve and search

## Simplify

- Prepare common coefficients once. Use analytic derivatives where they replace finite differences at lower cost.
- Try a simpler formula or a recurrence for successive terms. Check accumulated error against the [tolerance](#tolerance).

## Search

- Fix prescribed values and search only the remaining degrees of freedom.
- Compute feasible ranges before searching. An empty range proves infeasibility only if each limit's range includes every value it allows.
- Choose a branch, such as the side an elbow bends to, once for all the keys it serves.
- Prune or stream combinatorial searches lazily with certified outward-rounded bounds. Skip testing a candidate only if a bound proves it fails or loses.
- Start from a closed-form estimate or the previous key within one preparation. Never start from the last call's result, which would make equal inputs differ.
- Put limits inside the solve. Never clamp a solution afterwards.

## Root finding

- Split at jumps and changes of law. Check boundaries separately. On each continuous piece, isolate only roots that can affect the answer. Equal endpoint signs can hide a tangency or two crossings.
- For first contact, check the initial gap. If an earlier span remains unresolved, report first contact as undecided.
- When several conditions must hold together, intersect their feasible time intervals. Keep a shared endpoint only if every condition includes it. Recheck each original condition at the chosen time.
- Keep each root enclosed during refinement and reuse evaluations. Stop when the bound on the output error meets the [tolerance](#tolerance). A small gap alone cannot bound the error in contact time.

## Linear systems

- Use linear programming for a linear objective under linear constraints. Within one preparation, start the next program from the previous basis only if it remains valid and preserves the choice among ties.
- Split independent or block-diagonal systems by connected component. Solve each block at its own size without assembling a coupled matrix.
- Within a coupled block, look for narrow bands or a few shared variables. Eliminate local variables first only if the pivots are stable and the reduced system costs less. Recover the requested variables and check the original equations.
- Share the matrix across right-hand sides and solve them together. Reuse the symbolic factorization while the sparsity pattern holds and the numeric factorization while the matrix stays the same.

## Tolerance

- Set the tolerance before optimizing or writing tests. Honor any limit the user or contract specifies. Otherwise derive it from the intended use and scale or from an established engine under equivalent conditions.
- For visual approximations, allow differences viewers cannot discern in the closest view, at rest and in motion.
- Replace a test threshold that demands unjustified precision with the derived tolerance. Never set a tolerance to fit a failing result.
- Minimize work within that tolerance. Never demand greater accuracy. Use the same tolerance for solving, checking and time subdivision. If errors accumulate, allocate each stage a share and check the final result against the whole.
- A miss within the tolerance splits nothing, starts no round and is no finding.
- Each correction loop must reduce its largest miss. If equal misses keep appearing, repair the method. Never lower the round limit to compensate.
- Limit iterations to prevent hangs. On exhaustion return the best solution with its remaining error.

## Accept

- Measure the error and every original limit on the values you publish. Prefer a candidate that meets every required limit to one with a smaller total error that misses a limit.
- Require proof of infeasibility. Report failed starts and exhausted budgets as undecided.
