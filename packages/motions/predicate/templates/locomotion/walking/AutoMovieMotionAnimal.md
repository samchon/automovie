# src/templates/locomotion/walking/AutoMovieMotionAnimal.ts#AutoMovieMotionAnimal.does

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Declares what an animal does on its feet, from a named row of `ANIMAL_ACTS` or a row of the author. A row lists beats with the place of the trunk, raised feet and joint angles, and the beats between which each foot or other site bears.

The builder used to write the path of the trunk, its goals and the landings at the last beat as raw nodes. All of them now come from public primitives. A trunk that is led becomes one `AutoMovieMotionTravel.go` whose marks refer to the beats. A trunk with open axes becomes an `AutoMovieMotionPassage.course` with a place and an attitude at each beat, and an axis that the row states as `null` is left out and so stays open. Feet, rests and landings are one `Passage.course`, where a site that comes down at the last beat is one of its `ends`. Joint angles are `AutoMovieMotionPosture.play` and swinging joints `AutoMovieMotionPosture.layOver`.

What the template states itself are the instants of its own clock, one for each beat after the authored seconds, and `end`. The mirrored form is the public `symmetries` of the group. Lengths are shares of `size` through `sized.times`, a declared product. `footheld` and `sharedNumber` only name varying inputs, so the approach and the contact of a foot refer to one foothold. A foot that is not in `feet` but has stands in the row keeps them, and a joint name passes on with its whole axis, so the compiler reports what the rig does not have.

Fixed values are the spread of the trunk (0.02 of `size` and 4°), that of a foot in the air (0.03 of `size` and 40°) and the directions of `LYING` and `SLIDING`. The numbers of the named rows are data of those acts in shares of the body, and an author can pass a row instead.

`beastActCases.ts` goes through all names. `AutoMovieMotionAnimal.test.ts` reads the trunk at `way/trunk`, the landings at the last beat, and one name for a drawn size and for a drawn place and turn that several feet share. Earlier CI failed both quarter turns of `spin` with support and acceleration errors, which are open in Kinematics. The suites have not run on this revision, and independent review is outstanding.

- satisfied: true
