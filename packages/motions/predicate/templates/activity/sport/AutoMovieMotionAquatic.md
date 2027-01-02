# src/templates/activity/sport/AutoMovieMotionAquatic.ts#AutoMovieMotionAquatic.treadWater

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The mean pose is one pass of `AutoMovieMotionPosture.groove`, each moving joint has one `AutoMovieMotionPosture.layOver` with a wave, and `AutoMovieMotionReach.keep` holds the stated frame, such as the head, at its place.

The whole act lasts the authored period times the cycles, declared once as a sum and used by the pass. Every wave and the kept frame end at the end of that pass. Both keys of the pass name the same mean, so a drawn mean is one value.

A curve is authored data: a mean and sines with amplitudes and phases. A mirrored limb declares the factor -1 on both. A joint without sines gets no wave. The water force is not asked for, and nothing here samples a wave.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/activity/sport/AutoMovieMotionAquatic.ts#AutoMovieMotionAquatic.swim

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Two public primitives share one begin and one end: `AutoMovieMotionPassage.repeat` makes the strokes, and `AutoMovieMotionTravel.carry` leads the authored frame along the authored course.

The way ends at the end of the last stroke, because it names that instant.

The two parts are not tied by a stroke length. The author states how far the swimmer goes and how often the arms turn, and no speed is derived from either.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

