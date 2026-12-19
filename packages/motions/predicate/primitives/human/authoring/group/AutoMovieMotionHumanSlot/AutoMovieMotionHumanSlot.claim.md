# src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.ts#AutoMovieMotionHumanSlot.claim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a reserved site on an entity for one performer over a window; the Motion compiler checks role admission, site capacity and the claim interval.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `claim` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanSlot.claim keeps a site for a performer over a window, and the compiler refuses a claim on a site that is full or does not admit the role. The public SDK test "claim keeps a one-place seat for one performer over its window, admits the next once it closes, and refuses an overlapping claim, a claim kept past the action, or a role the seat does not admit, for any body", in `packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.test.ts`, plays two performers of one body, `m-average` or `f-small`. A fixed `AutoMovieArchetypeSeat` dining chair stands beside them. Each performer's composition holds a `claim` of the chair's `seat` among its parts: `a` from 0.2 s to its end at 1.2 s, `b` for one second after a wait.

The test requires:

- a `b` claim opening at 1.2 s plays, `a`'s opening first;
- a `b` claim opening at 0.6 s is refused;
- an `a` claim kept `after` its action, with `b` from 1.5 s, is refused;
- a `b` claim in the `grip` role is refused;
- the bounds every motion keeps, and the same poses from two plays.

At HEAD the admitted case plays for both bodies. The three refusals fail: each film plays, because no claim of one action is admitted against another's or against the seat's slot. This is the open #5423. The test states the refusals on the axis `claim`, which the service has yet to name.

The test does not measure a hand's claim, a slot's load, a capacity above one, or two claims inside one action.
