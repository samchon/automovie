# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.on

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`on` returns the reference that `src/internal/statement/onPart.ts` states: `type: "body"`, the id from `bodyOf.id` and, for a named site, the name from `bodyOf.part`. An omitted site omits `frame`. A name that the `names` map of the body lacks passes unchanged. No pose, contact or departure is read, so there is no support to end, no landing to infer and no step to retime.

The reference reaches the engine as authored. `packages/kinematics/src/internal/staging-reading/resolveBodyFrame.ts` takes the root link when `frame` is absent and otherwise looks the name up in the rig of that body. It reports an unknown name through `Reading.refuseName` and never replaces it with a default. Every link or site therefore follows its own body in whatever action names it.

`on` has no phase, support or join. An action that names the site states those, and its own answer covers them.

- satisfied: true

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.beside

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`beside` returns the offset that `src/internal/statement/shifted.ts` states: the given frame in `from`, the origin with the given rotation or `LEVEL` in `by`, and the shift object untouched. An absent shift omits the field. Numbers, lengths, draws and tables stay as the author wrote them, because nothing adds, scales or samples them.

`readFrame.ts` and `readShift.ts` under `packages/kinematics/src/internal/staging-reading` read each stated axis. `resolveFrame.ts` and `offsetFrame.ts` compose the shift and the rotation along the axes of `from`, so a nested offset composes in the order in which it is written and a moving parent carries it.

`beside` has no phase, support or join of its own. Its consumers in source use each form. `standsOn.ts` and `AutoMovieMotionLegs.ts` pass a shift alone, `AutoMovieMotionBow.ts` and `fightCourse.ts` a rotation alone, and `pistolGrip.ts` both.

- satisfied: true

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.turned

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`turned` returns the rotation that `src/internal/statement/turnedBy.ts` states: `LEVEL` with one turn that holds the axis and the degrees. The degrees keep the full staging number, so a sum, a draw or a table stays an operand, and a zero stays a stated zero.

`packages/kinematics/src/internal/staging-reading/orientRotation.ts` reads the angle of each turn and multiplies successive turns on the right, each about the axes that the one before left. Two `turned` values in nested `beside` calls therefore keep their nesting order. Motions computes no quaternion.

`turned` is the third argument of `beside` and has no phase, support or join. In source, `AutoMovieMotionBow.ts` passes the bend of a bow and `pistolGrip.ts` a sum with a sign for the hand.

- satisfied: true

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.facing

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`facing` calls `shifted` with no shift and the unit quaternion `(0, 0, 1, 0)`, half a turn about the local +Z. The frame passes through untouched. The rotation is one fixed value for two surfaces whose normals oppose each other. It depends on no pose, so it infers no landing and solves no contact.

The staging reader composes it like every other offset, through `resolveFrame.ts` and `offsetFrame.ts`. Local X and Y reverse and Z stays, so a second `facing` around the first restores the attitude.

`facing` has no phase, support or join. The contacts that use it state those. In source, `foothold.ts` faces soles, `grip.ts` and `triggerDrawn.ts` the hand, and `AutoMovieMotionCarrying.ts` and `AutoMovieMotionHandling.ts` the surface that a load meets.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.held

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`held` returns the reference that `src/internal/statement/held.ts` states: the given frame and the given moment. Motions samples no pose. The frame names the event at which it freezes, and that event keeps its own clock.

`packages/kinematics/src/internal/staging-reading/resolveFrame.ts` resolves the frame and moment by name and derives one frame that carries that moment. `packages/kinematics/src/internal/frame-moving/keptFrames.ts` places the inner frame at it, and `placeFrame.ts` reports a held frame whose place is not given. A later start of the consumer therefore changes nothing about the frozen place.

`held` has no phase, support or join. In source, `standsOn.ts` freezes the stance at `stood`, `AutoMovieMotionLegs.ts` the course at its start, and `AutoMovieMotionBow.ts` holds its body and hips frames before the bend.

- satisfied: true

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.moment

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`moment` returns the reference that `src/internal/statement/at.ts` states: the id and, where the author gives one, the offset. A zero offset stays stated and an absent one stays absent. Motions reads no clock and adds no seconds.

`packages/kinematics/src/internal/staging-reading/findMoment.ts` finds the named event and derives the offset moment from it, so the offset follows its source event when that one moves and never moves it. `findEntry.ts` reports an unknown name through `Reading.refuseName`.

`moment` is the event by which a phase starts or ends, and it has no phase of its own. The templates state their own moments with the same `at`.

- satisfied: true

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.kept

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`kept` returns the six directions that `src/internal/statement/keptFrom.ts` states. All of them hold one object, `type: "kept"` with the given moment. Motions measures no offset between the two bodies.

`packages/kinematics/src/internal/frame-moving/keptDirections.ts` reads each direction at that moment, in the frame of the relation that uses it, so the partner is followed after it. A varied offset also gives one moment. `drawNumber.ts` keys a draw in a moment by the canonical value of that moment and not by the direction that names it, and `findMoment.ts` derives one moment for equal offsets.

`kept` has no phase, support or join. The contact that takes it states when it begins and ends.

- satisfied: true

