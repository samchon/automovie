# src/primitives/entity/aquatic/AutoMovieMotionWave.ts#AutoMovieMotionWave.ocean

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A surface displaced by stated waves or by a seeded wind sea. The compiler moves the water.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The components, or the wind and the seed, are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Three waves of different length and direction stay within their amplitude and come back after the time deep water gives their length, and a wave of no length is refused. A wind sea by a seed is not played from here.

- satisfied: true

# src/primitives/entity/aquatic/AutoMovieMotionWave.ts#AutoMovieMotionWave.spray

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A fluid with its spray, started at a cue. The compiler advances the water.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The patch, its place, its start and the emitter are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two emitters throw no drop before their cue and drops above the water after it, higher at a greater speed, and a patch without cells is refused.

- satisfied: true
