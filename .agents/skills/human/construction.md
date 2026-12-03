# Human construction

## Anatomical inputs

Construct and measure each public input at its published landmark, site and posture. Use ISO 8559-1 and ANSUR II for body measures and Farkas for head measures. State units and population ranges. Apply published relations in their own covariates. Base estimates on [research](research.md) and check them against held-out evidence. [Anatomical consistency](../../../packages/human/docs/testing/consistency.md).

Place joint centres from the person's inputs in the parent's anatomical frame. Derive the loft path and section scaling centres independently when their definitions differ. Read each girth on the original surface at its own site and solve only the controls that own it. [Centres and paths](../../../packages/human/docs/techniques/centres-and-paths.md).

## Shape authoring

Build and repair Human forms, joints, seams and closures with the fewest suitable conic or other lofts. Use difference or merge of those surfaces or solids where it directly defines the form.

Correct measured causes at the owning surface or composition rule. Share loft and composition logic across regions with the same construction. Keep each region's measured curves, frames and dimensions with its anatomical owner. Preserve qualified adjoining surfaces. Use measurements from mesh recovery to derive and check source rules.

Reserve triangle tessellation for viewing and export of the finished geometry.

## Body construction

Use one parameterized body definition for the supported population. Human authors the anatomical nodes and their relative frames. The interface declares the construction, and the engine realizes its chains, connections and skin. Add a missing shared operation at that owner with an independent operator test.

Use conic families for the body's lofted regions. Apply [shape authoring](#shape-authoring) to folds, openings and other features. Organize their curves using [composition before lofting](../3d-modeling/crafting/lofting.md#composition-before-lofting). Build bilateral regions from the same law and reflect their frames with consistent orientation. Keep the same realized atlas for binding, appearance and export. Keep the modelled skin free of genitals and nipples.

Derive production curves from the person's inputs by a method that meets [research](research.md). Use the fewest curves and simplest rules that satisfy the anatomical form and connections. Use reference observations to investigate laws and check generalization. [Mesh recovery](../3d-modeling/crafting/recovery.md).

For Campaign 3, inspect each proposed joint law on the local Campaign 2 F1 assembly before changing the surrounding source shape. Use the accepted Phase 2.5 curves where available. Change only the source curves the connection needs. Record the unaffected neighbours in the same views. When a connection depends on a regional parameter, derive that parameter first and verify the two changes separately. [Campaign 2](https://github.com/samchon/automovie/issues/3150) · [Phase 2.5](https://github.com/samchon/automovie/issues/3197).

## Connections

Apply the common rules of [lofting connections](../3d-modeling/crafting/lofting.md#connections), and choose the Human operator by anatomy and topology.

| Connection | Human operator |
| --- | --- |
| A child leaves a surface along a drawn line | Landmark port (nose) |
| Children leave a parent's end (digits, arm) | [Root merge](../../../packages/human/docs/techniques/root-merge.md) |
| Two children divide one parent end | Saddle split (crotch) |
| Two compatible open ends continue one field | Continuation |
| A part rises round a closed root and folds back (auricle) | [Ear rings](../../../packages/human/docs/techniques/ear-rings.md) |
| One defined volume enters another | Seeded merge |
| A recess or opening removes a defined volume | Difference or trim |

The parent owns its shared loop and publishes the original curve and available transverse derivatives. The child starts at those values under the declared frame and parameter maps. Correct the source line where the band reveals a gap or a turn the source cannot support.

For a port, cut the parent's field with a surface defined in the port bone's skeletal frame and check the loop against its defining landmarks. For a root merge, close the parent as a dome and loft each child back into it. Let the two lofts cross all round, and move the parent's dome or the child's root until they do. For a split, end the parent at its last regular common section and follow the measured web from the fork to its saddle. For ear rings, loft the part as one family of closed rings and join its first ring by a port. [Armscye](../../../packages/human/docs/techniques/armscye-join.md) · [Joint logic](../../../packages/human/docs/techniques/joint-logic.md).

### Changing a connection

Start from the accepted assembly. Inspect each proposed joint law on it before changing the surrounding source shape, and hold the neighbouring form. Change only the source curves the connection needs, and record the unaffected neighbours in the same views.

Parameterize regional form as separate work, ordered by the geometry dependencies. When a connection depends on a regional parameter, derive that parameter first and verify the two changes separately.
