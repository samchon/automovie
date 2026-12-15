# Production workflow

## Director

The [director](director.md) makes delegated creative decisions and judges each handoff. Set the [production checks](#production-checks) before starting the chosen route.

## Commissioned outputs

Record the output and limits in [project context](project-context.md#commissioned-scope). Follow its route through completion.

### Screenplay

[Choose a screenplay route](../story/workflow/SKILL.md). Complete its [required passes](../story/workflow/routes.md#completion) and [check the text](../review/delivery-review.md#narrative). Include source or media only when commissioned.

### Whole motion hint

Build the [programmed performance](#programmed-performance). [Assemble](assembly.md) the full hint and [review it](../review/delivery-review.md#video).

### Direct 3D film

Accept the [programmed performance](#programmed-performance). Follow [rendering](../video/rendering/SKILL.md), [assemble the film](assembly.md) and pass [video review](../review/delivery-review.md#video).

### Generated film

Follow [endpoint and input planning](../video/diffusion/workflow.md#model-and-inputs) before preparing model-dependent inputs. Build the [programmed performance](#programmed-performance) the [diffusion workflow](../video/diffusion/workflow.md) needs. Model-neutral appearance references may start in parallel.

[Assemble](assembly.md) the finished takes and pass [video review](../review/delivery-review.md#video).

### Standalone asset

Set the asset and its use at [intake](project-context.md#intake). For a motion case use [standalone performance](../motion/performance.md#standalone-case). For other assets use the applicable skill in `AGENTS.md`. Complete [asset review](../review/delivery-review.md#assets).

## Programmed performance

[Prepare or take in the screenplay](../story/workflow/SKILL.md). Complete the [text handoff](../review/delivery-review.md#narrative) under its chosen route.

Run the [pre-composition discovery checkpoint](../story/planning/discovery.md#checkpoints) first when the long route runs narrative passes.

Start with the director's [first programming assignment](director.md#first-programming-assignment). Resolve findings under [upstream repairs from production](director.md#upstream-repairs-from-production).

A motion hint or direct 3D film is silent by default. Follow the [soundtrack route](../audio/soundtrack.md) when the commission includes sound.

## Production checks

[Define production checks](checks.md) for commissioned source or media. Apply the adopted screenplay route's checks to a text-only commission.

## Completion

Finish [source checks](../development/testing.md#finishing-a-change) for commissioned code. On long work with narrative passes, run [post-review discovery](../story/planning/discovery.md#checkpoints) on the reviewed output and its records. Recheck affected acceptance after any repair.

The director records [acceptance or handoff](../review/delivery-review.md#acceptance-record) for each output. Close a film only after video review.
