# Ball transfers and kick recovery

At `7cd72809d2`, local session `96280` refused all four takes each of `ball-yard` and `kickboxing-round` before playback. The ball had no scene contact check. The bout measured closing distance, the counter and the final reaction. Neither result established whether the hands held the ball or the feet returned to the floor.

## Displayed contacts

[Drake PositionConstraint at a09e1934c7ef](https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/multibody/inverse_kinematics/position_constraint.cc#L132) resolves a point in another frame at one configuration. At grip closure the gallery records each touching hand collider's nearest surface point in its segment frame and the ball frame. Keeping the original offset in the ball frame accounts for the initial gap. A new nearest point each frame would let one finger replace another or the ball turn under a fixed palm. Check the original points, the ball's position and attitude in each wrist frame and the signed gap across all hand colliders.

The yard requires a right-hand pickup, two catches with both hands and retained possession through the final carry. The throw and pass reach their receivers after 0.5 and 0.6 seconds respectively. Read both sides of launch and capture at the grip clock precision of one nanosecond and halve the interval on an apparent jump. This checks position at the transfer while allowing a velocity change.

The bout uses the rear leg for the round kicks and teep and the lead leg for the switch kick. Read both feet from launch through the following entry. Check the support ball against its launch position throughout the turn. The 6 mm bearing band classifies a foot's sockets relative to one another. The absolute floor gap uses the 5 mm site bound. Allow the heel to lift, then require a heel planted at launch to return to its original horizontal position by recovery. Confirm that the kicking foot leaves the floor at impact and returns to its plant before any cut.

Read each round or switch kick's shin point 70% of the way from the displayed knee to the ankle. Compare it with the intended landing at impact. If an earlier contact interrupts the kick, use the committed knee and ankle at that contact instead. This checks the displayed position. It does not establish impact speed or certify the contact solver's choice of stop.

## Cost and limits

The bake and scene runner reuse the admitted performance and check the decoded take through the scene player's `SceneTrack.prepare` reader. Bind the reader once per take and read the requested bones and prop at the same cursor. Human's display frame exchanges X and Z, with the corresponding reflection of rotation. The toe carrier starts at `HalluxProximal`. Props already use world axes. Compose the handball's grip frame with its root to recover the centre.

The second read adds track preparation and contact queries, without replanning the take. The two paths share hand distance readers per distinct shape and sole readers per performer. Check scene frames at 12 Hz, exact boundaries and action cues. Interpolation can miss a fast contact even when the continuous motion reaches it. These samples do not establish continuous clearance between them.

Run `pnpm --filter @automovie/gallery test checkBallYard checkKickboxingRound prepareContactTrack` and all four takes of both scenes in the next batch. Record the first failing source, actor, hand or foot, time and distance. Verify the website scene job on the same revision. Playback, added cost and visual quality remain unverified.
