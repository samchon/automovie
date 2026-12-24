---
name: construction
description: Parameterizes anatomical inputs and formulas, and builds body geometry, joints and skin.
---

# Construction

Apply [3D modeling](../../../../../.agents/skills/3d-modeling/SKILL.md) to the resolved person inside the compiler's Human services. Keep anatomical inference, fitting, contact checks and reuse out of presets, declarations and consumers.

| Read | To |
| --- | --- |
| [Measurements](measurements.md) | Resolve observations or check an edit |
| [Body sections](sections.md) | Fit tapes, calipers and tissue contours |
| [Head](head.md) | Construct facial openings or check expressions |
| [Hands and feet](extremities.md) | Fit digits, grips and support surfaces |
| [Connections](connections.md) | Join or cut parts, or change a connection |
| [Rig](rig.md) | Place joints, bind skin, correct deformation or check a fitted garment |
| [Appearance](appearance.md) | Apply pigmentation, marks or hair |

| [Preparation](preparation.md) | Select outputs, share rig work, or round, store or restore skin |

## Parameterization and formulas

Resolve every body dimension from body parameters. A body parameter is a trait in which people differ, or a measurement [defined](measurements.md#define-the-observation) by its protocol. Infer a parameter the author omits under [missing observations](../research/SKILL.md#missing-observations). Every other dimension follows from the parameters by a relation whose coefficients are the same for every person.

Trace each number that shapes the body to one of these. A number that holds only for the body it was taken from is [hardcoded](../../../../../.agents/skills/development/implementation.md#design-and-implementation), such as the points of a section or an offset between two landmarks. Multiplying a stored section by a parameter only resizes that body.

Ground each equation and coefficient in the relation it models. Record its basis and derivation under [provenance](../research/SKILL.md#principled-formulas-and-provenance).

Keep the reference body's values in a preset, and pass them to the builders through the same parameter structures as any other person's. Agreement with the reference body establishes only that case. When other parameters break the form, refine the relation.

## Anatomical inputs

Transfer a published relation under [basis and sources](../research/SKILL.md#basis-and-sources).

Lay each loft path along the lines that join the rigging points of its part. Derive section scaling centres separately where their definition differs from the path.

## Body and surface architecture

Build both sides from one law with independent measurements. Preserve frame orientation under reflection. Share loft and solid operations while keeping regional profiles with their anatomical owner.

Split the figure into anatomical [parts](../../../../../.agents/skills/3d-modeling/crafting/lofting.md#parts), loft each through its own [sketch profiles](../../../../../.agents/skills/3d-modeling/crafting/lofting.md#sketch-profiles), then join and cut them into one closed skin.

Share one realized atlas across binding, appearance and export. Keep modelled skin free of genitals and nipples.

A resolved value keeps the distinction between an observation, a prediction from an admitted population and an artistic choice, even when the numbers coincide.

A coarse figure and a detailed surface can have different outlines. Judge their agreement at the shared joints and contact sites. If a representation lacks the material region a contact needs, name that limitation before claiming contact.

## Reconstruct an individual

1. Read existing sketch profiles directly. Where a mesh is the source, recover the [sketch profiles](../../../../../.agents/skills/3d-modeling/crafting/recovery.md#sketch-profiles) from it and reserve intermediate sections for verification.
2. Join a protrusion as its own part. Cut an opening with its own cutter and continue the cut into the lining.
3. Express each profile through the individual's body parameters and the anatomical relations they enter. Keep the recovered points only for comparison. A residual copied from another person cannot supply missing measurements.
4. Regenerate from the parameters alone. Compare signed section errors, landmark positions and fold depths at the measured and reserved stations to find gross misses. Judge the surface by its flow in the captures. [Verify the edit](measurements.md#verify-an-edit).
