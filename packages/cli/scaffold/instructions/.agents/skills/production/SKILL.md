---
name: production
description: Plans commissioned work, checks its outputs and assembles films.
---

# Production

| Read | To |
| --- | --- |
| [Project context](project-context.md) | Take in a commission and record scope, decisions and the delivery profile |
| [Director](director.md) | Assign work, trace failures, run sustained work and decide acceptance |
| [Generation model choice](model-choice.md) | Choose an image, video, sound or 3D generation model |
| [Production checks](checks.md) | Register and run required checks |
| [Citations](citations.md) | Declare which files cite which, and check it |
| [Media records](media-records.md) | Save media and generation requests with their records |
| [Assembly and handoff](assembly.md) | Assemble, render, caption and hand off a film |
| [Reorganization](reorganization.md) | Update AutoMovie or reorganize a production |

## Commissioned outputs

Record the output and its limits in [project context](project-context.md#commissioned-scope), define the [checks](checks.md) commissioned source or media must pass before work on it starts, and carry the output through its route.

| Output | Route |
| --- | --- |
| Screenplay | Follow its [story route](../story/routes.md) to completion and [hand off the text](../review/delivery-review.md#narrative). |
| Whole motion hint | Build the [programmed performance](#programmed-performance), [assemble](assembly.md) the full hint and pass [video review](../review/delivery-review.md#video). |
| Direct 3D film | Build the programmed performance, follow [rendering](../video/rendering/SKILL.md), assemble the film and pass video review. |
| Generated film | [Choose the model and its inputs](../video/diffusion/SKILL.md) before preparing anything that depends on them. Build the programmed performance the inputs need, generate, assemble the finished takes and pass video review. |
| Standalone asset | Make the asset, for a motion as a [separate case](../motion/playback.md#separate-cases), and pass [asset review](../review/delivery-review.md#assets). |

On long work with narrative passes, run [discovery](../story/planning.md#discovery) before composition and again after output review.

The director records [acceptance or handoff](../review/delivery-review.md#acceptance-record) for each output and closes a film only after video review.

### Programmed performance

Accept the screenplay first. Start with the director's [first programming assignment](director.md#first-programming-assignment) and return findings to [their owners](director.md#repair-owners).

A motion hint or direct 3D film is silent by default. Follow the [soundtrack](../audio/soundtrack.md) when the commission includes sound.
