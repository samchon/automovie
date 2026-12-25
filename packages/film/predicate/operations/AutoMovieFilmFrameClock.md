# src/operations/AutoMovieFilmFrameClock.ts#AutoMovieFilmFrameClock.prototype.rate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result comes only from the declared frame rate (a number or a numerator/denominator pair), all given by the caller. The call path is exact integer and BigInt clock arithmetic and names no action, body or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A positive numeric rate is scaled by IEEE 754-2019 binary64 decomposition (`BINARY64_SIGNIFICAND_BITS = 53`, `FIXED_POINT_SCALE_BITS = 61`, guard `MAXIMUM_NUMERIC_RATE_FPS = 2^31 + 2`) and reduced by continued-fraction convergents and semiconvergents (Khinchin, "Continued Fractions") under `MAXIMUM_VIDEO_RATE_TERM` (`1000 * 1001`) then `MAXIMUM_AVRATIONAL_TERM` (`2^31 - 1`), all cited and documented at `src/internal/production-clock/{numericRate,boundedRate,MAXIMUM_VIDEO_RATE_TERM}.ts`; rates outside the range or reducing to zero return a clock refusal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/operations/AutoMovieFilmFrameClock.test.ts` calls the public class with 30000/1001, 24000/1001, a timestamp pair, the decimal 29.97 and the refused rate 0, which has no rate to give.

- satisfied: true

# src/operations/AutoMovieFilmFrameClock.ts#AutoMovieFilmFrameClock.prototype.boundary

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result comes only from the frame index and the ticks per frame, all given by the caller. The call path is exact integer and BigInt clock arithmetic and names no action, body or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Checked integer multiplication; no outside method and no chosen constant. An unsafe product is refused.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/operations/AutoMovieFilmFrameClock.test.ts` calls the public class with frame 30000 at 3003 ticks, and with an overflowing product whose refusal is asserted because no exact integer exists.

- satisfied: true

# src/operations/AutoMovieFilmFrameClock.ts#AutoMovieFilmFrameClock.prototype.frame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result comes only from the tick and the ticks per frame, all given by the caller. The call path is exact integer and BigInt clock arithmetic and names no action, body or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Exact integer division; no outside method and no chosen constant. A tick between frames and a zero step are refused.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/operations/AutoMovieFilmFrameClock.test.ts` calls the public class with an exact tick, the tick one below it and a zero step; the last two are asserted to refuse because no whole frame exists.

- satisfied: true

# src/operations/AutoMovieFilmFrameClock.ts#AutoMovieFilmFrameClock.prototype.seconds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result comes only from the frame, the frame rate, the origin frame and the origin's opening second, all given by the caller. The call path is exact integer and BigInt clock arithmetic and names no action, body or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Exact rational arithmetic rounded once to binary64 (the OpenTimelineIO rational-time convention it references); no chosen constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/operations/AutoMovieFilmFrameClock.test.ts` calls the public class with NTSC film, an integral rate of MAX_SAFE_INTEGER terms, several origins and openings, and eleven refused openings that do not belong to their origin frame.

- satisfied: true

# src/operations/AutoMovieFilmFrameClock.ts#AutoMovieFilmFrameClock.prototype.ticksPerFrame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result comes only from the stream time base and the frame rate, all given by the caller. The call path is exact integer and BigInt clock arithmetic and names no action, body or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Exact rational division of the time base by the rate; no chosen constant. An inexact step is refused.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/operations/AutoMovieFilmFrameClock.test.ts` calls the public class with the bases 1/90000 and 1/48000 at 30000/1001; the second is asserted to refuse because a frame is not a whole number of its ticks.

- satisfied: true

# src/operations/AutoMovieFilmFrameClock.ts#AutoMovieFilmFrameClock.prototype.gridTick

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result comes only from the frame, the frame rate, the ticks per second and the rounding mode, all given by the caller. The call path is exact integer and BigInt clock arithmetic and names no action, body or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Exact rational arithmetic with the caller's rounding mode; no chosen constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/operations/AutoMovieFilmFrameClock.test.ts` asserts floor, ceiling and nearest `gridTick` outputs across `30000/1001` on 48 kHz, `24000/1001` on 44.1 kHz, `25/1` on 90 kHz and exact half-tick ties, plus the four refused invalid fields.

- satisfied: true

# src/operations/AutoMovieFilmFrameClock.ts#AutoMovieFilmFrameClock.prototype.frameCount

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result comes only from the duration in seconds, the frame rate and the rounding mode, all given by the caller. The call path is exact integer and BigInt clock arithmetic and names no action, body or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Exact comparison of the binary duration against the rational rate (OpenTimelineIO rational time); no tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/operations/AutoMovieFilmFrameClock.test.ts` calls the public class in exact, floor and ceiling modes with 24000/1001, 3/1, 30000/1001 and MAX_SAFE_INTEGER rates; refusals are asserted for off-grid, unsafe and empty durations.

- satisfied: true
