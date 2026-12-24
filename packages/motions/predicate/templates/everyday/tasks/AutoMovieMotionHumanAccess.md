# src/templates/everyday/tasks/AutoMovieMotionHumanAccess.ts#AutoMovieMotionHumanAccess.unlockKnockAndRing

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A key and a card are held effectors of `Reach.arm`, or of a `Grip.on` that takes them first. The turned key drives the joint of the lock that is named by a `Mechanism.drive`. The keys of a keypad and the button of a bell are each a `Mechanism.drive` under a finger that `Reach.arm` brings there. A knock is a `Reach.arm` with a fist and one stroke stage. The gaze, the head and the trunk are operations of their own beside the hand.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The gap before the lock, the depth, the angle of the turn, the joint of the lock with its travel, the raps and all seconds are the author's, and the places are frames stated from the sites of the door, the reader and the bell. The digits of a code name its keys. A bell has one press, so the seconds between two presses repeat the seconds of the press and take part in nothing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `access-key` asks for a tip within 2 mm of the axis of the keyhole from the alignment until the key is out, 5 cm before the lock at both ends and 25 mm inside it between them, and for a little finger that goes at least 2 cm to the left with the turn and is back within 1 cm. Its key turns the thumbturn of the deadbolt. `access-card` asks for a face flat on the reader within 2 mm for 0.6 seconds and 8 cm before it earlier and later. `access-keypad` asks for the index finger at four keys in order, and `access-doorbell` for the finger on the button while it goes in by its travel and for a hand that has left the bell at the end. `access-knock` asks for three raps, a wrist that goes at least 3 cm toward the door and back, and a wrist that stays before its face.

Broken: no case asks for the turn of the thumbturn, because the door has no site on it. Repair: a site on the thumbturn of the door. No case asks that a knock turns the wrist more than the forearm. Repair: a promise that compares both bends.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
