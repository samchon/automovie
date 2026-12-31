# src/services/AutoMovieKinematicsMovementWriting.ts#AutoMovieKinematicsMovementWriting.measureStruts

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Tells where a tie that cannot be stretched would have to be longer than it is, because both of its ends are led and a tie leads nothing. It applies to every influence whose law is a tie with `stretch: null`, whatever it joins. [measureStruts](../../src/internal/piece-joining/measureStruts.ts) names no action, body or rig.

[playStagingMotion](../../src/internal/staging-playing/playStagingMotion.ts) is its one shipped caller. It hands over the movement and the motion that was written from it, for a whole staging and for the prefix that a failed staging leaves. Places come from `frameMotion` and `followLoose`, the length from `writeSize`, and the moving frames of the proof from [moveBodies](../../src/internal/motion-measuring/moveBodies.ts).

No pose is solved and nothing is simulated. `src/services/AutoMovieKinematicsMovementWriting.test.ts#stand, write (named and draft), and measureStruts work across unrelated rigs, scales, and orientations` has two posts at two scales and a tie over a pulley. `src/internal/outside-influence/measureInfluence.test.ts#a tie that cannot be stretched is played as its ends are led, and its greatest excess is told` has ends that move.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Only ties with `stretch: null` are read. One that no requested output depends on (`timed.demand.unread`) is left out, because its bodies were not solved for. The time in which something on the way moves by itself is left out, because the simulation holds the length there. `bendsOf` reads the pieces of the named bodies alone: the public case counts 0 reads of a bystander.
- Direct calculation: reviewed and applied. The way is the sum of the distances from one point to the next, read from the curves.
- Solving: reviewed and not applied. The question is whether a known function passes a known bound, so nothing is unknown.
- Decomposition: reviewed and applied. Each tie is judged alone. Readings that show a miss come first, and only a tie without one asks for the proof.
- Bounds: reviewed and applied. [findStrutOpen](../../src/internal/piece-joining/findStrutOpen.ts) bounds the way over a whole span from its middle. With `r` from one point to the next, the second rate of `|r|` is at least `-|r''|`, so the way is at most its straight continuation to one of both ends and `h² / 2` times the greatest `|r''|` more. The length of the tie is bounded from below in the same way. [curveSpread](../../src/internal/motion-measuring/curveSpread.ts) bounds how far the second rates can be from those in the middle, and `SPREAD_ROUNDING` adds what rounding can take. [findUnproved](../../src/internal/motion-measuring/findUnproved.ts) halves an open span down to the time tolerance and at most 512 times for one tie.
- Simplification: reviewed and applied. The members that move by themselves and the grouped pieces are listed once for all ties, and one draft serves all ties when no motion was handed over.
- Approximation: reviewed and applied. Readings at the moments, the bends, the middles between them and the pictures can show a miss and never prove its absence. What the curves do not prove is told as an `undecided` warning at the first open second. A tie with an end on a loose part, or on a place between several frames, has no such bound and is told the same way.

No case has a tie that is longest between two readings, one whose begin never comes, or one with a loose end that is led. The added readings and the halvings of a long movement near its limit are not measured. The public movement writing control passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The proof takes the span bounds of `motion-measuring`, which [prepareBearingMeasure](../../src/internal/motion-measuring/prepareBearingMeasure.ts) uses for its own measure, and reads the motion that playback is given. So `playStagingMotion` writes no second motion for it. A direct caller without a motion gets one draft, and only once a tie needs a proof. The draft tells nothing, because whoever wrote the motion has told what its writing changed.

Nothing is kept between calls. The check runs once behind the compilation of a staging or of its prefix, and playback asks for none of it. The public case compared a repeated call and passed.

- satisfied: true

# src/services/AutoMovieKinematicsMovementWriting.ts#AutoMovieKinematicsMovementWriting.stand

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Gives every body the pieces of a movement in which it stays where it starts, from [standPieces](../../src/internal/piece-joining/standPieces.ts). Places come from `placeStarts`, which reads the declared start of any rig, and nothing in it asks which rig that is.

[compileStagingMotion](../../src/internal/staging-playing/compileStagingMotion.ts) calls it where a staging has no movement that could be played, so that the bodies are still shown at their starts. No unknown is left, so nothing is solved. The public case stands a person, an excavator and single posts at two scales.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. A body that exists for no time gets no piece. A coordinate that stays gets `null` for its curve and its value in `still`.
- Direct calculation: reviewed and applied. The start gives the place and the attitude, and one constant curve holds each.
- Solving: reviewed and not applicable. Nothing is unknown.
- Decomposition: reviewed and applied. The starts are found once for all bodies, because one can lie on another. Each piece then follows from its own start.
- Bounds: reviewed and not applicable. A constant needs none.
- Simplification: reviewed and applied. The starts are indexed by body once, so each piece finds its own without a search.
- Approximation: reviewed and not applicable. The curves hold the start itself.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

It takes the start poses from the pass that the compiler injects (`startsOf`, `sweepTree` and `placeFrames` by way of `placeStarts`) and calculates none of them again. It keeps nothing between calls, so an edited and restored staging gives equal pieces, which the public case compares. Playback reads the written motion and never calls it.

- satisfied: true

# src/services/AutoMovieKinematicsMovementWriting.ts#AutoMovieKinematicsMovementWriting.write

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Puts the pieces of a movement, the runs of what moved by itself, the joint loops that opened and the impacts into one motion, by [writeMovement](../../src/internal/piece-joining/writeMovement.ts) and [assembleMovement](../../src/internal/piece-joining/assembleMovement.ts). It knows bodies, parts and seconds by number.

Its callers want different motions of one movement. [playStagingMotion](../../src/internal/staging-playing/playStagingMotion.ts) wants the named one and the draft that a later decision reads, [playLeg](../../src/internal/staging-playing/playLeg.ts) the draft that a leg is checked by, and [reportPlayed](../../src/internal/staging-playing/reportPlayed.ts) the movement before its corrections. Serialization belongs to `AutoMovieKinematicsMotionWriting`, attitudes to `unitAttitude` and impacts to `eventsOfImpacts` and `impactsOfRuns`. Nothing is solved here.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. A single demanded second drops all that lies before it: [trimPrefixForPoint](../../src/internal/piece-joining/trimPrefixForPoint.ts) keeps the pieces from the seam on. It leaves the motion whole where a loose part, an opened loop, a parted link or a tie reads the past. Pieces are split only for bodies that an impact names.
- Direct calculation: reviewed and applied. States are merged, attitudes brought to unit length and curves cut at the impacts. All of that is closed.
- Solving: reviewed and not applicable. The movement is given.
- Decomposition: reviewed and applied. Attitudes are brought to unit length before a piece is cut, because doing it behind the cut would change the turn away from it. What a run leaves is merged for each body and part alone.
- Bounds: reviewed and applied. An attitude that is valid already stays untouched. One that is not is halved at most eight times until its direction is proved within the angle tolerance of the staging.
- Simplification: reviewed and applied. Unchanged pieces and attitudes stay the same objects, and known loose parts are found by a set.
- Approximation: reviewed and applied. An attitude whose direction stays without a proof is told with its first open time by `projectionWarning`. A cut keeps the cubic of a piece, so it adds no error of fitting. The seam keeps whole cubics and moves none of their coefficients.

The seam of a trimmed prefix on either side of the asked second has no case on the present source. That belongs to the test stage.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A named motion goes through the writer that the compiler injects (`passes.writeMotion`), a draft directly to `AutoMovieKinematicsMotionWriting.draft`. Cutting and trimming use the pieces that the movement has and build none anew. Nothing is kept between calls, and the public case compares two calls with the same movement.

The motion is written before playback. A reader of it calls neither this function nor a solver.

- satisfied: true
