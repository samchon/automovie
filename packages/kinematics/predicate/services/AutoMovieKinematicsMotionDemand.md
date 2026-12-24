# src/services/AutoMovieKinematicsMotionDemand.ts#AutoMovieKinematicsMotionDemand.trace

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The outputs of the request, what each statement reads and may move, the ties between coordinates that the rigs declare, their masses and the order of the moments decide the result. The path begins in `traceMotionDemand` in `src/internal/least-work`.

- `statementDemand` tells what a statement changes and reads, with `asksForForces`, `frameUnknowns`, `movingBodies`, `pushedBodies` and `wholeBody`.
- `restedCoordinates` names the joints whose turning cannot be told in the centre of a mass.
- `momentBounds` and `addMomentSpan` join times that surely overlap.
- `wayToLink` and `couplingCoordinates` find coordinates, and `numberRoots`, `unknownNumbers` and `listUnknowns` of the reading and the order write them as numbers and back.

Statements are told apart by their type in the declaration, never by a name. A link is only a place in a tree.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Everything counts as unread until a reader reaches it. This is the elimination of dead code of LLVM 18.1.8, `llvm/lib/Transforms/Scalar/ADCE.cpp`, `initialize` and `markLiveInstructions`, whose source was read. Two statements that read only each other fall together so.

Two moments are compared by the longest chain of least durations between them. Times of one unknown are joined only when that chain proves that they overlap, so no order is assumed that the author did not state.

A joint that turns by `a` moves the centre of the whole mass `M` by at most `(m / M) min(r a, 2 r)`, with the mass `m` behind it and its longest lever `r`. A slide moves it by `(m / M)` times its travel. This was derived by hand and holds in every pose of the other joints, so the sum bounds what several do together. The smallest are left out first.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 0.1, what joints at rest may take from the centre | chosen. It leaves nine tenths to the motion itself | share of the tolerance of distance of the staging | every size, because it is a share |

No joint is left out when a mass is unknown or when a part moves by its own mechanics. The function returns no refusal of its own. The walk ends because each statement is read once and each unknown has as many times as there are pairs of moments.

Missing: a bound of what a joint at rest changes in the acceleration of the centre. A fast swing of a light link is left out by its way alone.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMotionDemand.test.ts` uses a body with two legs, one with four and an excavator, alone without weight and in the stagings of a lift, a trot and a dig.

- Without an output everything is needed. With none, nothing is but what a condition judges.
- One link needs the joints on its way to the root, listed by hand for each rig, and no other.
- A wish for another link counts only when it can move a joint of that way.
- Two wishes that nobody else reads fall together, and both count when one has to be judged.
- A place that was kept from an earlier moment needs the joints of that moment.
- A held body needs its holder, and a balance needs every joint that can be told in the centre.
- Four small links are added to each rig. In 50 drawn poses for each of four bounds the centre never moves by more than the bound.

The compiler was not yet run with one link and with the whole to compare both answers. No test and no check of this service has run.

- satisfied: false
