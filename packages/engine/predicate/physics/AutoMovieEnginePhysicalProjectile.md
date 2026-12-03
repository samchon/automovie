# src/physics/AutoMovieEnginePhysicalProjectile.ts#AutoMovieEnginePhysicalProjectile.dragFlight

## @evidence contracts/development/common.md#meaningful-documentation

The operator accepts a drag launch and an optional horizon in launch-relative seconds. Its documentation describes wind-relative velocity, the fixed integration mesh, the launch hold, finite-horizon refusal and lifetime of the borrowed launch data.

## @evidence contracts/development/implementation.md#principled-implementation

The fixed-step RK4 trajectory applies drag opposite velocity relative to the wind sampled at each integration stage. It restarts each chunk from the previous chunk's ending state. A prepared horizon stores the same complete chunks the existing time reader selects. The final chunk includes the next local Hermite interval when the horizon falls on a restart.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each prepared chunk is integrated once for the horizon. The reader selects a chunk by its index and evaluates its existing interval or interpolant. The data retained are proportional to the number of steps through the final chunk and are released with the reader. The unrestricted mode retains one launch chunk and integrates transient later chunks on demand.

# src/physics/AutoMovieEnginePhysicalProjectile.ts#AutoMovieEnginePhysicalProjectile.IFlightContact

## @evidence contracts/development/common.md#meaningful-documentation

The `hit` is nullable for a clear search. The `projectile` carries the engine flight used for playback of the resolved leg.

## @evidence contracts/development/design.md#principled-representation

The hit uses the existing launch-relative time and world-space witness contract. The projectile carries the matching drag output through that hit or the supplied span end, which the contact search establishes.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The result combines the existing hit and projectile contracts. Motions uses both to continue from the collision and sample the same flight by time.

# src/physics/AutoMovieEnginePhysicalProjectile.ts#AutoMovieEnginePhysicalProjectile.firstContactFlight

## @evidence contracts/development/common.md#meaningful-documentation

The operation uses the existing collider options and span in seconds since launch. It describes the end of the retained prefix and how supplied flights and samples after the prefix are handled.

## @evidence contracts/development/implementation.md#principled-implementation

The existing contact resolver supplies the hit and surface witness. A finite built-in drag search shares the original RK4 restart chunks among scan samples, root refinement and departure checks. The returned reader takes the same chunks through the resolved end, preserving their interpolation and interval endpoints.

## @evidence contracts/development/implementation.md#efficient-algorithms

The search integrates each requested chunk once in a local sequence bounded by the finite span. Playback retains the chunks through the first hit or the clear span end. Its in-range reads do no integration. Queries beyond the retained chunks can resume from the last one without adding retained data.

# src/physics/AutoMovieEnginePhysicalProjectile.ts#AutoMovieEnginePhysicalProjectile.firstContact

## @evidence contracts/development/common.md#meaningful-documentation

The operation reports the first contact, including its clock, point, normal and collider, and documents the sweep and departure conditions.

## @evidence contracts/development/implementation.md#principled-implementation

The closed-form forks, contact step and resolver retain their existing inputs. A finite built-in drag sweep evaluates the same states and Hermite intervals from its local sequence of restart chunks. With wind-driven drag, it bounds translation over those intervals because the wind field supplies no whole-flight speed bound.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each drag chunk visited during a finite search is integrated once and shared by all its samples. The search discards those chunks when it returns the hit. Supplied flight readers remain usable directly.
