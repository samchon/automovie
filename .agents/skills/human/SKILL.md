---
name: human
description: Builds and verifies parameterized human anatomy, the Human viewer and the polygon man.
---

# Human

This skill adds anatomical requirements to [3D modeling](../3d-modeling/SKILL.md) and [visual debugging](../visual-debugging/SKILL.md).

| Read | For |
| --- | --- |
| [Research](research.md) | Base every feature and correction on evidence |
| [Construction](construction.md) | Derive anatomical inputs; build body, joints or skin |
| [Verification](verification.md) | Check inputs, joins, generated skin or the viewer |
| [Supervision](supervision.md) | Start, resume or audit Human work |

- Finish the anatomical neutral and bind before evaluating dependent poses.
- Keep restricted exemplar data local.

## Polygon man

The polygon man is the rigid figure that motion verification and diffusion hints use. Correct its measured radii, lengths and frames, keeping its primitives, segment count and style. Refer any change to that representation to the user. Verify it apart from the continuous skin.
