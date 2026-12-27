# Keep the accuracy

## Check an interval

- Check limits at drawn frames. Check between frames only when the picture or interaction could show a miss or the caller requests it.
- Accept an interval only with a certified outward-rounded bound on both sides' motion. Samples can only expose violations. Compare the bound to the limit plus [tolerance](solving.md#tolerance).
- Split only where the bound leaves a span undecided or a value jumps. Report an open span as undecided when no finer split is allowed or no interior time is representable.
- Check after the last step that changes the motion, such as retiming or resampling.

## Approximate

- Fit a simpler function per curve or table piece. Split at each jump, event and contact change. Preserve values and rates on both sides.
- Preserve exact event times, order and ownership across cuts. Never interpolate discrete choices or restore events cancelled by shortening an action.
- Add a key inside a piece only where it misses the tolerance. Check the error, extrema and limits on the finished approximation.
