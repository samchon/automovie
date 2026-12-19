# src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.ts#AutoMovieMotionHumanWeapon.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns only the strike part declaration carrying the authored props; the compiler plans the blow and its contact.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs the literal strike object from its props with no helper call, pose read, loop or derived value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanWeapon.strike delivers a blow with a limb's striking point on a target at its contact instant. The public SDK test "strike lands the fist on the partner's sternum at its contact, or passes it by the stated clearance on a miss, for any body", in `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.test.ts`, plays `m-average` and `f-small` pairs. Performer `b` stands 0.6 m ahead of `a`, facing it. On phases `guard` 0.4 s, `launch` 0.35 s and `impact` 0.5 s, `a` throws a right straight with the fist at `b`'s sternum, at 6 m/s, from `launch` with contact at `impact`.

The test requires:

- `launch` comes before `impact`;
- with a `land` outcome, the right fist socket meets `b`'s sternum at `impact`;
- with a `miss` outcome of clearance 0.1 m or 0.2 m, the fist stays apart from the sternum at `impact` by that clearance, within `AutoMovieCoreFilmTolerance.SITE`.

At HEAD every case is refused at its operand, because the compiler has no service for `"strike"` (#5396, #5448).

The test does not measure the fist's speed at contact, a `stop` or `through` outcome, other limbs or striking points, or the bounds of the played blow.
