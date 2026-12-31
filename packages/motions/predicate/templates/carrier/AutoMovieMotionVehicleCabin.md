# src/templates/carrier/AutoMovieMotionVehicleCabin.ts#AutoMovieMotionVehicleCabin.operate

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

What hands and feet hold from beat to beat is the authored `AutoMovieMotionPassage.course`. Each moving control is one `AutoMovieMotionPosture.play`, each glance one `AutoMovieMotionReach.look`, and each return one `AutoMovieMotionReach.bring`.

A control has authored values at beats of the course. `beatOf` turns the name of a beat into its instant and passes any other moment on. The values are not interpolated here, and the pace between them is the public one that the author gives.

Hand and wheel stay together through the contact of the course and its authored `lead`. The function reads no angle of the wheel, and it moves no hand to a new grip by itself. Authored bearings, such as the seat, last for the whole act.

In `src/templates/carrier/AutoMovieMotionVehicleCabin.test.ts`, "a control moves on while one end hands it to the next, and a second one waits for its turn" fails if a value misses its beat or a hand takes a grip that the course does not state. "operate covers aims and bearings" fails if a glance misses its span or a bearing ends before the act. "the control is released in motion at a cut, bar length %s" fails if the grip outlasts the cut.

- satisfied: true
