# src/templates/archery/AutoMovieMotionShooting.ts#AutoMovieMotionShooting.drawBow

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionShooting.ts` places `contact`, `drawn` and `end` in order. Each string relation spans `contact` to the authored `holds`. With zero lead and no change of hold, the join carries its own approach. Otherwise the `meets` goal takes the approach from `begin` to `contact`. The relation keeps its settling interval, clearance, impact settings and optional `drawn` hold. `presented` brings the anchors from contact to `drawn`. `Reach.bring` raises and `Reach.look` aims start at `begin` and continue to `end`. The joins and stance bearings remain outside the interruptible approaches. `ShootingWay` labels the interruptible group separately. The contact goal and the lasting join therefore read the same outer `@Shooting/draw` inputs by pair index, frame side, reused hold axis and tolerance field. The separate `drawn` hold applies from contact on, including at zero lead. `@Shooting/holds` binds the common release independently of those sites.

`AutoMovieMotionShooting.test.ts` plays an end that takes, draws and lets go the string with `lead` 0 and 1, `placed` and `laid` anchors, `aims` with the tip within 2 degrees at arrival and through the hold, finite and `null` `holds` and a stated `stance`. `AutoMovieMotionShooting.manner.test.ts` varies `meets`, `pulls` and `lasts` through `checkVaried` (both seeds, fresh replay, two table rows) and checks the nock and the drawn string.

The two-end case keeps the original hold in place without a second `drawn` hold. The nock rests on both sides of `contact`, `drawn` and `end`. The draw cases passed in the earlier run. The draw and manner controls passed again with all 18 cases in both files.

The earlier plays do not cover varying contact frames. Motions needs separate and grouped pairs with equal-looking draws, the relative position and full rotation of each hand at the nock and an interruption during the approach. An explicit post-contact hold must leave the approach unchanged.

Use the undeformed nock’s width for displacement and size error at the string, bounded by 0.5%. Measure each hand in its own anchor frame at full draw against the hand’s rest span. Require the same percentage there and at most 0.5° of full angular error wherever twist is constrained. Keep string release and each authored tolerance independent.

The earlier cases do not establish the zero-lead change of hold or the physical edge of a separately approached drawing pair. Motions still needs an asymmetric hold at contact and a different one during the pull, with the stated clearance, impact speed, speed tolerance and settling interval checked independently.

`drawBow` selects the grasp directions only when `drawn` is absent. The separate approach and relation otherwise receive their own directions. Motions still needs the two orientation goals compared across contact with an explicit drawing hold.

- satisfied: false

# src/templates/archery/AutoMovieMotionShooting.ts#AutoMovieMotionShooting.shoot

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionShooting.ts` keeps the authored places through `launch`. Optional `Contact.drive` drives the trigger to its pulled value at `break` and its released value at the supplied instant. `follows` binds `launch` to `break` by `lock`. `literalBend` groups only adjacent numeric values with non-object spreads into `Posture.show` in original order. Each variable bend keeps its own posture and index. Grips end at `launch`. An outgoing declaration starts `Strike.send` there, alongside `Yield.give`, springs and returns. The compiler sets `end` from the return arrivals. The builder reads each drive once before grouping, so the values and spreads used to select a run also reach its goals.

`AutoMovieMotionShooting.test.ts` checks that grouping for 8 and 16 drives, that drawn values and spreads split it, and plays speed, place and null `leaves`, `grip` and null, a trigger, kicks, springs, recovers, a pulling member and a `stance`. `AutoMovieMotionShooting.manner.test.ts` varies `breaks` and `lock` through `checkVaried` and checks the launch and the flight.

The drive comparison reads six instants with literal values, separate draws and a spread. The lever varies across two seeds while the string follows the same path. The launch test measures both sides of the nock and bolt from played positions. The unstated speed and 4 and 12 m/s passed. At 16 m/s the nock reached only 14.63 m/s without a finding. The two files previously passed 17 of 18 cases. After the Kinematics release change, the unchanged 16 m/s check passed along with the other 17 cases in both files. The incoming nock speed now matches the departing bolt.

The earlier release result predates the current drive, yield and goal declarations. Motions needs the grouped and separate drives on one revision, including draws beside literal runs, a zero lock, the 16 m/s release and interruption while the trigger is moving. The release speed has its own tolerance.

For the shot compare the projectile in launch coordinates and each moving control in its mount. The 0.5% displacement and size limits use the original projectile diameter for the shot and the lever span for the control. Compare the shortest rotation including twist within 0.5°. The lock and the speed at separation have their own requirements.

- satisfied: false
