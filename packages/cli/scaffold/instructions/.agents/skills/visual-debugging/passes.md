# Requests and cost

The inspector page of `pnpm run dev` and the stills of `pnpm run capture` share one request, whose keys `AutoMovieRenderInspectionKeys` in `@automovie/render` lists. Look at a control channel as its receiver reads it.

To test a factor that lies in an installed package, change it through the inputs the package declares.

Where `pnpm run check` is configured, run it on the affected target before and after a change over the same bounds.

## Drawing cost

First find out whether computing or drawing is slow. `pnpm exec automovie doctor --subject <name>` prints the time of each action it prepares. When those are slow, [prepare the performance](../motion/playback.md#before-capture).

When drawing is slow, measure it at the intended resolution, asset count and motion load. Compare runs on the same inputs and machine, and claim a gain only when it exceeds the variation between them. Then reduce triangles, joints or materials where the measurement points.

Test the lowest-spec host the delivery must support, or report it as untested. Report failures and timeouts apart from successes, and record accepted compromises in the project's decisions.
