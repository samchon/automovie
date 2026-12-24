# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.sponge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Affordance.operate` of the insert kind puts the staff's sponge into the muzzle and withdraws it. `ram` and the pricking wire are the same private call with another tip and socket.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Gun, staff and hand are given; depth, speed and seconds pass through when written and are the compiler's when not. The names `sponge` and `muzzle` are the sites used when the author writes none.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `cannon-sponge-` on a small and a tall body swab the bore of the 6-pounder. They ask for the sponge on the muzzle's place as the stroke starts and ends, at least 58 cm further in at its middle for a stated depth of 60 cm, and for a hand on the staff throughout. The test beside the file checks the five instants in order.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.ram

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The insert stroke of `sponge` with the rammer's head as its tip.

The charge does not go down the bore with the head. Repair: a loose prop that a contact pushes along a guide; the place is marked in the source.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every measure is the author's or the compiler's, as in `sponge`. Only the default tip name `rammer` differs.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `cannon-ram` asks of the rammer's head what `cannon-sponge-` asks of the sponge, and of a charge in the muzzle that it goes at least 40 cm down the bore and stays there. The engine cannot fulfil the second today.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.load

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Handling.putDown` into the muzzle socket carries the charge and lets it go. The template renames its two instants to the crew's `ready` and `relax`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Setback, retreat and the finger release are given, and a carry left out is timed by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `cannon-load` asks for a grip on the charge until `placed`, for its end within 10 cm of the muzzle's place, for a charge that does not move afterwards and for a hand that has left it and the muzzle at the end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.prime

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Three acts at the vent: `prick` is the insert stroke with a wire, `seat` is `load` with a primer, and `cover` is an arm reach that keeps the index tip on the vent.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The kind is the author's choice and each kind takes its own fields. A cover's approach is given or aimed, and its hold is given.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`cannon-prime-prick` asks for the wire's point on the vent as the stroke starts and ends and at least 7 cm down it at the middle, through a wall of 8 cm. `cannon-prime-seat` asks for a primer that stays at the vent after the hand has left. `cannon-prime-cover` asks for the tip of the index on the vent for the whole of three seconds. The test beside the file holds the vent for 0.3 seconds.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.point

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Elevating is an `Affordance.operate` that turns the screw's handle. Traversing holds the trail handspike in a closed grip that follows it live.

Nothing turns the trail. Repair: a prop on the ground that the hands on it turn about where it rests; the place is marked in the source.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The screw turn in degrees and the hold are given. How the handle's turn moves the barrel belongs to the gun's own mechanism.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`cannon-point-raise` and `cannon-point-lower` give the screw a quarter turn either way and ask for a muzzle that goes up or down by 0.8 to 1 mm, where the screw's pitch and the levers of the piece give 0.88 mm. `cannon-point-traverse` asks for a hand on the handspike for the stated seconds; that the trail goes round is asked by none.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.pullLanyard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An `Affordance.operate` slides the lanyard's toggle under the closed grip, the drive that also turns the elevating screw.

The piece does not fire by itself. Repair: an object whose own law starts at an instant of a performer; the place is marked in the source.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The travel is the author's, or the toggle's own forward stop. The grip's closing time is given.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`cannon-pull-lanyard` asks for a grip on the toggle that comes back by the 3.4 inches of the primer's wire and stays there. The tests beside the file check a paced reach and a refusal on `motion.phase` when no time is given.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.crew

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A `Chain.together` starts one duty at each of the five stations at once. Each duty is the template of its name.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Chains, duties and every measure are the author's. The common start is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`cannon-crew` asks that the other four begin at the instant the sponger begins. The tests beside the file check `ready` before `relax` at all five stations and a refusal when one performer takes two of them.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.composeDrill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The seven duties are the templates of this file, each joined to the end of the one before it by a chain `sync`. A cover starts with the sponge's own `ready`, and a cue can pin the pull.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Only the order of the drill stands here. No second is worked out: each start is a relation the compiler schedules.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`cannon-drill` asks that each duty begins after the one before it has ended, from the sponge to the lanyard, and that the finger lies on the vent from the sponge's `ready` to the end of the cover. `cannon-drill-command` asks that a laid piece waits and that the hand is on the toggle at the chief's word. The test beside the file checks the grip on the lanyard at its `ready`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
