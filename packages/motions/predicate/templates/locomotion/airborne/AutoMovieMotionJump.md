# src/templates/locomotion/airborne/AutoMovieMotionJump.ts#AutoMovieMotionJump.jump

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares a jump from both feet, or from one after a step, with an optional kick or whole turns. The author gives the low and the absorbed pose, all durations, the flight time and how far it goes. The result is one `AutoMovieMotionPassage.course`.

`takeoff` is the beat at which the last toe pads let go, and `land` counts the flight from there. The beat `air` is a public `between` moment of the two with the share 0.5, so the flight is stated once. The template states no height, no speed at takeoff and no curve of the body. They follow from the flight time and the weight, and the compiler finds them.

Every place ahead is a declared `sum` of the step, the distance and an offset of the pose, as a share of a leg. Step and distance have one name each, so hips, chest and feet cannot land apart. The step puts `landingShare` of the weight on the new foot and the declared complement on the old one. The place half way of the passing foot is a declared factor of 0.5.

The variants only choose which beats and contacts are listed. A kicking foot sets out for the ground at `air` instead of `takeoff`, and turns become the public `turns` of the beat `land` about the world's up. Fixed values are the 12° by which the body may tilt in a turn (`ROUND`), the spreads and the holds of the feet.

`jumpWay.ts`, `hopping.ts` and `variationCases.ts` jump with it, and the website recipe does too. Earlier CI failed eight of sixteen cases with support errors, six of them also beyond acceleration limits: the varied flight, both kicks, the takeoff from one foot and the cuts. Kinematics owns those findings. `AutoMovieMotionJump.test.ts` reads both weights that follow from `landingShare` and one name each for a drawn step, share and distance. The suites have not run on this revision, and independent review is outstanding.

- satisfied: true
