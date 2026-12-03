# src/entity/AutoMovieMotionWave.ts#AutoMovieMotionWave.ISpray

## @evidence contracts/development/common.md#meaningful-documentation

The domain owns the world lattice and emitters. The read borrows an ordered sequence of solved states, and `start` places its first state in film seconds.

## @evidence contracts/development/design.md#principled-representation

Preparation compares each snapshot's domain, step, solver time, depth layout and face-velocity layouts to the admitted domain. The stage requires consecutive states from step zero so emission begins on its original clock at the film cue.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The input reuses the Engine's fluid domain and solved states. Film placement supplies only the start second. It carries no alternative water solver or emitter definition.

# src/entity/AutoMovieMotionWave.ts#AutoMovieMotionWave.IPreparedSpray

## @evidence contracts/development/common.md#meaningful-documentation

The start is included and the end is excluded, in film seconds. The spray read accepts a camera distance in metres and reports the source step and domain time on active samples. The surface read gives the world-space mesh, horizontal flow and drawn bounds from that same step.

## @evidence contracts/development/design.md#principled-representation

A null read denotes that the film window is inactive. An active spray can have no particles after distance thinning. An active surface can have no drawable triangles when the cell depths leave no wet quad.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The result exposes one staged window and the existing Engine spray and surface projections separately. A caller can seek either projection without computing the other or reconstructing a simulator.

# src/entity/AutoMovieMotionWave.ts#AutoMovieMotionWave.spray

## @evidence contracts/development/common.md#meaningful-documentation

It binds a solved water patch and its emitters to a film cue. A fixed solver step owns each half-open film interval for both particle and surface reads. The last interval ends one step after its state. Preparation returns located faults in the domain, snapshots or film clock.

## @evidence contracts/development/implementation.md#principled-implementation

Domain admission checks authored sites, emitter limits and the solver budget. Consecutive states must be on the same domain and fixed clock with compatible cell and face layouts. Film keys must remain distinct after placement. The latest included key chooses the actual supplied state. The Engine derives meshes and flow from that state and owns birth times, seeded trajectories, expiry, LOD and particle caps.

## @evidence contracts/development/implementation.md#efficient-algorithms

Validation admits the domain and snapshots once. Preparation retains the supplied snapshots, computes one key per snapshot and binds the Engine's fixed spray emitters and surface grid. One binary search chooses a state on each active read. The two readers evaluate only the requested Engine projection. Spray reads reuse emitter positions and launch inputs, surface reads reuse the grid, and results are fresh projections of the selected state regardless of seek order.
