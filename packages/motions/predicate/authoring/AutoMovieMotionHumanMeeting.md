# src/authoring/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.share

## @evidence contracts/development/common.md#meaningful-documentation

An ordinary share accepts film bounds. A supplied start pins the requested contact second and two bounds give its dwell. The normal meeting admission can move a requested contact later if the participants cannot arrive by its opening.

## @evidence contracts/development/implementation.md#principled-implementation

The command translates the shared bounds into the scheduling quantities the meeting kind already uses. The kind keeps one dwell and the context resolves one agreed world contact against the participants' arrival times.

## @evidence contracts/development/implementation.md#efficient-algorithms

The window contributes two scalar reads to the one existing preparation of the shared meeting. It adds no work to posture samples.

# src/authoring/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.link

## @evidence contracts/development/common.md#meaningful-documentation

The command binds hand holds to a partner, retains a single segment bearing contact, or selects the calling actor from a jointly prepared link. Segment bearing uses the posterior elbow, the forearm midpoint, or the sternum against the partner's upper back. Moving bearing needs independently prepared complete bases with fixed attitudes and joints and identical world displacement over one affine or quadratic cell or matching minimum-jerk cells. The prepared pair requires the actor's subject, body and film clock to match its admitted role.

## @evidence contracts/development/implementation.md#principled-implementation

One-way link preparation keeps the established performer dependency. A stationary bearing hold checks its placed anchor, stable foot support, both displayed surface frames and their physical colliders before publishing a no-load contact. Stationary sternum bearing also requires a prepared base that holds the root and entered joints. Moving bearing checks the final placement of both complete bases and compares their exact nonconstant terms on the film clock. Each intersecting minimum-jerk cell must have the same two placed stop times and three higher-order coefficient vectors on both bodies. An exact comparison of the root offsets checks that separation stays fixed across subsequent cell origins. The display proof covers the half-open interval and refuses an intervening cut, track boundary or placed pose writer. The opposed material surfaces and clearance between bodies are verified at opening. The shared translation preserves that relative geometry throughout the hold. The spring requires a shared plan with two mutable gait bases. Selecting either admitted role uses the same response.

## @evidence contracts/development/implementation.md#efficient-algorithms

The paired branch makes a constant-work role selection. Each segment branch checks the material arrangement once. A stationary arm retains three joint keys. Sternum bearing and moving arm bearing use the prepared bases without writing pose channels. Moving bearing locates the opening root cell and compares a fixed number of terms per intersecting cell during admission and placement verification. It adds no playback work.

# src/authoring/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.prepareLinkPair

## @evidence contracts/development/common.md#meaningful-documentation

Both roles supply complete entries and share one contact window, an authored horizontal rest offset, and explicit spring frequency, damping and footfall lag. The command describes the supported level-ground gait, the world foot tracks, playback order and the main refusal conditions.

## @evidence contracts/development/implementation.md#principled-implementation

Native gait admission checks the leader's complete world-space root, alternating footfalls and supporting legs before placing the follower on the lagged clock. A separately supplied follower walk passes the same native admission on its own rig and must match the leader's heading and timed footfall order. The engine oscillator prepares the reciprocal opening displacement using the measured masses. Its two root curves move the hips without translating world ankle goals. The preparation bounds hip-to-ankle distances over the curve intervals and fits the retained hand to the leader's actual prepared frames. The lagged final heel strike must fall inside the hold.

## @evidence contracts/development/implementation.md#efficient-algorithms

The pair admits and places the native gait tracks once, compares both footfall schedules in one pass when they are supplied separately, and prepares one closed-form spring. Playback reads the refined correction curves and the actual leader frame through the usual evaluator. The two roles share no mutable cache and the leader reads no follower pose.

# src/authoring/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.dwell

## @evidence contracts/development/common.md#meaningful-documentation

Both roles can read the same shared interval in seconds from contact to release.

## @evidence contracts/development/implementation.md#principled-implementation

The retained interval is the difference between the shared meeting's release and contact instants, which use the same film clock.

## @evidence contracts/development/implementation.md#efficient-algorithms

The operation reads two already agreed times and subtracts them in constant work.
