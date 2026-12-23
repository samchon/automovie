# src/composition/AutoMovieMotionComposition.ts#AutoMovieMotionComposition.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A part becomes a node of the composition tree: a node is given back as it is, and an intent becomes a leaf. The node says who acts and nothing about when.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The part is the only parameter. The function reads whether it carries a tag and computes nothing.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file asks for a leaf around an intent, for the same node where a node is given and for a leaf around an intent whose further fields look like a node. No film plays the tree, since no compiler service reads one. Repair: play a tree when the `@todo` at the namespace is answered, and ask when its parts begin.

- satisfied: false

# src/composition/AutoMovieMotionComposition.ts#AutoMovieMotionComposition.intent

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One leaf of the composition tree around the author's intent. Who does what is in the intent; the schedule is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The intent is the only parameter and is not copied or read.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file asks for the very intent that was given inside the leaf. No film plays the tree, since no compiler service reads one. Repair: play a tree when the `@todo` at the namespace is answered.

- satisfied: false

# src/composition/AutoMovieMotionComposition.ts#AutoMovieMotionComposition.sequence

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One node that holds its parts in the author's order. That one part follows another is stated by the type of the node, and the seconds of each are left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The parts are the only parameters. Each goes through `of`; no length is added up and no start is worked out.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file asks for every part in its order, an intent as a leaf and a node as it was. That the second part begins as the first one ends is asked nowhere: no compiler service reads the tree. Repair: play two parts when the `@todo` at the namespace is answered, and ask for their seconds.

- satisfied: false

# src/composition/AutoMovieMotionComposition.ts#AutoMovieMotionComposition.parallel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One node whose parts begin together. The type of the node says so, and the compiler decides how long it lasts.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The parts are the only parameters. Each goes through `of`; no longest part is looked for.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file asks for every part in its order. That they begin together is asked nowhere: no compiler service reads the tree. Repair: play two parts when the `@todo` at the namespace is answered, and ask for their seconds.

- satisfied: false

# src/composition/AutoMovieMotionComposition.ts#AutoMovieMotionComposition.at

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One node that ties a part to an instant of an earlier one: the anchor, its event and occurrence, the instant of the part that falls there and the seconds between. The compiler finds the second of the anchor.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Every field of the node is a parameter. Seconds of 0 stand for an offset that is left out, which the description says. The fields of the alignment are copied one by one, and an absent one stays absent.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test beside the file asks for the offset of 0, for a stated one below 0 with its event and occurrence, and for a node whose anchor and part no further field of the alignment can replace. That the part begins there, and that an unknown anchor is refused, is asked nowhere: no compiler service reads the tree. Repair: play a reaction tied to an impact when the `@todo` at the namespace is answered, and ask for its second and for the refusal.

- satisfied: false
