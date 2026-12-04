# src/soft/AutoMovieEngineSoftBody.ts#AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries

## @evidence contracts/development/common.md#meaningful-documentation

Each advance consumes the next absolute sample with every authored body capsule and registered external capsule already resolved in world metres. The optional capsule observers receive normal reactions in world axes after the step callback. The linear impulse is in newton-seconds, and the angular impulse is in newton-metre-seconds about the capsule's segment midpoint at the completed step. A caller applying a reaction supplies the resulting capsule motion in the next sample.

## @evidence contracts/development/implementation.md#principled-implementation

Position-based dynamics reconstructs velocity from position displacement over the step (Müller et al. 2007, Algorithm 1). For each capsule projection the solver attributes the resulting change in particle linear momentum to that capsule with opposite sign. The angular impulse uses the spatial impulse relation `r × J`, also used by `AutoMovieEngineXpbdArticulation.spatialImpulse`, with the lever from the segment midpoint to the projected surface point. Summing those products weights each contact by its own position and impulse. Boundary validation admits one capsule per declared or registered identity, and both use the current boundary's resolved geometry.

## @evidence contracts/development/implementation.md#efficient-algorithms

The contact projector binds static shapes at preparation and resolves moving capsules from each boundary sample. It gathers reactions inside the existing contact pass, with one record per contacted capsule and only for callers requesting a capsule observer. Midpoints and cross products are computed only for the spatial callback. When both callbacks are supplied, the records come from the same accumulation.

# src/soft/AutoMovieEngineSoftBody.ts#AutoMovieEngineSoftBody.prepareProjectSoftCordSelfContact

## @evidence contracts/development/common.md#meaningful-documentation

Each pass reads previous positions and inverse masses and corrects the caller's predicted positions in place. The count includes immovable overlaps. Candidate cells use predicted positions at entry, and source cells use predicted positions after earlier projections in the pass.

## @evidence contracts/development/implementation.md#principled-implementation

Two segments with a gap below the diameter have midpoints apart by at most that gap plus half the length of each segment. The longest entry segment plus the diameter therefore bounds their entry midpoint distance. Each entry link spans at most one cell, so an axis can bound the frozen cord's range from its first particle. When that range approaches half-cell rounding, both frozen candidate and live source midpoints on that axis use the same local origin. Halving the endpoints before adding avoids overflow when their sum exceeds the numeric range. A live source at the precision boundary checks the adjacent frozen fringe with extra room for rounding. Candidate indices are sorted before the Ericson closest-point and inverse-mass Coulomb projections run in order.

## @evidence contracts/development/implementation.md#efficient-algorithms

Count, diameter and friction are bound once. Each pass measures live link lengths and inserts each eligible candidate once, then searches neighbouring buckets and orders the pairs that can run. Only the rare precision fringe widens an axis query. The grid and query arrays live for the pass, and the projector retains no position buffers or grid state between calls.
