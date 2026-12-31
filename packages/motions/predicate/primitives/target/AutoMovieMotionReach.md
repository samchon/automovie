# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.bring

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares an end that comes to a target and may stay there, such as a hand at a handle. The author names the end, the target frame, the held directions, the arrival, the stay, the joints that may move, the rank and the stance. The compiler finds the pose that reaches the target and follows it if it moves.

`wished` turns the target into one public frame goal. A turn that `hold` leaves out is open, and a stated one replaces that. `by`, `rank`, `tolerance` and `approach` are copied, with `begin` as the start where the approach names none. An absent tolerance is left out, so that of the staging applies. The stay is a moment for zero, and otherwise an interval that carries the rule for coincident ends.

An absent `stays` means that the end arrives and does not stay. The stance passes through `borne` and `stood`, as in `Contact.hold`. The target is always a frame reference, so no position of it is read here.

`Pistol`, `Sign` and `PropActs` call it. The two ranks, the moving target, the target out of reach, the tolerance of a single target and the base of a stance at a literal and at a derived arrival of zero are cases in the Reach suites. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.keep

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares that a frame stays at a place for a time, such as the hips of a swimmer who treads water. The author gives the frame, the frame it is stated in, the axes that count, the spread and the duration.

`settled` turns that into one public frame goal named `stays`. An axis or a turn that the placing leaves out is stated as open, and the spread is copied as the tolerance. The goal has no approach, because the frame shall be there from the begin on. If it is elsewhere at the begin, the compiler reports the miss and nothing here leads it back.

The window runs from `begin` to `end`. `goalInterval` adds the public rule that the wish holds at one moment if both ends coincide, so a duration of 0 does not lose it. With `null` the window stays open.

It was added because `AutoMovieMotionAquatic.treadWater` could only write this goal itself. `AutoMovieMotionReach.test.ts` holds one axis for a time, for a duration of 0 and without an end. It has not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.through

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares an end that passes several targets in order without having to stop. Each target has a goal at its own instant `arrival0`, `arrival1` and so on, which counts from the one before, and `end` is at the last. The stance at each target is stated with bases and wishes at the same instant.

Only the first target sets out from `begin`. A later one has an approach from an earlier moment only where the author writes it, so the compiler may carry the speed through. If the stance places the body too, a deferred start of the approach is named once by `sharedMoment` for the end and for the body.

The order of the targets is that of the author. No distance is compared, and no speed at a target is stated. `Fight`, `Handling` and the staged grappling and prop cases use it. The speed through the first target and the unreachable target are cases in the Reach suites. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.repeat

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares an end that visits places and touches in every pass, such as a hand that taps or strokes. One public `cycle` holds a frame goal for each place and a relation for each touch. Shares, their optional total, the period and the number of passes are authored.

The time at which the end sets out for a place is an instant of the member, named `placeSets` with the index. The goal refers to it one pass earlier with `later: -1`. The author gives this share, so nothing searches for the preceding departure. A null share states no start.

`touchesOf` treats touches the same way. A numeric boundary becomes a `between` reference with its total, an authored instant passes through, and only the end of a touch may lie in a later pass. Deferred shares are named by place and field and drawn once per pass.

`Juggling`, `ToolUse`, `Touch`, `Social`, `Sign` and `Face` repeat with it. The moving marker, the touches over a border, and seeded shares that differ from pass to pass are cases in `AutoMovieMotionReach.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.look

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a frame whose axis points toward a target, such as eyes, a head, a lamp or a barrel. The author names the frame, the axis, the target and the largest angle by which it may miss. The compiler turns the body until the declared angle is small enough.

The wish is a public measure of type `angle` between the axis of the frame and the same axis of an `aimed` frame that looks from it to the target. The bounds are 0 and `within`. The direction to the target therefore exists only as a reference, and the function computes neither a vector nor an angle. `sharedFrame` names the frame once because three places refer to it.

The times are those of `bring`, with an explicit stay. `approach`, `by` and `rank` are copied. `Attention`, `Gesture`, `Striking`, `Shooting`, `Face`, `VehicleCabin` and `Social` aim with it. The target that crosses the view and the one behind the body are cases in `AutoMovieMotionReach.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/target/AutoMovieMotionReach.ts#AutoMovieMotionReach.apart

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares that two sets of bodies keep a distance for a time. The author names both sets, the margin, which side yields and the duration. They become one public `meeting` with a law of type `clear`. The function never reads a distance, and it moves neither side.

`yields` is left out where the author does not state it, so the meaning of the public law applies. The sets are passed as given, including parts and exceptions. A margin that cannot be kept stays declared for the compiler to judge.

`Mount` and `Social` call it, and `carCases.ts` keeps a head clear of the car with it. The yielding side, the margin and the case without room in `AutoMovieMotionReach.bodies.test.ts` have not run on this revision, and independent review is outstanding.

- satisfied: true
