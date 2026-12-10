# src/audit/AutoMovieMotionHumanVerdicts.ts#AutoMovieMotionHumanVerdicts.prepareTangle

## @evidence contracts/development/common.md#meaningful-documentation

The body and resolved bones use the same skeleton. Each result describes one pair, with the measured excess depth in metres. The caller chooses the instant by supplying the resolved pose. The reported time is zero for a single pose.

## @evidence contracts/development/implementation.md#principled-implementation

The owner keeps each body's built allowance and excludes adjacent parts. It places the body's collision shapes and compares the deeper of both directions for each eligible pair.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation binds the body and its eligible collider pairs once. A read places the colliders on the supplied bones and skips disjoint pairs using their bounding spheres.

# src/audit/AutoMovieMotionHumanVerdicts.ts#AutoMovieMotionHumanVerdicts.partner

## @evidence contracts/development/common.md#meaningful-documentation

The two performers are read from the supplied motion over its film duration. The rate is in samples per second and defaults to 24. The report contains the worst overlap and details of each retained pair in descending depth.

## @evidence contracts/development/implementation.md#principled-implementation

The motion's two displayed skeletons place their own collision shapes. The audit checks both directions for every eligible pair. A disjoint bounding box safely excludes an entire sample.

## @evidence contracts/development/implementation.md#efficient-algorithms

The owner prepares one bone reader per performer and calls each reader once per grid sample. It keeps only the sample placements used by the pair pass and returns the overlap measurements.
