# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Bind lieDown to the sequence of sitting or kneeling transfers described by VanSant (1988, Phys Ther 68:185).

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Assembles the VanSant descent route (kneel from standing plus quadruped for prone, or sit plus supine for lateral sides, ending at props.kind) and forwards it to descend and transferClock. Computes no joint-angle interpolation, descent velocity or floor contact heights.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts` (`"a rise from the back crosses the seated stance and recovers standing height"`). The test prepares `lieDown` (`kind: "supine"`, `from: "standing"`) through `AutoMovieCompiler.motion.prepare` and verifies `seatContact` precedes `supine` and the body settles low on the floor before `getUp`.
