# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable

## @evidence contracts/development/common.md#meaningful-documentation

A table relates gait names, planting effectors and pairs to touchdown phases, speed-ordered clock rows, transition rules and pose ranges. Speeds and durations are reference-height metres per second and seconds. Absolute tables use those values at every body height.

## @evidence contracts/development/design.md#principled-representation

The quadruped ingress validates its declared limbs, named gaits and ordered rows. The shared table type leaves numeric bounds and completeness to its consumer. `leggedTable` and the quadruped timing reader apply the square root of body height over reference height to non-absolute speed and duration.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The ordered and explicit lists feed automatic selection and cues. Backward names an explicit gait for reverse legs. The native quadruped bridge reads `collected` with the explicit gait as key and its ordered parent as value. It holds the collected gait at its fastest row when speed exceeds that row and is at most the parent's maximum. Body follow, phases and pose ranges are used by the stance and carriage planners.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IGait

## @evidence contracts/development/common.md#meaningful-documentation

Each gait owns a nonempty clock sequence and a touchdown fraction for each effector. Optional entry rules govern automatic transitions. Bob and lift are withers-height fractions, while nod and fold ranges are degrees. Optional elevation uses a dimensionless landmark on the supporting cannon.

## @evidence contracts/development/design.md#principled-representation

The quadruped admission checks the four touchdown fractions below one with left fore at zero, the supported nod timings, row bounds and the applicable change rules. Its elevation helper checks the fore and hind landmarks against zero through one.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The clock reads rows and touchdown phases to time plants. The quadruped swing goal and shared legged pose use landmark elevation when authored, and use lift otherwise. The trunk and head consume their own ranges.

# src/motion/IAutoMovieGaitTable.ts#IAutoMovieGaitTable.IRow

## @evidence contracts/development/common.md#meaningful-documentation

A row gives a positive reference speed in metres per second and a positive nominal stride in seconds. Deviation is a nonnegative spread shorter than stride. Contact durations are in seconds. A pair override wins, then `hindStance` for the hind pair, then the required default `stance`.

## @evidence contracts/development/design.md#principled-representation `AutoMovieArchetypeQuadrupedLocomotion.admit` checks increasing row speeds and requires each supplied fore or hind override to be strictly between zero and the stride. It copies the partial map, preserving omitted pairs. The shared legged planner repeats the override check when it prepares duty factors from a table supplied directly.

## @evidence contracts/development/design.md#minimal-and-owned-surface `AutoMovieArchetypeQuadrupedGait.prepareTiming` blends the resolved contact seconds and nominal stride before forming their ratio. `leggedTable.prepareDuties` blends ratios formed at the rows. Both resolve fallback per row and pair, and both use the nominal stride for duty while tempo changes the displayed period.
