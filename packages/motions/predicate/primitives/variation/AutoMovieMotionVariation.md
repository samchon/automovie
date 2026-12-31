# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.offPlace

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a target that is missed by habit and by chance. The author gives the target frame, the spread along each axis for both kinds and a key. The result is the target inside one or two public `offset` frames whose shifts are drawn numbers.

`missed` writes a public number of type `drawn` with the mean 0 and the law, deviation and bound of the author. Habit is drawn per body and chance per occurrence. The key of an axis is the authored key with the name of the axis, so the axes do not share a draw. The seed and the drawing belong to the compiler, and no random function is called here.

An absent kind or axis adds no offset, and with neither the target is returned as it was given. `variationCases.ts` misses its targets with it. The bound, the repeated habit and the two seeds are cases in `AutoMovieMotionVariation.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.offMoment

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a moment that is missed by habit and by chance. It returns two public instants. The first is the plan plus the habit, and its id adds `by habit`. The second has the id of the author and counts from the first plus the chance. The plan itself is not changed.

Each offset is a drawn number made by `missed`, or a literal zero for a kind that the author leaves out. Both instants are exact bounds through `after`, so the scheduler cannot move them against each other. No time is drawn or added in the package.

The author places both instants in the staging and refers to the second one. `variationCases.ts` does so. The greatest miss, equal keys on two bodies and the replay of seeds are cases in `AutoMovieMotionVariation.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/variation/AutoMovieMotionVariation.ts#AutoMovieMotionVariation.manner

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares how a performance varies over a time: which statements, which body, which table values, which shift of drawn numbers and which seed. The function adds `type: "manner"` to the fields of the author and returns the public statement. There is no helper on its path.

Its type narrows `during` to an interval, since a manner without a time would be ambiguous. The selection by `of` and `body`, the choice of table rows and the seeding take place in the staging reader of Kinematics (`packages/kinematics/src/internal/staging-reading/findManners.ts`). A manner that selects nothing is passed on unchanged.

`variationCases.ts` states its performers with it, and the shared helpers `checkVaried.ts` and `checkManner.ts` use it for other suites. The selection of statements, the shifted route and the shared instant are cases in `AutoMovieMotionVariation.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true
