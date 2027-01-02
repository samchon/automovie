# src/templates/expression/expressive/AutoMovieMotionGesture.ts#AutoMovieMotionGesture.gesture

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

For each stroke, placed ends are `AutoMovieMotionReach.bring`, the shape of the hand is `AutoMovieMotionPosture.show`, and a shake is `AutoMovieMotionPosture.layOver`. Aims are `AutoMovieMotionReach.look` over the whole gesture, and returns are `bring`.

`stroke0` counts from the begin and a later one from the moment at which the one before was left. All of these are authored durations. A stroke that does not last asks for its place at one moment.

An authored `overlap` is named once and given to every place and shape of that stroke as the overlap of its approach. The blend itself is left to the compiler. An approach that the author states for a place wins over it.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionGesture.ts#AutoMovieMotionGesture.converse

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`converse` emits one public `AutoMovieMotionPosture.phase` recipe for the selected `ConverseKind` (`openPalm`, `enumerate`, `emphasize`, `decline`, `indicate`, `offer`), authoring sparse upper-body joint angles in degrees through `phaseBody.channel` and `phaseBody.armChannels` in `src/internal/templates/phaseBody.ts` while leaving root and leg channels untouched so it composes cleanly on top of standing or walking bases. Side-dependent turn and twist angles select literal values (`-12`/`12`, `10`/`-10`, `18`/`-18`) by `primary === "left"` with zero local JS arithmetic. `duration` and `cycles` pass unchanged to `AutoMovieMotionPosture.phase`, and the `settle` beat is omitted when `returnToRest` is `false`. Kinematics lowers the recipe through `expandPhasePose` in `packages/kinematics/src/internal/staging-reading/expandPhasePose.ts` and `fitPhasePose` in `packages/kinematics/src/internal/animator/fitPhasePose.ts`; the compiler reads it through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts`.

- satisfied: true

