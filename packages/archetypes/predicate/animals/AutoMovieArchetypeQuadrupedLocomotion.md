# src/animals/AutoMovieArchetypeQuadrupedLocomotion.ts#AutoMovieArchetypeQuadrupedLocomotion.admit

## @evidence contracts/development/common.md#meaningful-documentation

Admits a complete typed four-limb table before the ride reads it. Times are seconds, speeds are metres per second at the reference withers height and phases are stride fractions. Returns a copy of the caller's gait and clock records or throws `AutoMovieArchetypeRefusal` with the field axis and supplied value.

## @evidence contracts/development/implementation.md#principled-implementation

The canonical limb order fixes left fore touchdown as the stride origin. Automatic gaits have strictly increasing minimum speeds, with entry rules after the slowest. Explicit gaits use named selection, with backward restricted to that list. Intersecting ranges are required for overlap transitions. Strict row-speed order gives interpolation a positive denominator, and contact durations shorter than the nominal stride leave positive swing. Fore and hind overrides use their own indexed refusal axes and their strict comparisons reject NaN. Other scalar comparisons assume finite typed input.

## @evidence contracts/development/implementation.md#efficient-algorithms

The ride admits its supplied table before preparing clock and pose readers. Admission traverses the declared gaits and their rows once for validation and snapshots, copying phases, pose records and override maps. Membership checks for order, explicit and collection use the closed gait vocabulary. The result reuses the canonical limb declaration and keeps no mutable link to the caller's row records.
