---
name: construction
description: Parameterizes anatomical inputs and formulas, and builds body geometry, joints and skin.
---

# Construction

Apply [3D modeling](../../../../../.agents/skills/3d-modeling/SKILL.md), and split the figure into anatomical [parts](../../../../../.agents/skills/3d-modeling/crafting/lofting.md#parts) that are lofted, joined and cut into one closed skin.

| Read | To |
| --- | --- |
| [Measurements](measurements.md) | Define or resolve an observation, fit a section or check an edit |
| [Regions](regions.md) | Join or cut parts, or shape the eyes, nose, mouth, jaw, hands or feet |
| [Rig](rig.md) | Place joints, bind skin, correct deformation or check a fitted garment |
| [Appearance](appearance.md) | Apply pigmentation, marks or hair |
| [Preparation](preparation.md) | Share rig work, or round, store or restore skin |

## Parameterization and formulas

Resolve every body dimension from body parameters. A body parameter is a trait in which people differ, or a [measurement](measurements.md#define-the-observation). Every other dimension follows from the parameters by a relation whose coefficients are the same for every person and have a recorded [basis](../research/SKILL.md#basis).

A number that holds only for the body it was taken from is [hardcoded](../../../../../.agents/skills/development/implementation.md#design-and-implementation), such as the points of a section or an offset between two landmarks. Multiplying a stored section by a parameter only resizes that body. When other parameters break a form, refine the relation.

Keep the reference body's values in a preset, passed through the same parameters as any other person's. Points recovered from a mesh serve only for comparison.

Build both sides from one law with independent measurements.

Keep modelled skin free of genitals and nipples.
