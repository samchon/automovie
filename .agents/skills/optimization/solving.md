# Solve and search

## Simplify

- Prepare common coefficients once. Use analytic derivatives where they replace finite differences at lower cost.
- Try simpler formulas, recurrences and bounded approximations before nested searches or iterative refinement. Check accumulated error against the [tolerance](#tolerance).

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
- Keep each root enclosed during refinement and reuse evaluations. Stop when the bound on the output error meets the tolerance. A small gap alone cannot bound the error in contact time.

## Linear systems

- Use linear programming for a linear objective under linear constraints. Within one preparation, start the next program from the previous basis only if it remains valid and preserves the choice among ties.
- Split independent or block-diagonal systems by connected component. Solve each block at its own size without assembling a coupled matrix.
- Within a coupled block, look for narrow bands or a few shared variables. Eliminate local variables first only if the pivots are stable and the reduced system costs less. Recover the requested variables and check the original equations.
- Share the matrix across right-hand sides and solve them together. Reuse the symbolic factorization while the sparsity pattern holds and the numeric factorization while the matrix stays the same.

## Tolerance

<!-- @reference [Unity 6000.0 recorder](https://github.com/Unity-Technologies/UnityCsReference/blob/6000.0/Editor/Mono/Animation/GameObjectRecorder.bindings.cs#L28-L36) [key reduction settings](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/Animations.CurveFilterOptions.html) use 0.5% for position, scale and float curves and 0.5° for rotation. -->

Set tolerances before choosing a method or writing tests. Apply these limits once to the final composed result. Accept errors at or below the limit and reject larger errors.

| Approximation | Error | Limit |
| --- | --- | --- |
| Rotation | Shortest angle between orientations, including twist | 0.5° |
| Position | Length of the displacement in a common local frame | 0.5% of the relevant reference extent |
| Size | Absolute difference | 0.5% of the reference size's magnitude |

- Compare directions alone only when twist is unconstrained. Equivalent orientations have zero error.
- Choose the extent from the reference geometry before optimizing. Never derive it from world coordinates or distance to the origin.
- For a zero reference, use a positive characteristic extent of the feature or its owner. Document the extent and use it across consumers. Report a missing reference if none is justified.
- Honor explicit constraints, exact requirements, events, decisions and physical checks independently. Derive missing limits for other quantities from their intended use and scale or an established engine under equivalent conditions.
- Allocate the error across stages, accounting for amplification by transforms, accumulation over steps, resampling and rounding. A 0.5° rotation moves a tip 200 mm from the axis by about 1.75 mm. This exceeds the 1 mm position limit for a 200 mm reference extent.
- Replace an unjustified test threshold with the applicable tolerance. Never choose a tolerance to fit a failing result.
- Minimize work within the tolerance. Require no precision beyond each stage's share for solving, checking and time subdivision.
- A miss within the tolerance splits nothing, starts no round and is no finding.
- After a full correction pass, the largest miss must shrink or stay equal with fewer ties. Fix a stall without lowering the round limit.
- Bound iterations. On exhaustion return the best available result with its residual and mark unresolved decisions as undecided.

## Accept

- Measure the error and every original limit on the values you publish. Prefer a candidate that meets every required limit to one with a smaller total error that misses a limit.
- Require proof of infeasibility. Report a failed start as undecided.
