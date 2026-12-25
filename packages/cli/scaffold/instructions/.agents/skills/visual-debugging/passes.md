# Passes and pairs

Inspect each entity in commissioned use. `pnpm run dev`'s inspector and `pnpm run capture` share one request format, keyed by `AutoMovieRenderInspectionKeys` in `@automovie/render`.

## Choosing a pass

| Pass | Answers |
| --- | --- |
| Delivery beauty pass | Audience view |
| Generating construction | Why the surface has its shape |
| Structural pass (depth, normals, mask) | One quantity across the frame |
| Overlay on picture | Joint, contact, target and path locations |
| Control channel read through receiver | Input the receiver sees |

Verify each structural quantity's range and convention. Label marks drawn through surfaces and hide labels that obscure what is judged.

## Choosing a pair

Compare pairs under [comparison](comparison.md), running configured `pnpm run check` targets before and after over the same bounds. Test package-owned factors only through the package's declared inputs.

| Pair | Separates |
| --- | --- |
| Before vs after correction, or two deliveries at matched times | Effects and regressions beyond the change |
| Fixed source or reference vs result | Source deviations |
| Computed result vs picture | Calculation fault from display fault |
| Source picture vs encoded file | Encoding, color or assembly changes |
| Conditioning input vs generated result | What stayed, moved or appeared |
| Coarse form vs detail option | Added detail at intended size |
| Sequence vs seek or restart | History-dependent state |

## Drawing cost

Measure startup, motion evaluation, transform updates, drawing, capture and encoding separately at target resolution, asset count and motion load, splitting deforming from rigid geometry. Compare on identical inputs and hardware, claiming a gain only above run-to-run variance, and report failures and timeouts separately from successes.

Test the lowest-spec supported host (or report it untested) and record accepted compromises in `PROJECT.md`. Run `pnpm exec automovie doctor --subject <name>` for per-action preparation times, and [prepare slow stagings](../motion/playback.md#before-capture).
