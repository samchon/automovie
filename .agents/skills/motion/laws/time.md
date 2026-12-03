# Time

Every time in a motion takes one form and one name.

## Forms

| Thing | Form |
| --- | --- |
| Time read | `t`, real seconds from the start of what is read |
| Instant, key or event | `time`, in seconds |
| Interval, such as a window or a phase of an act | `{ start, end }` |
| Curve | `{ times, values, interpolation }` |
| Placement on another clock | `{ offset, scale }` |
| Loop | `loop: "none" \| "repeat" \| "mirror"` |
| An author's share of an interval | `ratio`, 0 to 1 |
| An author's length for an interval | `duration`, in seconds |
| Rate | Per second |
| Delay | `delay`, in seconds |
| Blend | `weight`, never a time |
| Frame | An integer index with a rational rate |

Seconds count from the start of what is read, as in glTF and Godot. An interval stores no duration.

A curve's `times` strictly increase. A key's tangents are per second, one in and one out, as in glTF's `CUBICSPLINE`.

A `ratio` is a share of an interval, as in ozz's `SamplingJob`. Preparation turns it into a time, and a `duration` into an `end`. Inside a segment the share is `u`, which no function returns.

Use frames only where a film is shown, rendered or imported. Compute a frame's second from its index and rate, as OpenTimelineIO's `RationalTime` does.

## Clocks

A placement gives `t = offset + scale * local`, as OpenUSD's `SdfLayerOffset` and OpenTimelineIO's `TimeTransform` do. Nested placements compose into one. Apply the loop, whose modes are Godot's, together with the placement.

In a function that holds two clocks, name each time by its clock. Convert it once, by the placement.

## Reading a curve

Before its first key a curve has the first key's value, and after its last key the last key's, as in glTF. At a key it has that key's value exactly.

Find the segment with `AutoMovieEngineKeyframeSearch`. At a key two segments share, the later one holds.

With `u = (t - times[k]) / (times[k + 1] - times[k])`, evaluate the closed form the curve's `interpolation` declares, from its prepared coefficients.

## Membership

An interval holds `t` when `start <= t && t < end`, as OpenTimelineIO's `TimeRange.contains` decides. Ask the one shared operation that decides it, without a tolerance. Of two intervals that meet, exactly one then holds the second between them.

Read a whole's last instant by clamping `t`. Pass a time on as the same number.
