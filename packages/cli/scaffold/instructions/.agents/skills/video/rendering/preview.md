# Direct film render review

## Preview the cut

Judge pace, action and framing in a fast preview with normal playback timing. Export if playback drops frames.

Preview intervals with `pnpm run render --draft --subject <name> --from <s> --to <s>`. Give each kept variant its own `--out`.

To shorten render time, lower `--size` proportionally or reduce `--fps`. Keep normal-speed review open after slow-motion drafts.

Expose hidden geometry with `--grid`, `--trail` or `--overlay`. Locate spatial defects on [frames](../../visual-debugging/capture.md#times) around decisive actions and joins.

Before a full render, inspect a short delivery-size beauty passage covering the intended effects and a representative cut, support change or focus move.

## Beauty checks

Correct each delivery view in [rounds](../../visual-debugging/correction-rounds.md) before assembly. Judge shutter and lens sampling only in delivery renders or plain beauty captures. Use guides and the interactive viewer only for diagnosis.

Check time-dependent effects in consecutive frames and continuous playback.

- finished silhouette serves the adopted look
- contacts and moving edges show no intersection, hidden cue or flicker
- focus, shadows and exposure stay consistent across cuts
- actor and prop state hold across transitions and sampled tails

Confirm exact camera occlusion coverage for transmissive glass, cutout foliage and two-sided cloth.

Keep numeric limits open until a supported check measures them.

## Decoded picture

Compare drawn and decoded frames at matched times and delivery size on the same display path. Account for color encoding.

Check thin saturated edges, darks and small lettering.

Repair the export for decoding-only defects. Use external renderers only via verified exports preserving shots, controls and effects.
