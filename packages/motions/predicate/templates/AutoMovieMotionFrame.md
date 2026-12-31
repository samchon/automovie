# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.on

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`on` returns the reference that `src/internal/statement/onPart.ts` states: `type: "body"`, the id from `bodyOf.id` and, for a named site, the name from `bodyOf.part`. An omitted site omits `frame`. A name that the `names` map of the body lacks passes unchanged. No pose, contact or departure is read, so there is no support to end, no landing to infer and no step to retime.

The reference reaches the engine as authored. `packages/kinematics/src/internal/staging-reading/resolveBodyFrame.ts` takes the root link when `frame` is absent and otherwise looks the name up in the rig of that body. It reports an unknown name through `Reading.refuseName` and never replaces it with a default. Every link or site therefore follows its own body in whatever action names it.

`on` has no phase, support or join. An action that names the site states those, and its own answer covers them. Consumers in source include `src/internal/whole-body/standsOn.ts` for the hips, chest and soles, `src/internal/handling/grip.ts` for the palm, `AutoMovieMotionJump.ts` for the turning body and the scaffold's `walks.ts`.

`src/templates/AutoMovieMotionFrame.test.ts#a site has the name that the rig of its own body has for it` states each option apart: a plain id, a site, a mapped site and a name outside the map. It fails if the root gains a `frame` or a map is ignored.

The answer rests on this source trace. Earlier CI passed the six cases that the file had then. The present seven cases with their tighter limits have not run, and no independent review has read this revision. Motions owns both checks.

- satisfied: true

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.beside

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`beside` returns the offset that `src/internal/statement/shifted.ts` states: the given frame in `from`, the origin with the given rotation or `LEVEL` in `by`, and the shift object untouched. An absent shift omits the field. Numbers, lengths, draws and tables stay as the author wrote them, because nothing adds, scales or samples them.

`readFrame.ts` and `readShift.ts` under `packages/kinematics/src/internal/staging-reading` read each stated axis. `resolveFrame.ts` and `offsetFrame.ts` compose the shift and the rotation along the axes of `from`, so a nested offset composes in the order in which it is written and a moving parent carries it.

`beside` has no phase, support or join of its own. Its consumers in source use each form. `standsOn.ts` and `AutoMovieMotionLegs.ts` pass a shift alone, `AutoMovieMotionBow.ts` and `fightCourse.ts` a rotation alone, and `pistolGrip.ts` both.

`src/templates/AutoMovieMotionFrame.test.ts#a frame stands beside another one along the axes of that one, and may be turned` states the shifted and the turned form and fails if an absent axis becomes a number. `a frozen frame keeps its quarter turn while the rider turns with the cart` expects the marker 0.4 m along the turned local Z, at world X = 0.4 m, which a world-space offset would miss.

An earlier run of the turning cart missed that contact by 20 mm, and a later run reached it after a correction in Kinematics. The answer rests on the source trace, not on those runs. The present file with its 0.4 mm limits has not run and lacks an independent review. Motions owns both checks.

- satisfied: true

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.turned

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`turned` returns the rotation that `src/internal/statement/turnedBy.ts` states: `LEVEL` with one turn that holds the axis and the degrees. The degrees keep the full staging number, so a sum, a draw or a table stays an operand, and a zero stays a stated zero.

`packages/kinematics/src/internal/staging-reading/orientRotation.ts` reads the angle of each turn and multiplies successive turns on the right, each about the axes that the one before left. Two `turned` values in nested `beside` calls therefore keep their nesting order. Motions computes no quaternion.

`turned` is the third argument of `beside` and has no phase, support or join. In source, `AutoMovieMotionBow.ts` passes the bend of a bow and `pistolGrip.ts` a sum with a sign for the hand.

`src/templates/AutoMovieMotionFrame.test.ts#a frame stands beside another one along the axes of that one, and may be turned` reads the declared turn with a literal, a drawn and a tabled angle, which each stay the operand that the author gave. The varied case passes `sum(60, 30)` and expects the full attitude of a 90° turn after a reversal, including twist. The turning cart composes quarter turns about X and Z and expects axes that the opposite order would not give.

The answer rests on this source trace. The present file has not run and lacks an independent review. Motions owns both checks.

- satisfied: true

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.facing

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`facing` calls `shifted` with no shift and the unit quaternion `(0, 0, 1, 0)`, half a turn about the local +Z. The frame passes through untouched. The rotation is one fixed value for two surfaces whose normals oppose each other. It depends on no pose, so it infers no landing and solves no contact.

The staging reader composes it like every other offset, through `resolveFrame.ts` and `offsetFrame.ts`. Local X and Y reverse and Z stays, so a second `facing` around the first restores the attitude.

`facing` has no phase, support or join. The contacts that use it state those. In source, `foothold.ts` faces soles, `grip.ts` and `triggerDrawn.ts` the hand, and `AutoMovieMotionCarrying.ts` and `AutoMovieMotionHandling.ts` the surface that a load meets.

`src/templates/AutoMovieMotionFrame.test.ts#a site that is faced keeps its place and turns half about its own +Z` states the quaternion and the missing shift. The varied case and the turning cart compare the full attitude of a faced frame within 0.5°, so a wrong twist fails even where the normals agree.

The answer rests on this source trace. Earlier CI passed the six cases of the file at that time. The present file with its tighter position limit has not run and lacks an independent review. Motions owns both checks.

- satisfied: true

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.held

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`held` returns the reference that `src/internal/statement/held.ts` states: the given frame and the given moment. Motions samples no pose. The frame names the event at which it freezes, and that event keeps its own clock.

`packages/kinematics/src/internal/staging-reading/resolveFrame.ts` resolves the frame and the moment by name and derives one frame that carries that moment. `packages/kinematics/src/internal/frame-moving/keptFrames.ts` places the inner frame at it, and `placeFrame.ts` reports a held frame whose place is not given. A later start of the consumer therefore changes nothing about the frozen place.

`held` has no phase, support or join. In source, `standsOn.ts` freezes the stance at `stood`, `AutoMovieMotionLegs.ts` the course at its start and `AutoMovieMotionBow.ts` the weight and the root before the bend.

`src/templates/AutoMovieMotionFrame.test.ts#a moment, a frame as it stood then and a hold that keeps it name the same instant` reads the reference. `a frame held on its way stays where it was then, and a kept hold goes on with a partner that moves` expects the marker at the authored midpoint of 0.2 m after the cart has gone on to 0.4 m, which a live frame would miss.

An earlier run of the turning cart showed a jump of the marker's rate at the freeze and a 20 mm miss. After the correction in Kinematics, a later run kept the frozen place and attitude. The answer rests on the source trace, not on those runs. The present file has not run and lacks an independent review. Motions owns both checks.

- satisfied: true

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.moment

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`moment` returns the reference that `src/internal/statement/at.ts` states: the id and, where the author gives one, the offset. A zero offset stays stated and an absent one stays absent. Motions reads no clock and adds no seconds.

`packages/kinematics/src/internal/staging-reading/findMoment.ts` finds the named event and derives the offset moment from it, so the offset follows its source event when that one moves and never moves it. `findEntry.ts` reports an unknown name through `Reading.refuseName`.

`moment` is the event by which a phase starts or ends, and it has no phase of its own. In source, `transitionActs.ts` ties acts to each other through it. The templates state their own moments with the same `at`.

`src/templates/AutoMovieMotionFrame.test.ts#a moment, a frame as it stood then and a hold that keeps it name the same instant` reads the reference with and without an offset. `a kept rider leaves a moving cart at a named offset and keeps its velocity` expects the release 0.4 s before `moves/end` while the cart keeps its clock, and expects the compiler to name `missingStop` when the event does not exist.

The answer rests on this source trace. The case with the rider has not run yet, neither has the rest of the present file, and no independent review has read this revision. Motions owns both checks.

- satisfied: true

# src/templates/AutoMovieMotionFrame.ts#AutoMovieMotionFrame.kept

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`kept` returns the six directions that `src/internal/statement/keptFrom.ts` states. All of them hold one object, `type: "kept"` with the given moment. Motions measures no offset between the two bodies.

`packages/kinematics/src/internal/frame-moving/keptDirections.ts` reads each direction at that moment, in the frame of the relation that uses it, so the partner is followed after it. A varied offset also gives one moment. `drawNumber.ts` keys a draw in a moment by the canonical value of that moment and not by the direction that names it, and `findMoment.ts` derives one moment for equal offsets.

`kept` has no phase, support or join. The contact that takes it states when it begins and ends. In source, `AutoMovieMotionHandling.ts` keeps a thing at `home`, and the scaffold's `walks.ts` keeps a stand.

`src/templates/AutoMovieMotionFrame.test.ts#a moment, a frame as it stood then and a hold that keeps it name the same instant` reads all six directions, at a plain moment and at one with a drawn offset, and fails if one is missing or names another moment. The cart cases expect the rider to go and turn with the cart, unlike a frame that is `held` in the world.

The answer rests on this source trace. The present file has not run and lacks an independent review. Motions owns both checks.

- satisfied: true
