# src/services/AutoMovieKinematicsWorkSharing.ts#AutoMovieKinematicsWorkSharing.share

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

What each span reads decides the result: the statements and their seconds, the curves, the links, joints, limits and couplings of the rigs, the surfaces, and the symmetries that the rigs declare. The path begins in `shareSpans` in `src/internal/least-work`.

- `findSpanProblem` lists what a span reads, with `asksForForces`, `couplingCoordinates`, `frameUnknowns`, `heldReads` and `statementInterval`.
- `chooseProblemFrame` finds the place from which it is written, and `imageProblem`, `imageBody`, `sideOf`, `linkFrame` and `mapDirection` show it through a symmetry.
- `writeProblemContent` writes it as numbers, with `createContent`, `writeRigContent`, `writeSurfaceContent`, `writeFrameContent`, `writeStatementContent`, `imageStatement`, `writeRootContent`, `writeMotionContent`, `mapRootCurve` and `numbersInOrder`.

It also calls `AutoMovieKinematicsTreeSweep.sweep` and the shared `listAtoms` of `src/internal/staging-reading`. A name is written as the number of its first use, so no name decides. A side is a declared symmetry of the rig and never guessed from its shape.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Two spans are one when everything that they read has the same numbers. This is the removal of common subexpressions of DuckDB 1.1.0, `src/optimizer/cse_optimizer.cpp`, `CountExpressions` and `PerformCSEReplacement`, whose source was read: count what is equal by its content first, then compute each once, and leave out what has an effect of its own.

Before they are compared, time counts from the begin of the span, places are seen from what the span holds onto, and the turn about the weight is taken out. Where nothing counts in seconds, time is a share of the span. These changes keep the equations, because the declaration has no other fixed place, direction or second.

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| `2^-24`, step of a ratio, a direction and a time | chosen: 0.6 µm at a lever of 10 m, far below a tolerance of 1 mm | 1, or share of the span | levers up to some hundred metres |
| `2^-18`, step of an angle | the same step in radians on a power of two | degree | the same |
| `2^-20`, step of a length | chosen: about a micrometre | share of the longest way through the links, or metres when that is below 1 m | every size above 1 m. A body of a centimetre is compared to a ten-thousandth of its size |
| `2^-20`, way by which a mirror may miss the origin of the root | the step of a length | m | the same |

Two numbers on both sides of a step count as different. That costs a solve and never gives a wrong answer. Two numbers on one step differ by less than it, so a copied answer misses its own by that part.

Everything else has to be solved by itself: a span that is asked for a balance or a clearance, that reads a force, a carried or a named state, or that reads what another span is about to change. So has every span whose content only looks different, such as the same solve in another order of its statements. What stands near a copy is not compared.

Missing: an image of a symmetry beside the origin of the root, of one with an offset, and of masses and shapes that lie elsewhere than their image. Those spans are solved. Whether the least of several equal answers is the same for both was not shown.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsWorkSharing.test.ts` uses a driven chain, an arm of a machine and a body with two legs.

- A span that comes again is a copy, and one with another solved second is not.
- Ten performers of one shape stand up to nine kilometres apart, turned about the weight, at other seconds, and are listed in two orders. One is solved.
- The two sides of a body are one. The same number on the other side without the mirror, and another number, are not.
- A pass that takes twice the time is one where nothing counts in seconds, and none where a joint has a greatest speed.
- A link that is longer by a millimetre is another problem, and a longer one that is not read is none.
- A balance, a distance to what is near, and a span that reads what another one changes stand alone.

The expectation is the known number of different problems. None of these cases has run.

- satisfied: false

# src/services/AutoMovieKinematicsWorkSharing.ts#AutoMovieKinematicsWorkSharing.carry

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The copy that `share` found decides the result, with the correction of the solved span and the symmetry of the rig that the copy names. The path runs through `carrySolution`, `imageBody`, `sideOf`, `mapRootCurve`, `carryingFrame` and `refuseLeastWork` in `src/internal/least-work`.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

A correction is a difference of the numbers that `share` compared, so it goes the same way: its times by the delay and the pace, a coordinate by its factor of +1 or -1, and a root by the turns of space and of the symmetry. A turn of space changes the axes of a rotation vector and nothing else, and a mirror also changes its sign. These are identities. There is no constant and no tolerance.

A correction of a body that the copy does not name is refused, because there is nobody who could take it.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

The cases of `share` make up a correction of the solved span and carry it over: to a performer that is turned about the weight, to the other side of a body, and to a pass of twice the time. The links there have to stand where the copy's own motion of space takes those of the solved span, within 1e-8 m at three seconds. That expectation is geometry and does not use the function. One case expects the refusal. None of them has run. No case solves a copy by itself and compares both answers. That needs the whole engine.

- satisfied: false
