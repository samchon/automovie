# src/motion/AutoMovieEngineMotionOscillator.ts#AutoMovieEngineMotionOscillator.advance

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the equation, the frequency's unit, that the read is a pure function of the elapsed seconds, and both refusals: a frequency that is not positive and a negative damping ratio.

## @evidence contracts/development/implementation.md#principled-implementation

It delegates to the engine's one damped-oscillator kernel, which `AutoMovieEngineMotionSecondary` and `AutoMovieEngineMotionSuspension` already read: the exact free response under, at and over critical damping (Franklin, Powell and Workman 1998, ch. 6), with the overdamped exponents kept apart. The forcing terms are zero, so the result is the homogeneous solution. The frequency and damping checks are the only domain conditions the types cannot express.

## @evidence contracts/development/implementation.md#efficient-algorithms

One read costs two exponentials or an exponential and a sine and cosine, per call, for all three axes; nothing is retained.

# src/motion/AutoMovieEngineMotionOscillator.ts#AutoMovieEngineMotionOscillator.settling

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc defines the settling time, its exponential in each damping regime, the usual 2 % approximation `4 / ζω`, the source, the undamped case and the refusals.

## @evidence contracts/development/implementation.md#principled-implementation

The free response decays no slower than its slowest exponential: `e^(-ζωt)` up to critical damping and the slow real pole `ω(ζ - sqrt(ζ² - 1))` above it, so `ln(1 / share)` over that rate is the settling time (Ogata 2010, §5-3). Zero damping has no decay and returns `Infinity`, which IEEE 754 gives a limit meaning.

## @evidence contracts/development/implementation.md#efficient-algorithms

A square root and a logarithm; no search.

# src/motion/AutoMovieEngineMotionOscillator.ts#AutoMovieEngineMotionOscillator.peak

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc gives the turning point in each damping regime, that the excursion scales linearly with the initial rate while its time does not, how a caller keeps within a depth, and the refusals.

## @evidence contracts/development/implementation.md#principled-implementation

The turning point is where the rate of a unit release first vanishes: `atan2(ω_d, ζω) / ω_d` under damping (with `atan2` covering the undamped quarter period), `1 / ω` at critical damping and `ln(s₂ / s₁) / (s₁ - s₂)` above it. The displacement there is read from the same kernel, so the peak and `advance` agree to the bit.

## @evidence contracts/development/implementation.md#efficient-algorithms

A constant number of elementary functions and one kernel read; no search.
