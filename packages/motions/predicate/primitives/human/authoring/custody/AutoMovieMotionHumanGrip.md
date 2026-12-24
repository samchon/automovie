# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.drive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The hand, the mechanism's site and the amount of travel are given. The compiler moves the joint and keeps the hand on the site as it moves.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The travel is one number for hand and mechanism, so nothing has to be matched up here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Either hand of two unlike people slides a grip by ten and by twenty centimetres and presses a button by two, and hand or fingertip must cover the stated travel. A turn and a swing about a hinge are played by template cases on one body only, and a travel past the joint's limit has no case.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.driveTool

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A screwdriver or a key is seated in its contact and turned. The way in, the turn and the withdrawal are laid out by the compiler from the two mating sites.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Angle and clearance pass through as numbers of the author.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two unlike people seat a wrench on a bolt and turn it by 45 degrees. The wrench must stay on the bolt over the turn, have turned by that angle, and still be in the hand. The other sense of turning is only admitted, and the clearance on the way in and out is not measured.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.handBack

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The back of an open hand is laid on a region of the performer's own body between arrival and leaving. The operation exists for this one gesture, although it is a reach of one surface of the hand to a place on the body. Its type carries the `@todo` for the general form.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

There is no body measure in it, only the site and a turn.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The right hand goes to the lower back and the left one to the hip on two unlike people, and the back of the hand must lie flat on the region from arrival to leaving. The arm solve misses the lower back today, as the function's `@todo` says, so that case stays red. The turn on the site is admitted for three angles and seen for none.

- satisfied: false

# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.on

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Site, digits, stages and release are named. The reach, the closing on the actual shape and who carries the prop afterwards belong to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The author's stages are neither completed nor reordered.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Either hand of two unlike people closes on the handle of a hammer. With a release it has to hold until that instant and be empty at the end, without one it has to hold the hammer to the end. The stages after the grip, a share along the handle, a set-down at the release and a prop out of reach are not played here.

- satisfied: false
