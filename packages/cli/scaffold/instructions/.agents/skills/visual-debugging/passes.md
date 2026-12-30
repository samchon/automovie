# Passes and pairs

Inspect each entity in commissioned use. For the `pnpm run dev` inspector and `pnpm run capture`, use `AutoMovieRenderCapturePlanKeys` and `AutoMovieRenderCapture.parsePlanRequest` from `@automovie/render` for the plan, including times, views and passes. Use `AutoMovieRenderInspectionKeys` only for inspection options.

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

During authorized [verification](../development/workflow.md#rounds), follow [comparison](comparison.md). Run configured `pnpm run check` targets against the original and revised implementations over identical bounds. Test package-owned factors only through the package's declared inputs.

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

In the verification round, measure startup, motion evaluation, transform updates, drawing, capture and encoding separately at target resolution, asset count and motion load. Separate deforming and rigid geometry.

Compare on identical inputs and hardware. Claim gains only above run-to-run variance. Report failures and timeouts separately from successes.

Test the lowest-spec supported host or report it untested. Record accepted compromises in `PROJECT.md`.

Use [motion preflight](../motion/playback.md#before-capture) in that round for per-action preparation times and slow stagings.
