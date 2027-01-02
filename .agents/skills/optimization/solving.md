# Solve and search

Apply these methods only to a requested calculation. For animation, evaluate authored curves and attachments directly wherever they determine the pose. Keep any necessary geometric fitting within the affected channels during preparation. Never search for an equilibrium or replay a trajectory to answer a seek.

## Simplify

- Prepare common coefficients once. Use analytic derivatives where they replace finite differences at lower cost.
- Try simpler formulas, recurrences and bounded approximations before nested searches or iterative refinement. Check accumulated error against the [tolerance](#tolerance).

## Search

- Fix prescribed values and search only the remaining degrees of freedom.
- Compute feasible ranges before searching. Infer infeasibility from an empty range only if each limit's range includes every value it allows.
- Choose a branch once for all keys it serves.
- Prune or stream combinatorial searches lazily with certified outward-rounded bounds. Skip testing a candidate only if a bound proves it fails or loses.
- Start from a closed-form estimate or the previous key within one preparation. Never start from the last call's result.
- Enforce hard limits inside the solve. Never clamp a solution afterwards. When a contract permits a nearest result, measure its misses against the original limits.

## Root finding

- Split at jumps and changes of law. Check boundaries separately. On each continuous piece, isolate only roots that can affect the answer. Check for tangencies and multiple crossings even with equal endpoint signs.
- For first contact, check the initial gap. If an earlier span remains unresolved, report first contact as undecided.
- When several conditions must hold together, intersect their feasible time intervals. Keep a shared endpoint only if every condition includes it. Recheck each original condition at the chosen time.
- Keep each root enclosed during refinement and reuse evaluations. Stop when the bound on the output error meets the tolerance. Never infer a bound on contact time error from a small gap alone.

## Linear systems

- Use linear programming for a linear objective under linear constraints. Within one preparation, start the next program from the previous basis only if it remains valid and preserves the choice among ties.
- Split independent or block-diagonal systems by connected component. Solve each block at its own size without assembling a coupled matrix.
- Within a coupled block, look for narrow bands or a few shared variables. Eliminate local variables first only if the pivots are stable and the reduced system costs less. Recover the requested variables and check the original equations.
- Share the matrix across right-hand sides and solve them together. Reuse the symbolic factorization while the sparsity pattern holds and the numeric factorization while the matrix stays the same.

## Tolerance

Set tolerances before choosing a method or writing tests. Use the [spatial error limits](spatial-error.md) for rotation, position and size. Derive missing limits for other quantities from their intended use and scale or an established engine under equivalent conditions.

- Allocate the error across stages, accounting for amplification by transforms, accumulation over steps, resampling and rounding.
- Never choose a tolerance to fit a failing result.
- Stop solving, checking and subdividing once a result meets its stage's share of the tolerance. Never let a miss proven within its applicable tolerance trigger a split, a new round or a finding, and keep independent limits and exact decisions separate.
- After each full correction pass, require a smaller maximum miss or fewer misses tied at the same maximum. Fix a stall without lowering the round limit.
- Bound iterations. On exhaustion return the best available result with its residual and mark unresolved decisions as undecided.

## Accept

- Measure the error and every original limit on the values you publish. Prefer a candidate that meets every required limit to one with a smaller total error that misses a limit.
- Require proof of infeasibility. Report a failed start as undecided.
