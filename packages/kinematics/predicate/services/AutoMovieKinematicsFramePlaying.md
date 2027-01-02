# src/services/AutoMovieKinematicsFramePlaying.ts#AutoMovieKinematicsFramePlaying.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` delegates to `prepareFrames` (`src/internal/staged-motion/prepareFrames.ts`), which resolves requested geometric frame references via `settleFrame`/`resolveFrame`, builds a `FramePlacer` with `followFrames` (`src/internal/staged-motion/followFrames.ts`) and `markChains` (`src/internal/staged-motion/markChains.ts`), and returns a prepared playback reader. It is generic over actions, bodies, and rigs, uses only Geometry and Interface alongside Kinematics helpers, and excludes mass and loose point-cloud placement: `settleFrame` (`src/internal/staged-motion/settleFrame.ts`) and `resolveFrame` (`src/internal/staging-reading/resolveFrame.ts`) reject `mass` frames with `unsupported`, `markChains` never sets `want.mass` or marks loose point clouds, `followFrames` constructs no `prepareWeights`, and `placeFrame` rejects `mass` and `loose` frames.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Only ancestor links above the requested geometric frames are marked by `markChains` and swept, identical frame references resolve once, and zero mass, gravity, volume, equilibrium, or loose-simulation work runs.
- Direct calculation: Fixed, derived, offset, carried, aligned, aimed, between, held, delayed, and projected frames are composed directly by `resolveFrame`/`placeFrames`.
- Solving: Zero free coordinates are solved during preparation or playback, with zero dynamics starts, zero physics fallbacks, and zero weighing.
- Decomposition: Frame resolution separates rig-name lookup (`layoutRig`, `StagedMoments`) from playback evaluation and sweeps only ancestor link chains required by each asked frame.
- Bounds: `followFrames` passes the declared tolerance to surface projection and reports unresolved or excluded frames as findings without relaxing tolerances.
- Simplification: Reference deduplication (`sameInput`) and per-body layouts avoid repeated resolution, and partial-tree sweeps evaluate only requested chains.
- Approximation: Rigid and derived frame rules are exact; surface projection uses the declared tolerance and reports missing or ambiguous placements explicitly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareFrames` resolves frames, link chains, and playback plans once in `prepare()` before playback and scopes `layouts`, `StagedMoments`, `known`, and `plans` strictly to the returned reader with zero global cache. Subsequent `read`/`batch` calls evaluate forward, reverse, and arbitrary seeks directly from the prepared representation without rebuilding or solving.

- satisfied: true
