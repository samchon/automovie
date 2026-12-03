# src/sound/AutoMovieEngineSound.ts#AutoMovieEngineSound.masterProductionSound

## @evidence contracts/development/common.md#meaningful-documentation

The operation reads a rendered interleaved stereo mix and returns a newly
owned 48 kHz master with its PCM and analysis. It applies the mix's integrated
loudness target and limiter ceiling in LUFS and dBTP, and reports a missed target
beyond the mix's stated tolerance. Digital silence has no integrated loudness
or true peak reading.

## @evidence contracts/development/implementation.md#principled-implementation

Mastering compares the target to the same BS.1770-5 K-weighted loudness after
each gain and limiter attempt. The final limiter measures the sample values and
the three quarter-sample interpolants for each frame from 0 through the last PCM
frame. The streaming meter's 24-tap window ends at each real sample and then at
each of twelve padded samples. Its additional windows start at interpolation
centres −12 through −1. The final analysis measures those leading windows on
the accepted PCM and takes the larger peak. Both calculations use the same
coefficient order and zero padding.

## @evidence contracts/development/implementation.md#efficient-algorithms

The initial mix and each gain attempt compute only integrated loudness. The
final analysis consumes the accepted attempt's integrated result and the
limiter's measured peak, and interpolates just twelve more windows per channel.
The analysis still measures sample peaks, clipping, silence and event
alignment from the accepted PCM. The original mix is read without modification.
