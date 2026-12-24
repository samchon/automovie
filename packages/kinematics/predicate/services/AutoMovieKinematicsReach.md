# src/services/AutoMovieKinematicsReach.ts#AutoMovieKinematicsReach.bound

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The links between both frames, the axes of their joints and the ranges of the coordinates decide the bounds. `chainBetween` and `readReachJoint` read them by number, and `boundLength`, `boundPair` and `boundChain` see points, directions and ranges alone. No id is read.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The bounds are derived here from two laws of plane geometry. The distance over one centre of turning is the law of cosines, exact for one hinge. For a ball or several turns about one centre the angle at rest changes by at most the sum of what each of them can do. Any three points of a chain obey the triangle inequality in each pose, so the distance is bounded from joint to joint, over one length and over the pair of lengths around the joint before. The derivation stands beside each function.

Constants: both bounds are widened by 10⁻¹² of the lengths, which is about 4,000 roundings, and a range of angles by as many radians. The corners of three slides in a row are tried, 8 at most, and more slides give a wider bound. Nothing in it is a length of a body.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsReach.test.ts` draws 200 poses of an excavator, a four-legged body, a two-legged one and a lamp with a slide and a ball. For each pair of links, in both directions and with points off their joints, the distance and the turn from the sweep lie within the bounds. One hinge, a held hinge and one or two slides are compared with numbers counted by hand. Other names and lengths of 0.01 and 100 times change nothing but the size.

The tests are written and have not been run.

- satisfied: true
