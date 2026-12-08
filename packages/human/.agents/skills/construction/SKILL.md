---
name: construction
description: Parameterizes anatomical inputs and formulas, and builds body geometry, joints and skin.
---

# Construction

This skill adds anatomical and parameterization rules for `packages/human` to [3D modeling](../../../../../.agents/skills/3d-modeling/SKILL.md).

## Parameterization and formulas

Keep realistic human generation logic free of F1-specific or other single-specimen constants. F1 is an experimental evaluation specimen only and must not appear in general builders, control flow, fallback constants or public helper names.

Write every parameterized construction rule against injectable parameter structures (`params` interfaces and pure specimen preset records). F1 constants are permitted only as pure numeric values inside dedicated specimen presets and in provenance comments explaining how a preset value was measured or estimated.

Formulate every equation in generation logic on a coherent scientific, mathematical, anatomical or algorithmic basis (such as landmark frames, conic laws, differential-geometric offsets, curve fairing, biometric profiles or anatomical ratios) so successor agents can correct and generalize it across people. Do not replace a principled geometric or anatomical relation with arbitrary per-specimen offsets or magic numbers.

Validating a new general builder on one experimental specimen first is an acceptable interim milestone only while the builder remains fully parameterized, specimen-agnostic and free of embedded specimen constants. Future multi-subject generalization should replace presets or refine principled formulas rather than unwind specimen-specific logic.

Record in code comments beside each formula and parameter structure which terms derive from geometry or published anatomy and which terms remain immature single-specimen approximations (`Own` or `ESTIMATE`), under [formula maturity](../research/SKILL.md#formula-maturity).

## Anatomical inputs

Construct and measure each public input (`IAutoMovieHumanParameters`) at its published landmark, site and posture: ISO 8559-1 and ANSUR II for body dimensions and Farkas for head dimensions, in millimetres. Apply published relations in their own covariates and check population bounds. [Anatomical consistency](../../../docs/testing/consistency.md).

Place joint centres from the person's inputs in the parent's anatomical frame. Derive the loft path and section scaling centres independently when their definitions differ. Read each girth on the original surface at its own site and solve only the controls that own it. Finish the anatomical neutral and bind before evaluating dependent poses. [Centres and paths](../../../docs/techniques/centres-and-paths.md).

## Body and surface architecture

Use one parameterized body definition across the supported population. `human` authors anatomical nodes, relative frames and surface rules; `interface` declares the contracts; `engine` realizes chains, connections and skin. Add any missing shared geometric operator in `engine` with independent unit tests.

Use conic families for star-shaped lofted regions so landmarks and girths scale without spline oscillation. Use ports, merges, splits, continuations, differences or trims where folds, branches or openings leave one star-shaped section. Organize curves under [composition before lofting](../../../../../.agents/skills/3d-modeling/crafting/lofting.md#composition-before-lofting).

Build bilateral regions from one law and reflect their frames with consistent orientation. Share loft and composition logic across regions with the same construction, keeping each region's curves and dimensions with its anatomical owner. Reserve triangle tessellation for viewing and export, keep one realized atlas across binding, appearance and export, and keep modelled skin free of genitals and nipples.

Use reference mesh recovery only to investigate general laws or calibrate pure presets, never to hardcode specimen geometry into general builders. [Mesh recovery](../../../../../.agents/skills/3d-modeling/crafting/recovery.md).

## Connections

Apply [lofting connections](../../../../../.agents/skills/3d-modeling/crafting/lofting.md#connections) and select the Human operator by anatomy and topology.

| Connection | Human operator |
| --- | --- |
| A child leaves a surface along a drawn line | Landmark port (nose, eyelid) |
| Children leave a parent's end (digits, arm) | [Root merge](../../../docs/techniques/root-merge.md) |
| Two children divide one parent end | Saddle split (crotch) |
| Two compatible open ends continue one field | Continuation |
| A part rises round a closed root and folds back (auricle) | [Ear rings](../../../docs/techniques/ear-rings.md) |
| One defined volume enters another | Seeded merge |
| A recess or opening removes a defined volume | Difference or trim |

The parent owns its shared loop and publishes the original curve and available transverse derivatives. The child starts at those values under the declared frame and parameter maps. Correct the owning source curve when a join band exposes a gap, fold or unsupported turn rather than masking it downstream.

For a port, cut the parent's field with a surface defined in the port bone's skeletal frame and check the loop against its defining landmarks. For a root merge, close the parent as a dome and loft each child back into it until the two surfaces cross cleanly all round. For a split, end the parent at its last regular common section and follow the measured web from the fork to its saddle. For ear rings, loft the part as one family of closed rings and join its first ring by a port. [Armscye](../../../docs/techniques/armscye-join.md) · [Joint logic](../../../docs/techniques/joint-logic.md).

### Changing a connection

Isolate connection-law changes from wider regional parameterization so any defect in neighbouring regions traces to one cause. Hold unaffected neighbouring surfaces fixed, change only the source curves the connection requires and verify unchanged neighbours in matched views. When a connection depends on a regional parameter, derive and verify that parameter before changing the connection.
