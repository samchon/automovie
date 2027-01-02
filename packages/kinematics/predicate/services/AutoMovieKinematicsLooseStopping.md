# src/services/AutoMovieKinematicsLooseStopping.ts#AutoMovieKinematicsLooseStopping.moverOf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`moverOf` delegates to `moverOfLoose` (`src/internal/loose-running/moverOfLoose.ts`), which classifies loose parts purely kinematically without calling `AutoMoviePhysicsLooseFollowing.choose` and never selecting `"simulation"`. Jointed loose parts (`part.type === "joints"` or absent/body-level) return `"pose"`, and secondary sheet/cord loose parts return `"lag"` for local curve following across all rigs and actions, with zero gravity, mass, equilibrium, or dynamics simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: O(1) lookup of `staging.bodies[body]?.rig.rig.loose?.[loose]` with zero statement scans and zero excluded physics or simulation work.
- Direct calculation: Returns constant `"pose"` or `"lag"` directly from `part.type`.
- Solving: Zero solves, zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Single O(1) classification for the queried loose part.
- Bounds: Always returns a non-simulation kinematic mover (`"pose"` or `"lag"`).
- Simplification: Eliminates statement scanning, interval sorting, and `AutoMoviePhysicsLooseFollowing.choose` dispatch.
- Approximation: Exact classification; no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`moverOf` is completely stateless per call, retains no cache, and returns deterministic kinematic classifications.

- satisfied: true

# src/services/AutoMovieKinematicsLooseStopping.ts#AutoMovieKinematicsLooseStopping.stiffen

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`stiffen` delegates to `stiffLoose` (`src/internal/loose-running/stiffLoose.ts`), which creates rest-shape stored states (points, zero speeds, one step) for loose parts that are not otherwise moved. It performs no mass, gravity, equilibrium, or simulation computation and is generic over bodies and rigs; it only reports the authored rest geometry as a stiff state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only non-joint loose parts of bodies are visited; a body without loose parts is skipped, and zero physics simulation runs.
- Direct calculation: Points are copied directly from `matter.rest`; speeds are zeroed and interval endpoints come from `seconds[from/to]`.
- Solving: No coordinate or target is solved and no simulation starts.
- Decomposition: Stored state is built per body and per non-joint loose part, with one interval spanning the body's life.
- Bounds: Error is 0 and depth `null` for the rest state; no tolerance is applied or altered.
- Simplification: One shared interval and step is computed per body and reused for all its loose parts; points copy directly.
- Approximation: Exact rest geometry with zero motion, not an approximation of a simulated shape.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`stiffen` is a pure one-pass builder from `staging` and schedule seconds; it retains no cache and returns fresh arrays and maps for the caller's loose state.

- satisfied: true

# src/services/AutoMovieKinematicsLooseStopping.ts#AutoMovieKinematicsLooseStopping.stop

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`stop` delegates to `stopLoose` (`src/internal/loose-running/stopLoose.ts`), which filters each course's `runs` to those already ended by `second` (`run.interval.end <= second`) and never invokes `simulateLoose` or `AutoMoviePhysicsLooseSimulation`. It is generic over courses and performs zero dynamics simulation, gravity, mass, or equilibrium work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Single linear pass over `course.runs` keeping only `run.interval.end <= second`; zero simulation or excluded physics work runs.
- Direct calculation: Directly filters completed runs into `stopped`.
- Solving: Zero solves, zero dynamics simulation starts, zero physics fallbacks, and zero weighing.
- Decomposition: Each course is filtered independently by `run.interval.end <= second`.
- Bounds: Exact endpoint comparison against `second`; no tolerance altered.
- Simplification: Eliminates crossing-run lookup and `simulateLoose` re-simulation completely.
- Approximation: Exact filtering; no numeric approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`stop` is completely stateless per call, retains no cache, and produces deterministic filtered courses with zero simulation.

- satisfied: true
