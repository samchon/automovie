---
name: human
description: Builds and verifies parameterized human anatomy, realistic skin generation and the polygon man inside packages/human.
---

# Human

This package-scoped skill adds anatomical, parameterization and verification rules to [3D modeling](../../../../../.agents/skills/3d-modeling/SKILL.md) and [visual debugging](../../../../../.agents/skills/visual-debugging/SKILL.md).

| Read | For |
| --- | --- |
| [Research](research.md) | Ground formulas in evidence, classify basis and track maturity |
| [Construction](construction.md) | Parameterize inputs and formulas; build body, joints or skin |
| [Verification](verification.md) | Write universal unit tests and verify realistic skin visually |
| [Supervision](supervision.md) | Audit and supervise Human changes |

- Keep F1 and other experimental specimens out of generation logic and automated tests; supply specimen numbers only through injectable parameter presets and provenance comments. [Parameterization and formulas](construction.md#parameterization-and-formulas)
- Treat current parameter-based formulas and single-specimen priors as immature, provisional starting points rather than ground truth, and document their basis and limits in code comments. [Formula maturity](research.md#formula-maturity)
- Finish the anatomical neutral and bind before evaluating dependent poses.
- Keep restricted exemplar data local and out of commits.

## Polygon man

The polygon man is the rigid figure that motion verification and diffusion hints use. Correct its measured radii, lengths and frames, keeping its primitives, segment count and style. Refer any change to that representation to the user. Verify it apart from the continuous skin.
