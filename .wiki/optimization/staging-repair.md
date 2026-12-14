# Staging contacts across gallery takes

The [website check on `0d8b3aeaf3`](https://github.com/samchon/automovie/actions/runs/49385631640/job/151995795924) includes playback failures outside the [profile](https://github.com/samchon/automovie/actions/runs/49385631634/job/152002103575). Match the scene and take index before tracing a missing anchor to the first refused action. Keep the four [cast, seed and skill choices](../../gallery/src/scenes/data/SceneTakes.ts) together.

## A ground ball

In [At bat](../../gallery/src/scenes/data/SCENES_GAMES.ts), three takes put the ball 1.01 m from the crouching fielder's shoulders. The other cast refused the bat contact before the throw could reach the glove. The [swing](ground-ball.md) and the pitch still meet at the same event.

The [drive](../../gallery/src/scenes/data/sportImpact.ts) now goes down at 8.5 m/s. For centre height 1.05 m, radius about 0.037 m and gravity 9.80665 m/s², the downward speed at the turf is about 9.6 m/s. Restitution 0.34 gives an upward speed of about 3.3 m/s and an apex near 0.58 m. These are estimates for staging. The ball has [zero tangential loss](../../packages/motions/src/internal/custody/sphered.ts), so the mark at 0.47 s uses the horizontal launch velocity through the bounce. The shortstop faces the plate with the mark ahead and to the glove side. The [scene check](../../gallery/src/checks/checkSportImpacts.ts) reads the actual first collision, capture time and pocket gap for all four takes.

## Reaching from a fixed stance

| Scene | Cause and choice | What to inspect in playback |
| --- | --- | --- |
| [Farewell](../../gallery/src/scenes/data/SCENES_DAILY.ts) | Tia tilted toward the offered cheek, Uli reached diagonally from behind Val, and Tia's short exit could finish before the comfort hold. Roll toward the opposite shoulder, align Uli behind Val and extend the exit along the platform. | Check the displayed head and neck during both approaches and the whole body during the pat and comfort. Compare the cut with the end of the trudge. |
| [Load the washer](../../gallery/src/scenes/data/SCENES_HOUSEHOLD.ts) | The left hand fell 11 to 23 mm short on the hinge arc. Stand nearer its open end and farther back from the moving door. | Check the full 94° opening, right-hand pickup, drum seat and closing arc. |
| [Mop the floor](../../gallery/src/scenes/data/SCENES_HOUSEHOLD.ts) | One cast missed initial closure and the other missed full extension. Bring the parked shaft closer, use a 1.4 m shaft and raise the pad centre by the vertical projection of its half-depth at full tilt. | Check both grip sites, the 0.25 m stroke and the bottom edge through the interpolated tilt. |
| [Dinner](../../gallery/src/scenes/data/SCENES_PLANNED.ts) | The host had to carry a platter toward the guest with the outside arm. The inside hands now take opposite rims in sequence. | Check the seated wrist turns and both releases. Ben depends on Ade's successful placement. |
| [Van and pickup](../../gallery/src/scenes/data/SCENES_PLANNED.ts) | Opening the gate with the left hand and setting down the toolbox with the right require different shoulder positions. Turn into the opening and step sideways after release. | Check the handle throughout the swing, the carried case and all four feet on the lowered gate. |

[ozz-animation `744eb9d99f60`, IKTwoBoneJob](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/ik_two_bone_job.cc) distinguishes reaching the target from producing joint rotations. Here the authored marks only set up the reach. The existing displayed contact, clearance and timing checks still decide the outcome. The revised takes have not been played.
