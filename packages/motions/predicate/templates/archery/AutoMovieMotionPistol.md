# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.carry

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The firing hand and the supporting hand are two calls of `AutoMovieMotionContact.hold`, each with fingers by `AutoMovieMotionGrip.closes` and `AutoMovieMotionClosing.close`. The sights come to their place by `AutoMovieMotionReach.bring`, the gaze by `AutoMovieMotionAttention.attend`, and index finger and trigger by `AutoMovieMotionPosture.show`.

`placeOf` writes where the sights shall be. For `aim` it is a frame at the eye that looks at the mark, moved forward by the authored reach. For a ready carriage it is an authored place in leg lengths with an authored rise. The direction to the mark exists only as the public `aimed` frame.

`pistolGrip` states the palm on the grip by the authored radius and turn. Without a mark no gaze is stated, and a ready carriage states no place of the eye. `shown` and `end` are the arrival of the sights.

In `src/templates/archery/AutoMovieMotionPistol.test.ts`, "is aimed over its sights by the eye of the %s hand that shoots, as far ahead as asked" fails if the place is not the authored reach on the public `aimed` frame, or if a gaze is stated without a mark. "is carried ready on the side of the hand that shoots, with the muzzle up or down" fails if a ready carriage states the eye. "both hands read one drawn grip, and the sights one drawn tolerance and reach" fails if a part draws a number of its own.

- satisfied: true

# src/templates/archery/AutoMovieMotionPistol.ts#AutoMovieMotionPistol.fire

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hold on the pistol is that of `carry`, from the same helper and the same primitives. The shot is one `AutoMovieMotionShooting.shoot` that begins when the sights are there. After it, `AutoMovieMotionReach.bring` keeps the sights on the line, and `AutoMovieMotionPosture.play` keeps the trigger at rest until the finger meets it.

`triggerDrawn` puts the pad of the index finger on the face of the trigger and hands the authored travel and release to `shoot`. The kick is authored: a move, a turn, a rise and a return, stated for the sights in their own target frame.

The sights stay until `launch`, which they read from the shot, and come back in the authored time. `meets`, `break`, `launch` and `end` are authored counts or names of the shot. No recoil is computed from a mass or a charge.

In `src/templates/archery/AutoMovieMotionPistol.test.ts`, "is fired once the sights are there, taken by the kick and brought back on the same mark" fails if the sights are still held during the kick or come back to another place. "the shot takes its target or speed from launch without retiming the grip or recovery" fails if the way of the shot changes anything else in the act.

- satisfied: true
