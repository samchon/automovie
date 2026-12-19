# src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.ts#AutoMovieMotionHumanWeapon.defend

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the waits, read, set, contact and release phase sequence for a defence against a placed strike; the compiler times and solves the response.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Assembles fixed phase lengths from the input movement, recovery, outcome and the static DEFENCE_READING citation, without evaluating reaction time.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanWeapon.defend times a defence against a partner's placed blow: it reads the blow, is set before the contact, and holds from the contact until it releases. The public SDK test "defend reads the partner's placed blow, is set before its contact and holds from that contact until it releases, for any body and movement", in `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.test.ts`, plays `m-average` and `f-small` pairs. Performer `b` stands 0.6 m ahead of `a`, facing it. `b` places a `blow` action, a right straight that stops on `a`'s sternum at its `impact`. `a` plays `defend({ against: "blow", movement, recovery: 0.4 })` at movements 0.15 s and 0.25 s, offering the left arm from `set` to `release`.

The test requires:

- `a`'s `read`, `set`, `b`'s `impact`, `a`'s `contact` and `release` come in that order;
- `a`'s `contact` comes no later than `b`'s `impact`;
- `b`'s right fist meets `a`'s left forearm from `b`'s `impact` until `a`'s `release`.

At HEAD every case is refused, because the compiler has no service for `b`'s `"strike"` (#5396, #5448). The defence is then refused as a consequence: its anchor was not placed earlier.

The test does not measure other `outcome` values, a defence with a parry or evasion instead of an offered limb, or the bounds of the played motion.
