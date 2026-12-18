# src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.barSwing

## @evidence ../../../../../src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.barSwing

Motion template for swings on a high bar. It declares one `AutoMovieMotionHumanBase.swing` with a draw, then a fixed draw phase and the half-cycle count resolved by `src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.measure` as a series of phases whose length is `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureSwing`, which only names the swing operation and its events. The compiler times each half period under gravity (`timeHumanOperation`, swing case) and computes the body. Cuts into another bar swing are stated with `defineHumanCuts`.
