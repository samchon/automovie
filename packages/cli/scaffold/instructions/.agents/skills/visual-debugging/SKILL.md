---
name: visual-debugging
description: Captures, compares and corrects a production's pictures and measures what drawing costs.
---

# Visual debugging

Inspect each entity in its commissioned use. The inspector and capture share one request, whose keys `AutoMovieRenderInspectionKeys` in `@automovie/render` lists.

Where `pnpm run check` is configured, run it on the affected target before and after a change over the same bounds.

| Read | To |
| --- | --- |
| [Capture](capture.md) | Restore it, plan subjects, views, times, passes and stills, or mark measured findings |
| [Passes and pairs](passes.md) | Choose what a still draws or which two captures separate a cause |
| [Comparison](comparison.md) | Set two captures against each other |
| [Correction rounds](correction-rounds.md) | Correct what a capture shows |

## Rendering cost

Measure startup, motion evaluation, transform updates, drawing, capture and encoding separately, at the intended resolution, asset count and motion load, with deforming and rigidly moving geometry apart. Compare a change on the same inputs and machine, and claim a gain only when it exceeds the variation between repeated runs.

Test the lowest-spec host the delivery must support, or report it as untested. Record accepted compromises in the project's decisions.
