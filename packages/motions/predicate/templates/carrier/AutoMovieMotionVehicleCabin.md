# src/templates/carrier/AutoMovieMotionVehicleCabin.ts#AutoMovieMotionVehicleCabin.operate

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

What hands and feet hold from beat to beat is the authored `AutoMovieMotionPassage.course`. Each moving control is one `AutoMovieMotionPosture.play`, each glance one `AutoMovieMotionReach.look`, and each return one `AutoMovieMotionReach.bring`.

A control has authored values at beats of the course. `beatOf` turns the name of a beat into its instant and passes any other moment on. The values are not interpolated here, and the pace between them is the public one that the author gives.

Hand and wheel stay together through the contact of the course and its authored `lead`. The function reads no angle of the wheel, and it moves no hand to a new grip by itself. Authored bearings, such as the seat, last for the whole act.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

