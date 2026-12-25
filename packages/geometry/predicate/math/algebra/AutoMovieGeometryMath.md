# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.IBracketedCrossingProps.f

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`f` (src/math/algebra/AutoMovieGeometryMath.ts:2157) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `f` (src/math/algebra/AutoMovieGeometryMath.ts:2157) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `f` (src/math/algebra/AutoMovieGeometryMath.ts:2157) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.IBracketedCrossingProps.past

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`past` (src/math/algebra/AutoMovieGeometryMath.ts:2160) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `past` (src/math/algebra/AutoMovieGeometryMath.ts:2160) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `past` (src/math/algebra/AutoMovieGeometryMath.ts:2160) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.ICheckedCrossingProps.f

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`f` (src/math/algebra/AutoMovieGeometryMath.ts:2151) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `f` (src/math/algebra/AutoMovieGeometryMath.ts:2151) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `f` (src/math/algebra/AutoMovieGeometryMath.ts:2151) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.ISimplexCharge.charge

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`charge` (src/math/algebra/AutoMovieGeometryMath.ts:958) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `charge` (src/math/algebra/AutoMovieGeometryMath.ts:958) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `charge` (src/math/algebra/AutoMovieGeometryMath.ts:958) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.acos

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`acosBinary64`, `arcSineExcess`, `highHalf`, `highWord`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`acosBinary64`, `arcSineExcess`, `highHalf`, `highWord`) was read in full. Method: port of V8 13.6.233.17 / fdlibm `e_acos.c` (`@reference` V8 / fdlibm) using published IEEE-754 word thresholds, rational approximation `arcSineExcess` and pi-split constants (`< 1 ulp` error, `NaN` outside `[-1, 1]`). No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on in-domain values (`acos(0.5) == pi/3`) and out-of-domain `NaN` (`acos(-2)`).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.addPositiveModulo

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`addPositiveModulo`, `addPositiveModulo`, `positiveModulo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `addPositiveModulo` (src/math/algebra/AutoMovieGeometryMath.ts:228) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`addPositiveModulo`, `addPositiveModulo`, `positiveModulo`) was read in full. Method: the stated arithmetic definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts across neutral-zero offsets, wrap-around sums and positive periods.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.addQuadraticProduct

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`addCompensatedProduct`, `SPLIT_FACTOR`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`addCompensatedProduct`, `SPLIT_FACTOR`, `powBinary64`) was read in full. Method: Ogita, Rump & Oishi (2005) Algorithms 3.1, 3.3 and 5.3 error-free Dekker TwoProduct (`SPLIT_FACTOR = 2^27 + 1`) and Knuth TwoSum accumulation with exact power-of-two overflow guards (`2^1020`, `2^996`, `2^±4`, `2^±28`). No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts preserving `+1` across `1e16 + 1 - 1e16` cancellation.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.adjacentFloat64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`adjacentFloat64`, `overflowsBinary64`, `powBinary64`, `SolverRefusal`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`adjacentFloat64`, `overflowsBinary64`, `powBinary64`) was read in full. Method: Rump, Zimmermann, Boldo & Melquiond (2009) Algorithm 2 / Theorem 2.3 (`2^-53 * (1 + eps)` above `2^-969`) and exact IEEE-754 64-bit word stepping (`double-bits` `02e179f4`) for subnormals/tiny values, throwing `SolverRefusal('nonfinite')` on nonfinite input or stepping past `Number.MAX_VALUE`. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts stepping from `0`, `1`, and refusing `Infinity` and stepping past `Number.MAX_VALUE`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.admitQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`admitQuadraticProgram`, `admitQuadraticVector`, `admitQuadraticScalar`, `QUADRATIC_INFINITY`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. Admission is decided solely by program dimensions, finiteness, bounds and `QUADRATIC_INFINITY`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`admitQuadraticProgram`, `admitQuadraticVector`, `admitQuadraticScalar`, `QUADRATIC_INFINITY`) was read in full. Method: deterministic pre-assembly structural validation enforcing `1 <= n <= 0x7fffffff` (int32 max), `m <= 0x7fffffff`, finite coefficients strictly below `QUADRATIC_INFINITY = 1e30`, nonnegative diagonal, unique integer row indices and ordered bounds. Throws on any violation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on valid programs plus refusals for `NaN` diagonal and non-integer row index.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.asin

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`asinBinary64`, `arcSineExcess`, `highHalf`, `highWord`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`asinBinary64`, `arcSineExcess`, `highHalf`, `highWord`) was read in full. Method: port of V8 13.6.233.17 / fdlibm `e_asin.c` (`@reference` V8 / fdlibm) using published IEEE-754 word thresholds, `arcSineExcess` and pi-split constants (`< 1 ulp` error, `NaN` outside `[-1, 1]`). No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on in-domain values (`asin(0.5) == pi/6`) and out-of-domain `NaN` (`asin(2)`).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.assembleQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`assembleQuadraticProgram`, `admitQuadraticProgram`, `admitQuadraticVector`, `admitQuadraticScalar`, `QUADRATIC_INFINITY`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the admitted sparse rows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`assembleQuadraticProgram`, `admitQuadraticProgram`, `admitQuadraticVector`, `admitQuadraticScalar`, `QUADRATIC_INFINITY`) was read in full. Method: two-pass row-to-CSC transposition after `admitQuadraticProgram`, mapping null bounds to `±QUADRATIC_INFINITY` (`1e30`). No tolerance or unbounded iteration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts checking CSC column pointers and null lower-bound mapping to `-1e30`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.atan2

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`atan2Binary64`, `atanBinary64`, `highWord`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`atan2Binary64`, `atanBinary64`, `highWord`) was read in full. Method: port of V8 13.6.233.17 / fdlibm `e_atan2.c` and `s_atan.c` (`@reference` V8 / fdlibm) using published polynomial coefficients, anchor table and exponent-difference thresholds (`60`, `20`). No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts across opposite quadrants (`(+1,+1)` and `(-1,-1)`).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.bracketedBisection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bracketedBisection`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the predicate, bracket ends, tolerance and requested side.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bracketedBisection`) was read in full. Method: binary bisection with overflow-safe midpoint `lo/2 + hi/2` when `|lo|` or `|hi| > Number.MAX_VALUE / 2`, stopping at adjacent binary64 values or `|hi - lo| <= tolerance`. Throws for nonpositive/`NaN` tolerance; no constant beyond 0 to 2.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts across scales (`1e-2` to `1e2`) plus zero and `NaN` tolerance refusals.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.bracketedCrossing

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bracketedCrossing`, `searchBracketedCrossing`, `foldRootSearch`, `refuseRootSearch`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the crossing props.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bracketedCrossing`, `searchBracketedCrossing`, `foldRootSearch`, `refuseRootSearch`) was read in full. Method: Illinois regula falsi (`limit = 64`, Dowell & Jarratt 1971) followed by bisection to close the final bracket to `high - low <= tolerance` (or adjacent binary64 doubles) preserving threshold side.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts across scales (`1e-2` to `1e2`) confirming final bracket encloses the crossing within tolerance.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.bracketedMinimum

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bracketedMinimum`, `GOLDEN_SHARE`, `MINIMUM_ARGUMENT_TOLERANCE`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the objective, bracket, tolerance, limit and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bracketedMinimum`, `GOLDEN_SHARE`, `MINIMUM_ARGUMENT_TOLERANCE`) was read in full. Method: Brent's 1973 derivative-free `localmin` (parabolic interpolation safeguarded by golden-section steps; `GOLDEN_SHARE = (3 - sqrt(5))/2`, `MINIMUM_ARGUMENT_TOLERANCE = sqrt(Number.EPSILON)`). Throws for nonpositive/`NaN` tolerance and stops cleanly at caller `limit`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on shifted quadratics across scales (`1e-2` to `1e2`) plus zero and `NaN` tolerance refusals.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.bracketedRoot

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bracketedRoot`, `bracketedRootSearch`, `foldRootSearch`, `refuseRootSearch`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the function, bracket, tolerance and evaluation limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bracketedRoot`, `bracketedRootSearch`, `foldRootSearch`, `refuseRootSearch`) was read in full. Method: Illinois regula falsi (Dowell & Jarratt 1971) with midpoint fallback and default evaluation limit `64` (throwing on limit exhaustion, same-sign ends or nonpositive/`NaN` tolerance).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on cubic roots across scales (`1e-2` to `1e2`) and same-sign bracket refusal.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.bracketedRootSearch

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bracketedRootSearch`, `foldRootSearch`, `refuseRootSearch`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the partial function, bracket, tolerance and limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bracketedRootSearch`, `foldRootSearch`, `refuseRootSearch`) was read in full. Method: Illinois regula falsi (Dowell & Jarratt 1971) returning structured `evaluation` or `limit` refusals (default limit `64`) without throwing on null samples; throws on same-sign ends or nonpositive/`NaN` tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts across scales (`1e-2` to `1e2`) and null-sample refusal returning `success: false`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.checkedCrossing

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`searchBracketedCrossing`, `foldRootSearch`, `refuseRootSearch`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the checked crossing props.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`searchBracketedCrossing`, `foldRootSearch`, `refuseRootSearch`) was read in full. Method: Illinois regula falsi (`limit = 64`, Dowell & Jarratt 1971) plus bisection forwarding structured sample refusals and warnings from `props.f`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts across scales (`1e-2` to `1e2`) and sample failure propagation (`success: false`).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.clamp

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`clamp`, `clamp`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `clamp` (src/math/algebra/AutoMovieGeometryMath.ts:1759) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`clamp`, `clamp`) was read in full. Method: the stated arithmetic definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts below, inside and above `[low, high]`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.clampUnitInterval

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`clampUnitInterval`, `clampUnitInterval`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `clampUnitInterval` (src/math/algebra/AutoMovieGeometryMath.ts:522) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`clampUnitInterval`, `clampUnitInterval`) was read in full. Method: the stated arithmetic definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts below 0, inside `[0, 1]` and above 1.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.closestPointsBetweenSegments

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`closestPointsBetweenSegments`, `prepareClosestSegment`, `closestPreparedSegmentPoints`, `solveClosestSegmentParameters`, `segmentResidualDistance`, `clampUnitInterval`, `hypotBinary64`, `overflowsBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`closestPointsBetweenSegments`, `solveClosestSegmentParameters`, `closestPreparedSegmentPoints`) was read in full. Method: Eberly (2023) constrained-quadratic segment proximity over `[0, 1]^2` minimizing all 4 boundary edges plus the clipped stationary residual line under max-component scaling and `hypotBinary64`; overflows throw. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on skew 3D segments checking exact witness coordinates and distance.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.cofactorJacobian

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`cofactorJacobian`, `readJacobianCofactor`, `representableBinary64`, `create`, `cross`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the 9 Jacobian entries.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`cofactorJacobian`, `readJacobianCofactor`, `representableBinary64`, `create`, `cross`) was read in full. Method: exact 3x3 column cross-product cofactor matrix `det(J) J^-T` and scalar triple product determinant (`9` is the 3x3 entry count), refusing wrong length, nonpositive or overflowing determinants. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on a positive diagonal 3x3 Jacobian plus refusals on wrong length and negative determinant.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.cos

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`cosBinary64`, `reduceAngle`, `reduceGreatAngle`, `cosineNearZero`, `sineNearZero`, `highWord`, `powerOfTwo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`cosBinary64`, `reduceAngle`, `reduceGreatAngle`, `cosineNearZero`, `sineNearZero`) was read in full. Method: port of V8 13.6.233.17 / fdlibm `s_cos.c`, `e_rem_pio2.c`, `k_rem_pio2.c` (Payne-Hanek argument reduction) and `k_cos.c`/`k_sin.c` (`@reference` V8 / fdlibm; `< 1 ulp` error, `NaN` on infinity).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts at `0` and `pi/3`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createMeshEdgeKey

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`createMeshEdgeKey`, `createMeshEdgeKey`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `createMeshEdgeKey` (src/math/algebra/AutoMovieGeometryMath.ts:724) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`createMeshEdgeKey`, `createMeshEdgeKey`) was read in full. Method: a base-vertexCount pair encoding while exact in safe integers, a delimited pair beyond, as stated. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts across small integer-packed vertex counts, large string-encoded vertex counts, direction sensitivity and negative-count refusal.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createMeshPhysicalPartitionMatcher

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`createMeshPhysicalPartitionMatcher`, `resolveMeshPhysicalVertices`, `weldedDegenerateTriangles`, `triangleIndicesOf`, `admitTriangleIndicesOf`, `triangleIndicesFailure`, `refuseGeometry`, `readGeometryFailureReason`, `prepareSameSequence`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`createMeshPhysicalPartitionMatcher` and its mesh partition helpers) was read in full. Method: snapshots triangle indices, resolved physical vertex partition, source labels and welded degenerate triangle ordinals, comparing candidates elementwise and returning `false` on malformed candidates. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts accepting identical partitions and rejecting reordered triangle indices.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createQuadraticConicProgram

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`createQuadraticConicProgram`, `QUADRATIC_INFINITY`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the sparse quadratic program.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`createQuadraticConicProgram`, `QUADRATIC_INFINITY`) was read in full. Method: interval-to-cone expansion placing equalities first followed by finite upper/negated-lower inequalities (`±QUADRATIC_INFINITY = ±1e30`, throwing if expanded CSC exceeds int32 `0x7fffffff`), sorting each column ascending by conic row. No tolerance or unbounded iteration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts checking equality count and expanded inequality row count on mixed equality, two-sided and one-sided rows.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createQuadraticConstraintBasis

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `createQuadraticConstraintBasis` holds 12 declarations (294 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:639 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `createQuadraticConstraintBasis` holds 12 declarations (294 lines) and was not read in full. 3 of 12 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `createQuadraticConstraintBasis` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/quadratic-program/quadraticProgram/createQuadraticConstraintBasis.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:639 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createQuadraticFactor

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `createQuadraticFactor` holds 88 declarations (4842 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:672 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `createQuadraticFactor` holds 88 declarations (4842 lines) and was not read in full. 14 of 88 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/quadratic-program/prepareKktFactor.ts:45), `4` (src/internal/quadratic-program/prepareKktFactor.ts:128), `5` (src/internal/quadratic-program/prepareKktFactor.ts:134), `32` (src/internal/quadratic-program/prepareKktFactor.ts:223) (76 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `createQuadraticFactor` (src/internal/quadratic-program/prepareKktFactor.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/math/algebra/AutoMovieGeometryMath.ts:672 and name it here.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.createQuadraticMemory

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`createQuadraticMemory`, `createQuadraticMemory`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `createQuadraticMemory` (src/math/algebra/AutoMovieGeometryMath.ts:699) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`createQuadraticMemory`, `createQuadraticMemory`) was read in full. Method: 8-byte aligned `ArrayBuffer` allocation capped at `0xffffffff` (`2^32 - 1` bytes, the maximum unsigned 32-bit byte offset representable in the solver's 32-bit workspace addressing, documented in `src/internal/quadratic-program/quadraticProgram/createQuadraticMemory.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts verifying zero-initialized aligned float64 storage and nonpositive-byte refusal.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.decomposeFiniteBinary64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`decomposeFiniteBinary64`, `decomposeFiniteBinary64`, `FRACTION_MASK`, `IMPLICIT_BIT`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `decomposeFiniteBinary64` (src/math/algebra/AutoMovieGeometryMath.ts:1010) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`decomposeFiniteBinary64`, `decomposeFiniteBinary64`, `FRACTION_MASK`, `IMPLICIT_BIT`) was read in full. Method: the IEEE 754 binary64 field layout; the exponent -1074 of subnormals is stated. Its numerals above 3 are those of that definition: `1074` (src/internal/binary64/binary64Operations/decomposeFiniteBinary64.ts:15), `8` (src/internal/binary64/binary64Operations/decomposeFiniteBinary64.ts:16), `1075` (src/internal/binary64/binary64Operations/decomposeFiniteBinary64.ts:28).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on zero and signed normal values verifying exact `significand * 2^exponent` reconstruction.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.decomposeSingularMatrix

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`decomposeSingularMatrix`, `hypotBinary64`, `overflowsBinary64`, `SolverRefusal`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`decomposeSingularMatrix`, `hypotBinary64`, `overflowsBinary64`) was read in full. Method: cyclic one-sided Jacobi SVD (`@reference` LAPACK `DGESVJ`) with `tol = max(64, height) * Number.EPSILON`, `nullCutoff = 8 * Number.EPSILON * max(height, width)`, caller `maxSweeps`/`maxEntries` budgets, rescaling `1e-280..1e280` overflow guard and `8 * tol` reconstruction check throwing `SolverRefusal` on violation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on a 3x2 matrix verifying exact singular values `(5, 2)`, numerical rank, residual bound and empty-matrix refusal.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.degrees

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`degrees`, `degrees`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `degrees` (src/math/algebra/AutoMovieGeometryMath.ts:1723) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`degrees`, `degrees`) was read in full. Method: the degree-radian definition, cited as three.js `MathUtils.radToDeg`. Its numerals above 3 are those of that definition: `180` (src/internal/scalar-arithmetic/scalarArithmetic/degrees.ts:9).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts verifying `degrees(pi) == 180`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.delaunayNeighbours

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`delaunayNeighbours`, `delaunayNeighboursImplementation`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `delaunayNeighbours` (src/math/algebra/AutoMovieGeometryMath.ts:1850) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`delaunayNeighbours`, `delaunayNeighboursImplementation`) was read in full. Method: collecting the other corners of each tetrahedron. Its numerals above 3 are those of that definition: `4` (src/internal/delaunay/delaunayTetrahedra/delaunayNeighboursImplementation.ts:15).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts verifying ascending neighbour lists on a 4-vertex tetrahedron.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.delaunayVolume

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`delaunayVolume`, `delaunayVolumeImplementation`, `dot`, `cross`, `subtract`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `delaunayVolume` (src/math/algebra/AutoMovieGeometryMath.ts:1858) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`delaunayVolume`, `delaunayVolumeImplementation`, `dot`, `cross`, `subtract`) was read in full. Method: the scalar triple product. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts verifying signed `6 * volume` on an orthogonal tetrahedron.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.determinantMatrix3

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`determinantMatrix3`, `DETERMINANT_PRODUCTS`, `decomposeFiniteBinary64`, `powBinary64`, `overflowsBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`determinantMatrix3`, `DETERMINANT_PRODUCTS`, `decomposeFiniteBinary64`, `powBinary64`) was read in full. Method: 6-term Leibniz 3x3 determinant with `64 * Number.EPSILON * permanent` binary64 error filter and exact BigInt dyadic fallback (`53`-bit significand shift, `-1022` normal floor); throws on wrong length or non-representable nonzero magnitude. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on nonsingular, singular and malformed-length inputs.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.equilibrateQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`equilibrateQuadraticCoefficients`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the conic program and stated Ruiz scaling bounds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`equilibrateQuadraticCoefficients`) was read in full. Method: bounded Ruiz L-infinity matrix equilibration (`src/internal/quadratic-program/equilibrateQuadraticCoefficients.ts`, citing Ruiz 2001 RAL-TR-2001-034 and Clarabel Goulart & Chen 2024): 10 passes with cumulative scale factors clamped to `[1e-4, 1e4]`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts confirming preserved dimensions and scale factors bounded within `[1e-4, 1e4]`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.exp

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`expBinary64`, `highWord`, `powerOfTwo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`expBinary64`, `highWord`, `powerOfTwo`) was read in full. Method: port of V8 13.6.233.17 / fdlibm `e_exp.c` (`@reference` V8 / fdlibm) using published overflow/underflow cutoffs, `ln 2` split constants, degree-10 Remez polynomial and exact `powerOfTwo` scaling (`< 1 ulp` error). No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts at `0` and round-tripped with `log` at `2.5`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.fitsBinary64Product

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`fitsBinary64Product`, `fitsBinary64Product`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `fitsBinary64Product` (src/math/algebra/AutoMovieGeometryMath.ts:1789) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`fitsBinary64Product`, `fitsBinary64Product`) was read in full. Method: the stated arithmetic definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on safe (`1e100 * 1e100`) and overflowing (`1e200 * 1e200`) products.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.hullDistance2D

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`measureHullDistance2D`, `preparePointInHull`, `segmentSegmentDistance`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`measureHullDistance2D`, `preparePointInHull`, `segmentSegmentDistance`) was read in full. Method: containment check then all-pairs XZ facet distance (`@reference` JTS `DistanceOp`), returning `Infinity` if either hull is empty and `0` when intersecting. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts for separated, overlapping and empty hulls.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.hypot

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`hypot`, `hypotBinary64` and its binary64 scaling helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the coordinate arguments and binary64 exponent bounds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`hypot`, `hypotBinary64`) was read in full. Method: exponent-rescaled IEEE-754 Euclidean norm avoiding intermediate overflow/underflow using exact power-of-two scaling constants (`450`, `500`, `600`). No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on 2D `(3, 4)`, 3D `(2, 3, 6)` and overflow-prone `(1e200, 1e200)`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.interpolateTrianglePoint

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`interpolateTrianglePoint`, `adjacentFloat64`, `add`, `scale`, `create`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`interpolateTrianglePoint`, `adjacentFloat64`) was read in full. Method: barycentric combination `sum(w_i p_i)` after verifying 3 finite nonnegative weights whose outward-rounded binary64 sum (`adjacentFloat64`) encloses `1`. Throws on invalid count, negative/nonfinite weights or missing unit enclosure. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on valid barycentric weights and `NaN` weight refusal.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.kaiserBesselI0

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`kaiserBesselI0`, `kaiserBesselI0`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `kaiserBesselI0` (src/math/algebra/AutoMovieGeometryMath.ts:187) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`kaiserBesselI0`, `kaiserBesselI0`) was read in full. Method: ascending power series for `I_0(x)` (`src/internal/special-functions/bessel/kaiserBesselI0.ts`, citing Abramowitz and Stegun §9.6.10 / DLMF 10.25.2), stopping at `term <= sum * 1e-21` (well below binary64 `Number.EPSILON`), with finite domain `|x| <= 700` and overflow to `Infinity` stated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts at 0, 1 (against reference I0(1)) and even symmetry `I0(-3) === I0(3)`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.linearColorToSrgbHex

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`linearColorToSrgbHex`, `srgbHexChannel`, `linearChannelToSrgb`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`linearColorToSrgbHex`, `srgbHexChannel`, `linearChannelToSrgb`, `powBinary64`) was read in full. Method: IEC 61966-2-1 sRGB opto-electronic transfer function (`0.0031308`, `12.92`, `1.055`, `0.055`, `1 / 2.4`) via `powBinary64` clamped to `[0, 1]` and quantized to 8-bit `255` hex channels. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts round-tripping an RGB triple with `srgbHexToLinearColor`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.log

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`logBinary64`, `highWord`, `withHighWord`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`logBinary64`, `highWord`, `withHighWord`) was read in full. Method: port of V8 13.6.233.17 / fdlibm `e_log.c` (`@reference` V8 / fdlibm) using subnormal normalization `2^54`, `[sqrt(1/2), sqrt(2)]` reduction and degree-14 rational polynomial (`< 1 ulp` error, `-Infinity` at `0`, `NaN` below `0`). No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts against `exp(2.5)` and out-of-domain `NaN` (`log(-1)`).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.measureQuadraticState

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`measureQuadraticState`, `createQuadraticResiduals`, `measureQuadraticIterate`, `scaledNorm`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the conic program and iterate state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`measureQuadraticState`, `createQuadraticResiduals`, `measureQuadraticIterate`, `scaledNorm`) was read in full. Method: Clarabel homogeneous self-dual QP residuals, gap and infeasibility metrics (`src/internal/quadratic-program/quadraticProgram/measureQuadraticIterate.ts`, citing Clarabel.rs `residuals.rs`/`info.rs`) with overflow-safe scaled Euclidean norms (`8` is the scratch slot count in `dots`/`metrics`). No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on a primal-feasible iterate checking zero primal residual and finite objective.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.midpoint

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`midpoint`, `midpoint`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `midpoint` (src/math/algebra/AutoMovieGeometryMath.ts:923) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`midpoint`, `midpoint`) was read in full. Method: the stated arithmetic definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts across ordinary intervals and extreme `[-1e308, 1e308]` without sum overflow.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.minimizeSimplexQuadratic

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `minimizeSimplexQuadratic` holds 10 declarations (362 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:939 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `minimizeSimplexQuadratic` holds 10 declarations (362 lines) and was not read in full. 3 of 10 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `16` (src/internal/optimization/minimizeSimplexQuadratic.ts:71), `8` (src/internal/optimization/minimizeSimplexQuadratic.ts:71), `20` (src/internal/optimization/minimizeSimplexQuadratic.ts:73), `0.5` (src/internal/optimization/minimizeSimplexQuadratic.ts:159) (12 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `minimizeSimplexQuadratic` (src/internal/optimization/minimizeSimplexQuadratic.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/math/algebra/AutoMovieGeometryMath.ts:939 and name it here.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.mixSeed

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`mixSeed`, `mixSeed`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `mixSeed` (src/math/algebra/AutoMovieGeometryMath.ts:968) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`mixSeed`, `mixSeed`) was read in full. Method: the `lowbias32` steps and constants, cited to skeeto/hash-prospector with `@reference`. Its numerals above 3 are those of that definition: `4_294_967_296` (src/internal/numeric-seeds/seedMixing/mixSeed.ts:11), `16` (src/internal/numeric-seeds/seedMixing/mixSeed.ts:13), `0x7feb352d` (src/internal/numeric-seeds/seedMixing/mixSeed.ts:13), `15` (src/internal/numeric-seeds/seedMixing/mixSeed.ts:14), `0x846ca68b` (src/internal/numeric-seeds/seedMixing/mixSeed.ts:14).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts verifying deterministic distinct mixing across distinct salts.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.orderQuadraticMatrix

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`orderKktPattern`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the sparse KKT adjacency graph.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`orderKktPattern`) was read in full. Method: George & Liu (1989, SIAM Rev. 31(1):1-19) quotient-graph minimum-degree ordering with exact tie-breaking by original ordinal, flat CSR adjacency, 4-ary min-heap, 256-slot (`SET_CACHE_MASK = 255`) exact element-set cache (FNV-1a constants `2166136261`, `16777619`, pair multiplier `31`) and initial `1024`-entry arena pool. No tolerance or approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts confirming an exact bijection permutation over all `n + m` KKT indices.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.orient2d

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`orient2d`, `orient2d`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `orient2d` (src/math/algebra/AutoMovieGeometryMath.ts:1773) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`orient2d`, `orient2d`) was read in full. Method: the stated arithmetic definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts across CCW, CW and collinear 2D triples.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.orientDelaunayTetrahedron

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`orientDelaunayTetrahedronImplementation`, `orient3d` and its exact BigInt dyadic fallback) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`orientDelaunayTetrahedronImplementation`, `orient3d`) was read in full. Method: exact Shewchuk adaptive-precision `orient3d` sign test (with safe-exponent BigInt fallback), swapping the first two vertices when `orient3d > 0` so signed right-hand volume is nonnegative. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts flipping a negatively oriented tetrahedron to positive orientation.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.overflowsBinary64

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`overflowsBinary64`, `overflowsBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `overflowsBinary64` (src/math/algebra/AutoMovieGeometryMath.ts:994) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`overflowsBinary64`, `overflowsBinary64`) was read in full. Method: the overflow result of IEEE 754-2019 section 7.4, cited. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on `+Infinity`, `-Infinity` and finite `1e308`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.periodicWidth

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`periodicWidth`, `periodicWidth`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `periodicWidth` (src/math/algebra/AutoMovieGeometryMath.ts:1803) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`periodicWidth`, `periodicWidth`) was read in full. Method: the stated arithmetic definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts across interior and wrap-around knot segments.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.pinnedElasticaChord

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `pinnedElasticaChord` holds 26 declarations (250 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1813 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `pinnedElasticaChord` holds 26 declarations (250 lines) and was not read in full. 11 of 26 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0.5` (src/internal/special-functions/ellipticIntegrals/firstKind.ts:24), `0.0001535525773010133` (src/internal/special-functions/ellipticIntegrals/ELLPE_P.ts:8), `0.0025088849216360204` (src/internal/special-functions/ellipticIntegrals/ELLPE_P.ts:8), `0.008687868165658896` (src/internal/special-functions/ellipticIntegrals/ELLPE_P.ts:8) (65 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `pinnedElasticaChord` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/elastic-curves/pinnedElastica/pinnedElasticaChord.test.ts, src/internal/elastic-curves/pinnedElastica/preparePinnedElasticaParameter.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:1813 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.pinnedElasticaCurvature

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `pinnedElasticaCurvature` holds 23 declarations (186 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1830 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `pinnedElasticaCurvature` holds 23 declarations (186 lines) and was not read in full. 7 of 23 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/elastic-curves/pinnedElastica/pinnedElasticaCurvature.ts:10), `0.5` (src/internal/special-functions/ellipticIntegrals/firstKind.ts:24), `0.00013798286460627325` (src/internal/special-functions/ellipticIntegrals/ELLPK_P.ts:8), `0.002280257240058756` (src/internal/special-functions/ellipticIntegrals/ELLPK_P.ts:8) (45 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `pinnedElasticaCurvature` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/elastic-curves/pinnedElastica/pinnedElasticaCurvature.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:1830 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.polishQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `polishQuadraticProgram` holds 65 declarations (1601 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1140 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `polishQuadraticProgram` holds 65 declarations (1601 lines) and was not read in full. 8 of 65 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/binary64/binary64Operations/adjacentFloat64.ts:43), `0xffffffff` (src/internal/binary64/binary64Operations/adjacentFloat64.ts:45), `969` (src/internal/binary64/binary64Operations/adjacentFloat64.ts:6), `53` (src/internal/binary64/binary64Operations/adjacentFloat64.ts:5) (64 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `polishQuadraticProgram` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/quadratic-program/quadraticProgram/polishQuadraticProgram.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:1140 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.polynomialUnitRoots

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `polynomialUnitRoots` holds 36 declarations (960 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1179 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `polynomialUnitRoots` holds 36 declarations (960 lines) and was not read in full. 6 of 36 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/exact-polynomials/polynomialUnitRoots.ts:38), `31` (src/internal/exact-polynomials/motionKeyFraction/toMotionKeyFraction.ts:19), `63` (src/internal/exact-polynomials/motionKeyFraction/toMotionKeyFraction.ts:20), `4294967296` (src/internal/exact-polynomials/motionKeyFraction/toMotionKeyFraction.ts:20) (11 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `polynomialUnitRoots` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/exact-polynomials/polynomialUnitRoots.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:1179 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.positiveModulo

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`positiveModulo`, `positiveModulo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `positiveModulo` (src/math/algebra/AutoMovieGeometryMath.ts:1191) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`positiveModulo`, `positiveModulo`) was read in full. Method: the stated arithmetic definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts across negative values and `-0` normalization to `+0`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.pow

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`powBinary64` and its IEEE-754 word helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`powBinary64`) was read in full. Method: port of V8 13.6.233.17 `legacy::pow` / fdlibm `e_pow.c` (`@reference` V8 / fdlibm) preserving ECMAScript special cases 1-19 and published split-precision log2/exp2 polynomial constants. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on integer (`3^4`) and fractional (`9^0.5`) exponents.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareClosestPointOnSegmentXZ

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareClosestPointOnSegmentXZ`, `prepareClosestSegment`, `closestPreparedSegmentPoints`, `solveClosestSegmentParameters`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareClosestPointOnSegmentXZ`, `closestPreparedSegmentPoints`) was read in full. Method: exact axis-clamping shortcut for horizontal X/Z-aligned segments and Eberly (2023) point-to-segment witness projection in the `y = 0` plane otherwise. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts for interior and clamped horizontal projections.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareConvexHull2D

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareConvexHull2D`, `dedupeXZ`, `prepareVertices`, `prepareSortedPlanarHull`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the projected `(x, z)` coordinates.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareConvexHull2D`, `dedupeXZ`, `prepareVertices`, `prepareSortedPlanarHull`) was read in full. Method: Andrew's monotone chain (1979) on deduplicated lexicographically sorted XZ points, preserving degenerate `<= 2`-point and collinear sets. No constant beyond 0 to 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on a 6-point set with interior and duplicate XZ vertices.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareCubicHermiteValue

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareCubicHermiteValue`, `cubicHermiteValue`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the endpoints, tangents, span and unit parameter `u`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareCubicHermiteValue`, `cubicHermiteValue`) was read in full. Method: glTF 2.0 cubic Hermite basis `(2u^3 - 3u^2 + 1) p0 + (u^3 - 2u^2 + u) dt m0 + (-2u^3 + 3u^2) p1 + (u^3 - u^2) dt m1`. No constant beyond 0 to 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts at endpoints `u = 0, 1` and midpoint `u = 0.5` on a scaled span.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareDecomposeSwingTwist

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSplitSwingTwist`, `prepareSwingTwistProjection`, `normalize`, `multiply`, `inverse`, `identity`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSplitSwingTwist`, `prepareSwingTwistProjection`) was read in full. Method: Dobrowolski (2015, arXiv:1506.05481) Clifford-algebra swing-twist split `q = swing * twist`, projecting vector part onto the unit axis and returning identity twist when projection norm `< 1e-12`. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on a pure Y-twist rotation confirming identity swing.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareDelaunayCircumscribes

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareDelaunayCircumscribes` holds 30 declarations (1575 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1877 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareDelaunayCircumscribes` holds 30 declarations (1575 lines) and was not read in full. 14 of 30 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `7` (src/internal/binary64/orient3d.ts:10), `56` (src/internal/binary64/orient3d.ts:10), `4` (src/internal/binary64/orient3d.ts:135), `8` (src/internal/binary64/orient3d.ts:138) (27 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `prepareDelaunayCircumscribes` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/delaunay/delaunayTetrahedra/prepareDelaunayCircumscribesImplementation.test.ts, src/internal/delaunay/delaunayTetrahedra/tetrahedralizeDelaunay.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:1877 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareEqualityQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareEqualityQuadraticProgram` holds 109 declarations (6417 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1576 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareEqualityQuadraticProgram` holds 109 declarations (6417 lines) and was not read in full. 19 of 109 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/quadratic-program/quadraticProgram/prepareEqualityQuadraticProgram.ts:84), `0x7fffffff` (src/internal/quadratic-program/quadraticProgram/createQuadraticConicProgram.ts:85), `10` (src/internal/quadratic-program/equilibrateQuadraticCoefficients.ts:36), `1e-4` (src/internal/quadratic-program/equilibrateQuadraticCoefficients.ts:60) (94 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `prepareEqualityQuadraticProgram` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/quadratic-program/quadraticProgram/prepareEqualityQuadraticProgram.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:1576 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareFitRigidMeshTransform

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareFitRigidMeshTransform` holds 106 declarations (1262 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:855 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareFitRigidMeshTransform` holds 106 declarations (1262 lines) and was not read in full. 13 of 106 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `9` (src/internal/rigid-transforms/rigidMotionGeometry/prepareFitRigidMeshTransform.ts:69), `24` (src/internal/rigid-transforms/rigidMotionGeometry/prepareFitRigidMeshTransform.ts:101), `4` (src/internal/rigid-transforms/rigidMotionGeometry/prepareFitRigidMeshTransform.ts:103), `8` (src/internal/rigid-transforms/rigidMotionGeometry/prepareFitRigidMeshTransform.ts:141) (203 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `prepareFitRigidMeshTransform` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/rigid-transforms/rigidMotionGeometry/prepareFitRigidMeshTransform.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:855 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareLinearSystem

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareDenseSolver`, `prepareDenseSolverPair`, `eliminateDenseRows`, `prepareBackSubstituteDense`, `preparePivotGate`, `roundingBound`, `NESTED_COORDINATE_OPERATIONS`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the matrix, right-hand side and pivot rounding gate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareDenseSolver`, `prepareDenseSolverPair`, `eliminateDenseRows`, `prepareBackSubstituteDense`, `preparePivotGate`, `roundingBound`, `NESTED_COORDINATE_OPERATIONS`) was read in full. Method: `PA = LU` partial-pivot Gaussian factorization with Higham (2002, Theorem 9.3) pivot rounding gate (`NESTED_COORDINATE_OPERATIONS = 64`), returning `null` when a pivot fails the gate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts verifying bit-identical agreement with `solveLinearSystem` and `null` on singular matrices.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareLinearSystemPair

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareDenseSolverPair`, `eliminateDenseRows`, `prepareBackSubstituteDense`, `preparePivotGate`, `roundingBound`, `NESTED_COORDINATE_OPERATIONS`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the matrix, right-hand sides and pivot rounding gate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareDenseSolverPair`, `eliminateDenseRows`, `prepareBackSubstituteDense`, `preparePivotGate`, `roundingBound`, `NESTED_COORDINATE_OPERATIONS`) was read in full. Method: `PA = LU` factorization solving both `Ax = b` and `A^T x = b` with Higham (2002, Theorem 9.3) pivot rounding gate (`NESTED_COORDINATE_OPERATIONS = 64`), returning `null` when a pivot fails the gate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts verifying both direct (`Ax = b`) and transposed (`A^T y = c`) solves plus `null` on singular matrices.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePinnedElasticaParameter

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `preparePinnedElasticaParameter` holds 70 declarations (832 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1818 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `preparePinnedElasticaParameter` holds 70 declarations (832 lines) and was not read in full. 14 of 70 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `40` (src/internal/elastic-curves/pinnedElastica/PINNED_ELASTICA_HIGHEST.ts:7), `64` (src/internal/numeric-search/bracketedSearch/bracketedRoot.ts:26), `1e-12` (src/internal/elastic-curves/pinnedElastica/PINNED_ELASTICA_TOLERANCE.ts:4), `0.5` (src/internal/special-functions/ellipticIntegrals/firstKind.ts:24) (118 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `preparePinnedElasticaParameter` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/elastic-curves/pinnedElastica/preparePinnedElasticaParameter.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:1818 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePinnedElasticaSlope

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `preparePinnedElasticaSlope` holds 102 declarations (974 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1823 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `preparePinnedElasticaSlope` holds 102 declarations (974 lines) and was not read in full. 18 of 102 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0.5` (src/internal/special-functions/ellipticIntegrals/firstKind.ts:24), `1e-9` (src/internal/special-functions/ellipticIntegrals/prepareJacobi.ts:26), `0.25` (src/internal/special-functions/ellipticIntegrals/prepareJacobi.ts:30), `0.9999999999` (src/internal/special-functions/ellipticIntegrals/prepareJacobi.ts:38) (215 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `preparePinnedElasticaSlope` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/elastic-curves/pinnedElastica/preparePinnedElasticaSlope.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:1823 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePointHullDistance

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`preparePointHullDistance`, `preparePointInHull`, `prepareClosestPointOnSegmentXZ`, `horizontalDistance`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`preparePointHullDistance`, `preparePointInHull`, `prepareClosestPointOnSegmentXZ`, `horizontalDistance`) was read in full. Method: returns `Infinity` for an empty hull, `0` when inside (`preparePointInHull`), else minimum XZ edge distance (`hypotBinary64`). No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts for interior, exterior and empty-hull cases.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePointInHull

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`preparePointInHull`, `prepareHullSide`, `nestedCoordinateRounding`, `roundingBound`, `NESTED_COORDINATE_OPERATIONS`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the hull vertices, query point and stated rounding bound.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`preparePointInHull`, `prepareHullSide`, `nestedCoordinateRounding`, `roundingBound`, `NESTED_COORDINATE_OPERATIONS`) was read in full. Method: CCW edge half-plane test with Higham (2002) ch. 3 rounding margin `2 * 64 * (eps / 2) * reach * edgeL1` (`NESTED_COORDINATE_OPERATIONS = 64`), returning `false` for hulls with fewer than 3 vertices.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts for interior, vertex, exterior points and `< 3`-vertex degenerate hulls.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePointSegmentDistance

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`preparePointSegmentLength`, `preparePointSegmentMeasurement`, `segmentResidualDistance`, `clampUnitInterval`, `hypotBinary64`, `overflowsBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`preparePointSegmentLength`, `preparePointSegmentMeasurement`, `segmentResidualDistance`) was read in full. Method: max-component-scaled orthogonal projection clamped to `[0, 1]` with `hypotBinary64` witness norm; ties favour start, overflows throw `RangeError`. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts for interior and endpoint-clamped projections.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.preparePointSegmentDistanceSquared

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`preparePointSegmentSquaredLength`, `preparePointSegmentMeasurement`, `squaredLength`, `clampUnitInterval`, `hypotBinary64`, `overflowsBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`preparePointSegmentSquaredLength`, `preparePointSegmentMeasurement`, `squaredLength`) was read in full. Method: max-component-scaled orthogonal projection clamped to `[0, 1]` returning squared Euclidean witness residual; overflows throw `RangeError`. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts matching squared Euclidean distance.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareQuadraticFactor

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareQuadraticFactor` holds 87 declarations (4808 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:687 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareQuadraticFactor` holds 87 declarations (4808 lines) and was not read in full. 12 of 87 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/quadratic-program/prepareKktFactor.ts:45), `4` (src/internal/quadratic-program/prepareKktFactor.ts:128), `5` (src/internal/quadratic-program/prepareKktFactor.ts:134), `32` (src/internal/quadratic-program/prepareKktFactor.ts:223) (76 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `prepareQuadraticFactor` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/quadratic-program/prepareKktFactor.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:687 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareRotationBetween

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareRotationBetween`, `prepareShortestArcFrom`, `normalize`, `prepareShortestArcTurn`, `prepareAxisAngle`, `turnAboutScaledAxis`, `atan2Binary64`, `sinBinary64`, `cosBinary64`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareShortestArcFrom`, `prepareShortestArcTurn`, `prepareAxisAngle`, `atan2Binary64`) was read in full. Method: snapshots the normalized source direction and reuses the `atan2(|u x v|, u . v)` shortest-arc core with `|from.x| < 0.9` antiparallel axis split. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts confirming bit-identical agreement with `rotationBetween` across orthogonal, parallel and antiparallel targets.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareSegmentSegmentDistanceBelow

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSegmentDistanceSquaredBelow`, `readResidual`, `squaredLength`, `segmentResidualDistance`, `ORDINARY_MIN`, `ORDINARY_MAX`, `ROUNDING_GUARD`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSegmentDistanceSquaredBelow`, `readResidual`, `ORDINARY_MIN`, `ORDINARY_MAX`, `ROUNDING_GUARD`) was read in full. Method: fast squared-norm comparison in `[2^-1000, 2^1000]` outside `±32 * Number.EPSILON` rounding guard, falling back to `hypotBinary64` `segmentResidualDistance < radius` near boundaries or extremes. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts above and below exact segment separation.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareSwingTwistComponent

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSwingTwistProjection`, `normalize`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSwingTwistProjection`, `normalize`, `hypotBinary64`) was read in full. Method: Dobrowolski (2015) twist projection `(u (q_v . u), q_w) / hypot(q_v . u, q_w)`, returning `null` when `hypot < 1e-12` (exact perpendicular half-turn singularity). No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts returning `null` at the perpendicular half-turn singularity.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.prepareTransformedBoxBounds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareTransformedBoxBounds`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the local box corners and 4x4 column-major affine matrix.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareTransformedBoxBounds`) was read in full. Method: exact affine transformation of all 8 box corners through column-major indices `0..14` taking componentwise min/max. No tolerance or iteration limit is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts under negative-scale reflection, nonuniform scaling and translation.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.quaternionFromBasis

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`quaternionFromBasis`, `readBasisQuaternion`, `normalizedBasisRecord`, `normalize`, `readNormalizedQuaternion`, `quaternionNormalizationDivisor`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`quaternionFromBasis`, `readBasisQuaternion`, `normalizedBasisRecord`) was read in full. Method: Shepperd's (1978) trace / dominant-diagonal basis-to-quaternion extraction followed by scaled unit normalization (`2^-511`, `2^510`). No constant beyond 0 to 4 in Shepperd's formula and no iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on a right-handed 90-degree Z-rotation frame.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.quaternionInterpolationCriticalRatios

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `quaternionInterpolationCriticalRatios` holds 73 declarations (713 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1218 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `quaternionInterpolationCriticalRatios` holds 73 declarations (713 lines) and was not read in full. 9 of 73 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/rotation/rotationOperations/quaternionInterpolationCriticalRatios.ts:32), `0.9995` (src/internal/rotation/QUATERNION_NLERP_DOT_THRESHOLD.ts:2), `0x3fe00000` (src/internal/binary64/binary64Operations/acosBinary64.ts:39), `0x3c600000` (src/internal/binary64/binary64Operations/acosBinary64.ts:40) (161 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `quaternionInterpolationCriticalRatios` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/rotation/rotationOperations/quaternionInterpolationCriticalRatios.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:1218 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.radians

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`radians`, `radians`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `radians` (src/math/algebra/AutoMovieGeometryMath.ts:1711) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`radians`, `radians`) was read in full. Method: the degree-radian definition, cited as three.js `MathUtils.degToRad`. Its numerals above 3 are those of that definition: `180` (src/internal/scalar-arithmetic/scalarArithmetic/radians.ts:9).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts verifying `radians(180) == pi`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.reduceQrDesign

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`reduceQrDesign`, `hypotBinary64`, `overflowsBinary64`, `SolverRefusal`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`reduceQrDesign`, `hypotBinary64`, `overflowsBinary64`) was read in full. Method: streaming Givens orthogonal triangularization accumulating upper `R` and orthogonal residual norm via `hypotBinary64`, throwing `SolverRefusal` on empty/underdetermined/budget-exhausted/nonfinite cases and `Error` on ragged rows. No tolerance or unbounded iteration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on consistent and inconsistent overdetermined systems plus underdetermined refusal.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.refineQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `refineQuadraticProgram` holds 76 declarations (1960 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1267 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `refineQuadraticProgram` holds 76 declarations (1960 lines) and was not read in full. 9 of 76 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0x7fffffff` (src/internal/quadratic-program/quadraticProgram/admitQuadraticProgram.ts:22), `4` (src/internal/binary64/binary64Operations/adjacentFloat64.ts:43), `0xffffffff` (src/internal/binary64/binary64Operations/adjacentFloat64.ts:45), `1e30` (src/internal/quadratic-program/QUADRATIC_INFINITY.ts:8) (65 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `refineQuadraticProgram` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/quadratic-program/quadraticProgram/refineQuadraticProgram.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:1267 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.resolveMeshPhysicalVertices

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`resolveMeshPhysicalVertices`, `weldMeshVertices`, `firstOccurrences`, `meshWeldDistance`, `weldPoints`, `pointLabel`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`resolveMeshPhysicalVertices`, `weldMeshVertices`, `firstOccurrences`) was read in full. Method: deterministic source-alias interning verified against `weldMeshVertices` cell equivalence, refusing malformed metadata, non-integer/negative source IDs, out-of-range references or separated aliases. No tolerance beyond `weldDistance` and no iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on valid source metadata and non-integer source ID refusal.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.rigidTransformVelocity

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`rigidTransformVelocity`, `AutoMovieGeometryViolationCollector`, `inverse`, `multiply`, `normalize`, `rotationVectorLog`, `vectorOfTurn`, `subtract`, `atan2Binary64`, `overflowsBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`rigidTransformVelocity`, `rotationVectorLog`, `vectorOfTurn`) was read in full. Method: finite-difference linear `(p1 - p0)/dt` and SO(3) logarithmic angular `log(q1 q0^-1)/dt` velocity (`@reference` mink `vectorOfTurn`, 1e-6 unit-quaternion admission), throwing `RangeError` on nonpositive/nonfinite `dt`, non-unit rotations, exact half-turns (`w === 0`) or nonfinite outputs. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on a combined translation + 90-degree Z-turn plus `NaN` time and half-turn refusals.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.rotationBetween

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`rotationBetween`, `shortestArcBetween`, `normalize`, `prepareShortestArcTurn`, `prepareAxisAngle`, `turnAboutScaledAxis`, `atan2Binary64`, `sinBinary64`, `cosBinary64`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`shortestArcBetween`, `prepareShortestArcTurn`, `prepareAxisAngle`, `atan2Binary64`) was read in full. Method: Kahan `atan2(|u x v|, u . v)` shortest-arc rotation without near-parallel deadzone; exact parallel or zero inputs return identity and exact antiparallel uses a perpendicular 180-degree flip selected by `|from.x| < 0.9`. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts across orthogonal, parallel, antiparallel and zero-vector inputs.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.roundToThousandths

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`roundToThousandths`, `roundToThousandths`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `roundToThousandths` (src/math/algebra/AutoMovieGeometryMath.ts:1338) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`roundToThousandths`, `roundToThousandths`) was read in full. Method: `Math.round` of the value scaled by 1000, which the name states; a value too large to scale returns unchanged. Its numerals above 3 are those of that definition: `1_000` (src/internal/scalar-arithmetic/scalarArithmetic/roundToThousandths.ts:10).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on fractional values and extreme finite `1e308` returned unchanged.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.seededValue

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`seededValue`, `seededValue`, `mixSeed`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `seededValue` (src/math/algebra/AutoMovieGeometryMath.ts:1348) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`seededValue`, `seededValue`, `mixSeed`) was read in full. Method: Knuth golden-ratio seed `0x9e3779b9` folded with `mixSeed` and finalized by Tommy Ettinger's Mulberry32 output step (`+ 0x6d2b79f5`, shifts `15, 7, 14`, odd masks `| 1`, `| 61`, `/ 2^32`, cited in `src/internal/numeric-seeds/seedMixing/seededValue.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts verifying `[0, 1)` bounds and separation across ordered seed tuples.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.segmentSegmentDistance

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`segmentSegmentDistance`, `closestPointsBetweenSegments`, `solveClosestSegmentParameters`, `closestPreparedSegmentPoints`, `segmentResidualDistance`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`segmentSegmentDistance`, `closestPointsBetweenSegments`) was read in full. Method: returns the `hypotBinary64` witness separation of Eberly (2023) constrained-quadratic segment proximity. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on skew 3D segments.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.segmentSegmentDistanceSquared

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`closestSegmentDistanceSquared`, `readResidual`, `prepareClosestSegment`, `solveClosestSegmentParameters`, `squaredLength`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`closestSegmentDistanceSquared`, `readResidual`, `solveClosestSegmentParameters`) was read in full. Method: squared residual of the Eberly (2023) closest-segment witnesses (`@reference` FCL `closestPtSegmentSegment`). No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on skew 3D segments.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.shortestDegrees

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`shortestDegrees`, `shortestDegrees`, `nearestCycle`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `shortestDegrees` (src/math/algebra/AutoMovieGeometryMath.ts:1746) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`shortestDegrees`, `shortestDegrees`, `nearestCycle`) was read in full. Method: the stated arithmetic definition. Its numerals above 3 are those of that definition: `360` (src/internal/scalar-arithmetic/scalarArithmetic/shortestDegrees.ts:10).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts across positive and negative wrap-around angles (`270 -> -90`, `-270 -> 90`).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.sin

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`sinBinary64`, `reduceAngle`, `reduceGreatAngle`, `sineNearZero`, `cosineNearZero`, `highWord`, `powerOfTwo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`sinBinary64`, `reduceAngle`, `reduceGreatAngle`, `sineNearZero`, `cosineNearZero`) was read in full. Method: port of V8 13.6.233.17 / fdlibm `s_sin.c`, `e_rem_pio2.c`, `k_rem_pio2.c` (Payne-Hanek) and `k_sin.c`/`k_cos.c` (`@reference` V8 / fdlibm; `< 1 ulp` error, `NaN` on infinity).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts at `0` and `pi/6`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveBoundedDisplacement

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `solveBoundedDisplacement` holds 115 declarations (6671 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1463 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `solveBoundedDisplacement` holds 115 declarations (6671 lines) and was not read in full. 19 of 115 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0x7fffffff` (src/internal/quadratic-program/quadraticProgram/admitQuadraticProgram.ts:22), `1e6` (src/internal/quadratic-program/solveRestrictedDisplacement.ts:89), `1e30` (src/internal/quadratic-program/QUADRATIC_INFINITY.ts:8), `8` (src/internal/quadratic-program/quadraticProgram/solveQuadraticKernel.ts:42) (95 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `solveBoundedDisplacement` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/quadratic-program/solveBoundedDisplacement.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:1463 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveLinearSystem

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`solveDenseSystem`, `eliminateDenseRows`, `prepareBackSubstituteDense`, `preparePivotGate`, `roundingBound`, `NESTED_COORDINATE_OPERATIONS`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the matrix, right-hand side and pivot rounding gate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`solveDenseSystem`, `eliminateDenseRows`, `prepareBackSubstituteDense`, `preparePivotGate`, `roundingBound`, `NESTED_COORDINATE_OPERATIONS`) was read in full. Method: augmented partial-pivot Gaussian elimination with Higham (2002, Theorem 9.3) pivot rounding gate (`(size + 64) * (eps/2) * taken * carried`), returning `null` when a pivot fails the gate or overflows.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts on a non-diagonal 3x3 system and singular 2x2 matrix returning `null`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveQuadraticInterior

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `solveQuadraticInterior` holds 99 declarations (5831 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1501 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `solveQuadraticInterior` holds 99 declarations (5831 lines) and was not read in full. 18 of 99 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `9` (src/internal/quadratic-program/quadraticProgram/solveQuadraticInterior.ts:97), `100` (src/internal/quadratic-program/quadraticProgram/solveQuadraticInterior.ts:154), `1e-9` (src/internal/quadratic-program/quadraticProgram/solveQuadraticInterior.ts:155), `1e-7` (src/internal/quadratic-program/quadraticProgram/solveQuadraticInterior.ts:157) (91 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `solveQuadraticInterior` (src/internal/quadratic-program/prepareKktFactor.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/math/algebra/AutoMovieGeometryMath.ts:1501 and name it here.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveQuadraticKernel

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `solveQuadraticKernel` holds 104 declarations (6155 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1535 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `solveQuadraticKernel` holds 104 declarations (6155 lines) and was not read in full. 19 of 104 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/quadratic-program/quadraticProgram/solveQuadraticKernel.ts:42), `10` (src/internal/quadratic-program/equilibrateQuadraticCoefficients.ts:36), `1e-4` (src/internal/quadratic-program/equilibrateQuadraticCoefficients.ts:60), `1e4` (src/internal/quadratic-program/equilibrateQuadraticCoefficients.ts:61) (94 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `solveQuadraticKernel` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/quadratic-program/quadraticProgram/solveQuadraticKernel.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:1535 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveQuadraticProgram

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `solveQuadraticProgram` holds 110 declarations (6397 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1554 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `solveQuadraticProgram` holds 110 declarations (6397 lines) and was not read in full. 18 of 110 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/quadratic-program/quadraticProgram/solveQuadraticKernel.ts:42), `4` (src/internal/quadratic-program/quadraticProgram/measureQuadraticProgramResult.ts:29), `10` (src/internal/quadratic-program/equilibrateQuadraticCoefficients.ts:36), `1e-4` (src/internal/quadratic-program/equilibrateQuadraticCoefficients.ts:60) (94 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `solveQuadraticProgram` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/quadratic-program/quadraticProgram/prepareEqualityQuadraticProgram.test.ts, src/internal/quadratic-program/quadraticProgram/solveQuadraticProgram.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:1554 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveQuadraticStep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `solveQuadraticStep` holds 53 declarations (821 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1601 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `solveQuadraticStep` holds 53 declarations (821 lines) and was not read in full. 6 of 53 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `500` (src/internal/quadratic-program/SAFE_OPERAND_BOUND.ts:4), `27` (src/internal/quadratic-program/SPLIT_FACTOR.ts:4), `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72), `0x7fffffff` (src/internal/binary64/binary64Operations/powBinary64.ts:79) (63 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `solveQuadraticStep` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:1601 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.solveQuadraticWorkingSetStep

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `solveQuadraticWorkingSetStep` holds 16 declarations (529 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1644 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `solveQuadraticWorkingSetStep` holds 16 declarations (529 lines) and was not read in full. 4 of 16 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `solveQuadraticWorkingSetStep` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/quadratic-program/quadraticProgram/solveQuadraticWorkingSetStep.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:1644 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.srgbHexToLinearColor

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`srgbHexToLinearColor`, `srgbChannelToLinear`, `linearColorToSrgbHex`, `srgbHexChannel`, `linearChannelToSrgb`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`srgbHexToLinearColor`, `srgbChannelToLinear`, `linearColorToSrgbHex`, `powBinary64`) was read in full. Method: IEC 61966-2-1 sRGB electro-optical transfer function (`0.04045`, `12.92`, `0.055`, `1.055`, `2.4`; `@reference` IEC 61966-2-1:1999) via `powBinary64` with canonical `#RRGGBB` validation and re-encoding. Throws on malformed hex strings; no iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts round-tripping an sRGB hex string with `linearColorToSrgbHex`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.tan

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`tanBinary64`, `reduceAngle`, `reduceGreatAngle`, `tangentNearZero`, `highHalf`, `highWord`, `powerOfTwo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`tanBinary64`, `reduceAngle`, `reduceGreatAngle`, `tangentNearZero`) was read in full. Method: port of V8 13.6.233.17 / fdlibm `s_tan.c`, `e_rem_pio2.c`, `k_rem_pio2.c` and degree-27 `k_tan.c` (`@reference` V8 / fdlibm; `< 1 ulp` error, `NaN` on infinity).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts at `pi/4`.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.tetrahedralizeDelaunay

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `tetrahedralizeDelaunay` holds 49 declarations (2480 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMath.ts:1843 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `tetrahedralizeDelaunay` holds 49 declarations (2480 lines) and was not read in full. 18 of 49 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/delaunay/delaunayTetrahedra/tetrahedralizeDelaunay.ts:33), `64` (src/internal/delaunay/delaunayTetrahedra/tetrahedralizeDelaunay.ts:71), `8` (src/internal/delaunay/delaunayTetrahedra/tetrahedralizeDelaunay.ts:71), `128` (src/internal/delaunay/delaunayTetrahedra/tetrahedralizeDelaunay.ts:87) (47 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `tetrahedralizeDelaunay` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/delaunay/delaunayTetrahedra/tetrahedralizeDelaunay.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMath.ts:1843 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.weldMeshVertices

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`weldMeshVertices`, `meshWeldDistance`, `weldDistance`, `weldPoints`, `pointLabel`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`weldMeshVertices`, `meshWeldDistance`, `weldPoints`) was read in full. Method: spatial hash grid welding (`cell = 1024 * weldDistance(reach)`, `weldDistance = 1e-12 * reach` citing Manifold, border check `±0.498`, Murmur3/xxHash mixing constants `0x9e3779b1`, `0x85ebca6b`, `0xc2b2ae35`, initial power-of-two table `32`) numbering first occurrences within tolerance; throws on incomplete XYZ tuples.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts welding duplicate vertices and refusing incomplete XYZ arrays.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMath.ts#AutoMovieGeometryMath.wrapDegrees

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`wrapDegrees`, `wrapDegrees`, `positiveModulo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `wrapDegrees` (src/math/algebra/AutoMovieGeometryMath.ts:1735) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`wrapDegrees`, `wrapDegrees`, `positiveModulo`) was read in full. Method: the stated arithmetic definition. Its numerals above 3 are those of that definition: `180` (src/internal/scalar-arithmetic/scalarArithmetic/wrapDegrees.ts:10), `360` (src/internal/scalar-arithmetic/scalarArithmetic/wrapDegrees.ts:10).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/algebra/AutoMovieGeometryMath.test.ts across half-turn and full-turn angles into `[-180, 180)` (`180 -> -180`, `330 -> -30`, `360 -> 0`).

- satisfied: true
