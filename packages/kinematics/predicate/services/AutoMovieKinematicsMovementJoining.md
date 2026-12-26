# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.cutCurve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The caller supplies the curve's knots, component width, coefficients, repeats and cut seconds. Each component follows the same rule regardless of what it moves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`curve-writing/cutCurve.ts` expands repeats around the requested interval. It takes the right piece at the start and the left piece at the end, then translates the first cubic to the new origin with `restartCubicPiece`. A cut wholly outside the curve holds the nearer endpoint. The cut uses no spatial tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

`unrollCurve` includes a neighboring pass on each side when available to cover rounding of pass indices. A cut covering the resulting curve returns it directly. A partial cut copies the intersecting coefficients before shifting them. The requested seconds define the cut and no state survives the call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [scalar cut checks](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsMovementJoining.test.ts#L43-L59) compare four values of the same cubic at value and time scales (0.01, 0.1) and (100, 10). Check a different curve shape with several pieces and components, including the sides of an interior knot.

- satisfied: false

# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.cut

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`piece-joining/cutPieces.ts` reads the entry's interval, root curves, coordinates, still values and detached links. The caller selects the time span independently of body and holder identities.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The cut sets each moving coordinate's still value from the right at the new start. It cuts root and coordinate curves for a positive span and retains their references for an instant. `cutParted` includes a detached link only from its separation onward.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

A covering interval reuses the entry. Otherwise the cut copies the still values and writes the requested subinterval without mutating the original. An absent curve stays absent. Removing later motion is the requested operation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [entry cut](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsMovementJoining.test.ts#L87-L89) checks the interval and one X position at the join for each scale pair. Compare the sliced cubic coordinates, still values and rotated roots against the originals on both sides of the join.

- satisfied: false

# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.follow

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The inputs are adjacent entries for one body and holder. Their declared root, coordinate and detached-link curves determine the joined motion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`followPieces` holds a missing root at the seam and a missing coordinate at that entry's still value. `chainCurves` concatenates adjacent spans, reversing quaternion signs when the dot product across a seam is negative. `chainParted` carries each detached link forward, using the later entry for equal starts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

The join uses the two supplied entries only. Equal still coordinates with no curves stay still without a new curve. It preserves the front entry's body and holder under the common-holder precondition and extends the interval through the second entry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [adjacent entries](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsMovementJoining.test.ts#L61-L85) check two X positions and the still half of each coordinate at both scale pairs. Both roots translate along X with identity attitude. Check a different axis and changing attitude, a missing root and the moving halves across the seam.

- satisfied: false

# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.layRuns

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Body numbers and time overlap select the run pieces. Each run states which root and coordinate curves it supplies and which links have separated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`piece-joining/layRuns.ts` splits an entry at the distinct interior boundaries of its runs. In input order, each covering run replaces the root when it supplies a place and replaces only coordinates with curves. An instant includes both boundaries. Detached links continue after the runs through `chainParted`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

An empty set of run pieces returns the input. The per-call map of detached links covers only bodies in the runs. An entry without an overlapping run needs no curve split. Unspecified coordinates retain the curves and still values below the run.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [overlay assertions](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsMovementJoining.test.ts#L91-L105) check a lower bound on piece count and the midpoint X position of one run. Both run coordinates are null. Check unaffected values before and after the interval, selective coordinate replacement and detached links with a different root trajectory and orientation.

- satisfied: false

# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.isSameFrame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The comparison reads the two resolved frame records. It uses their own fields, including body references and transforms, without interpreting the subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`frame-moving/isSameFrame.ts` accepts strict equality first. Otherwise both values must be non-null objects with the same enumerable string keys and recursively equal values. The comparison is exact and independent of key order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

Each recursive comparison uses local maps and stops on the first mismatch. Both outcomes are ordinary boolean values. Neither frame is changed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [frame comparisons](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsMovementJoining.test.ts#L108-L113) run after the scale loop. They compare equal fixed frames and change only the body number. Check a derived frame and nested differences in translated and rotated transforms at distinct scales.

- satisfied: false
