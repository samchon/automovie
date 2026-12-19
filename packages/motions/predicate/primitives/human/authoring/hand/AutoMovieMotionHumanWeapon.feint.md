# src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.ts#AutoMovieMotionHumanWeapon.feint

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the delivery and shown phase sequence declaring a range length from the delivery and share; the compiler evaluates the clock.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes two fixed phases sharing a literal range constructed from props.delivery and props.share, without timing or pose computation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanWeapon.feint times a blow shown for a share of a full delivery and then withdrawn. The public SDK test "feint shows the blow for its share of a full delivery's time, short of the partner, and withdraws it to where it started, for any body and share", in `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.test.ts`, plays `m-average` and `f-small` pairs. Performer `b` stands 0.6 m ahead of `a`, facing it. `a` plays the feint's phases for a staged full delivery of 0.3 s (elite) to 0.5 s (novice) at shares 0.3 and 0.6, with a right straight at `b`'s sternum from `delivery` to `shown`.

The test requires:

- `delivery` comes before `shown`;
- `delivery` to `shown` lasts between the share of the elite delivery and the share of the novice delivery;
- the fist travels at least `AutoMovieCoreFilmTolerance.SITE` over that part;
- the fist stays apart from `b`'s sternum at `shown`;
- the fist is back within `SITE` of where it was at `delivery` by the end of the film.

At HEAD every case is refused at its operand, because the compiler has no service for the `"strike"` that shows the blow (#5396, #5448).

The test does not measure a feint shown with other limbs, the partner's reading of it, or the bounds of the played motion.
