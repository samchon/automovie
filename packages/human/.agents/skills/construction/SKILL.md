---
name: construction
description: Parameterizes anatomical inputs and formulas, and builds body geometry, joints and skin.
---

# Construction

Apply [3D modeling](../../../../../.agents/skills/3d-modeling/SKILL.md) to the resolved person inside the compiler's Human services. Expose the requested products through the SDK. Keep anatomical inference, fitting, contact checks and reuse out of presets, declarations and consumers.

| Read | To |
| --- | --- |
| [Measurements](measurements.md) | Resolve observations or check an edit |
| [Body sections](sections.md) | Fit tapes, calipers and tissue contours |
| [Head](head.md) | Construct facial openings or check expressions |
| [Hands and feet](extremities.md) | Fit digits, grips and support surfaces |
| [Rig](rig.md) | Place joints, bind skin or correct deformation |
| [Appearance](appearance.md) | Apply pigmentation, marks or hair |
| [Construction and rigging](../../../../compiler/.agents/skills/optimization/construction.md) | Separate the cost of surface construction, binding and pose changes |
| [Preparation](preparation.md) | Select outputs, share rig work, or round, store or restore skin |

## Parameterization and formulas

Inject measurements through parameter structures. Restrict F1 and other specimen values to pure numeric presets and provenance comments. Keep specimen names and assumptions out of general builders, branches, fallback values and public helpers.

Ground each equation and coefficient in the relation it models. Cite the implementation and checks under [formula maturity](../research/SKILL.md#formula-maturity). Keep provisional terms out of executable laws.

A first trial on one specimen establishes only that case. Generalize by replacing presets or refining the relation.

## Anatomical inputs

Measure each input at its published site and posture. Use millimetres for body and head measures. Match body protocols to ISO 8559-1 or ANSUR II and head protocols to Farkas.

Check the covariates and population bounds of each [published relation](../../../docs/testing/consistency.md).

Place joints in the parent's anatomical frame. Derive the loft path and section scaling centres independently where their definitions differ. [Centres and paths](../../../docs/techniques/centres-and-paths.md)

Resolve each girth at its own site on the original surface. Finish the anatomical neutral and bind before posing.

## Body and surface architecture

Build both sides from one law with independent measurements. Preserve frame orientation under reflection. Share loft operations while keeping regional curves with their anatomical owner.

Use conic sections where each ray from the path meets the outline once. Split the construction at folds, branches and openings that violate this condition. Follow [composition before lofting](../../../../../.agents/skills/3d-modeling/crafting/lofting.md#composition-before-lofting).

Share one realized atlas across binding, appearance and export. Keep modelled skin free of genitals and nipples.

## Reconstruct an individual

1. Read existing section curves at their original knots. Apply [mesh recovery](../../../../../.agents/skills/3d-modeling/crafting/recovery.md) only where a mesh is the sole source. Fit editable arcs to those cuts and reserve intermediate sections for verification.
2. Absorb relief into the main loft where each ray still meets one boundary. Join an independent protrusion by union. Carve or trim an opening and continue its shared boundary into the lining.
3. Derive each coefficient from the individual's measurements and the anatomical relation it controls. Keep private origins and readings local. A residual copied from another person cannot supply missing measurements.
4. Regenerate from the parameters alone. Compare signed section errors, landmark positions and relief depths at the measured and reserved stations. Edit one measurement and check the dependent features and their unaffected neighbours.

## Connections

Choose the [connection and its boundary checks](connections.md) from the anatomical relationship and topology.

### Changing a connection

Verify any required regional parameter before changing the connection. Isolate the change to the source curves it needs. Hold unrelated neighbouring surfaces fixed and verify them in matched views.
