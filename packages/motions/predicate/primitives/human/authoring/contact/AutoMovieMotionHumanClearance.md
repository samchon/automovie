# src/primitives/human/authoring/contact/AutoMovieMotionHumanClearance.ts#AutoMovieMotionHumanClearance.stayBetween

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

This is a requirement and no movement. A point, two lines and an instant are named, and the comparison of the point with the lines on the played body belongs to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It measures nothing. The props receive their kind and are returned.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The clearance suite stands two unlike people at the origin. Lines a metre behind and ahead of the chest have to be accepted, and lines two and three metres behind have to be refused on `target`. The compiler has no check of a point against two lines yet, so it refuses both, and the accepted case fails. The function carries the `@todo` for that check. Once it stands, this suite judges it as written.

- satisfied: false

# src/primitives/human/authoring/contact/AutoMovieMotionHumanClearance.ts#AutoMovieMotionHumanClearance.keep

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Parts, an obstacle, a gap and a passage are named. The compiler measures the separation over the whole passage and refuses a body that comes nearer. The body is moved by another operation of the same action, and the `@todo` states the path the compiler lacks for doing that itself.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The props receive their kind and are returned.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

For two unlike people and two gaps, a wall cuts the standing chest by three centimetres. With a lean back over the passage the case has to play, the chest has to stay the gap behind the wall from `reach` to `pass`, and the body has to stand where it stood at the end. Without the lean the same case has to be refused for its clearance. A thing, an aperture and a stated opening are the three other obstacles, and no case of this suite uses one. Each needs a passage that fits and one that does not.

- satisfied: false
