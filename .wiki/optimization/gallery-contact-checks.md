# Ball transfers and kick recovery

At `7cd72809d2`, local session `96280` refused all four takes each of `ball-yard` and `kickboxing-round` before playback. The ball had no scene contact check. The bout measured closing distance, the counter and the final reaction. Neither result established whether the hands held the ball or the feet returned to the floor.

## Displayed contacts

[Drake PositionConstraint at a09e1934c7ef](https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/multibody/inverse_kinematics/position_constraint.cc#L132) resolves a point in another frame at one configuration. The gallery reads the ball centre in each displayed wrist frame at the same second. Comparing the offset to the first grip detects slip even as a performer turns. The signed distance from the centre to each hand's nearest collider, less the sphere radius, checks the surface gap and penetration. A possession's hand list combines different instants, so it cannot establish simultaneous contact.

The yard requires a right-hand pickup, two catches with both hands and retained possession through the final carry. The throw and pass reach their receivers after 0.5 and 0.6 seconds respectively. Read both sides of launch and capture at the grip clock precision of one nanosecond and halve the interval on an apparent jump. This checks position at the transfer while allowing a velocity change.

The bout uses the rear leg for the round kicks and teep and the lead leg for the switch kick. Read both feet from launch through the following entry. Check the support ball against its launch position throughout the turn. Allow the heel to lift, then require a heel planted at launch to return by recovery. Confirm that the kicking foot leaves the floor at impact and returns to its plant before any cut.

## Cost and limits

The bake and scene runner reuse the admitted performance. Prepare hand distance readers per distinct shape and sole readers per performer. Read each hold or kick at the scene frame rate, exact boundaries and action cues. The checks use the existing site, rigid penetration, slip and jump bounds and the foot bearing classification. They do not establish continuous clearance between samples or detect rotation of a featureless ball about its centre.

Run the two focused gallery suites and all four takes of both scenes in the next batch. Record the first failing actor, hand or foot, time and distance. Verify the website scene job on the same revision. Playback, added cost and visual quality remain unverified.
