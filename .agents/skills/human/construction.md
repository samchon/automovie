# Human construction

## Anatomical inputs

Construct and measure each public input at its published landmark, site and posture. Use ISO 8559-1 and ANSUR II for body measures and Farkas for head measures. State units and population ranges. Apply published relations in their own covariates. Apply the [research requirements](supervision.md#evidence-before-implementation) to estimates and check them against held-out evidence. [Anatomical consistency](../../../packages/human/docs/testing/consistency.md).

Place joint centres from the person's inputs in the parent's anatomical frame. Derive the loft course and section scaling centres independently when their definitions differ. Read each girth on the original surface at its own site and solve only the controls that own it. [Centres and courses](../../../packages/human/docs/techniques/centres-and-courses.md).

## Body construction

Use one parameterized body definition for the supported population. Human authors the anatomical nodes and their relative frames. The interface declares the construction, and the engine realizes its chains, connections and skin. Add missing shared operations at that owner with an independent operator test.

Start with conic lofts for body regions. Use a general loft when a few source curves express the required form or boundary more directly. Use merge for intersecting volumes that form one region and difference for a recess or opening, as with F1's lofted nostril cutters. Keep the fewest curves that satisfy the anatomical form and connection checks. Recover measurements, boundary curves and correspondence from useful open-source meshes, then carry that logic into the chosen construction. Reserve triangle tessellation of the generated shape for viewing and export.

Organize curves using [composition before lofting](../3d-modeling/crafting/lofting.md#composition-before-lofting). Build bilateral regions from the same law and reflect their frames with consistent orientation. Keep the same realized atlas for binding, appearance and export. Keep the modelled skin free of genitals and nipples.

Derive production curves from the person's inputs with a method that meets the [research requirements](supervision.md#evidence-before-implementation). Correct measured causes at the owning surface or composition rule. Share construction logic while keeping each region's measured curves, frames and dimensions with its anatomical owner. Preserve qualified adjoining surfaces. Use reference observations to investigate laws and check generalization. [Mesh recovery](../3d-modeling/crafting/recovery.md).

For Campaign 3, inspect each proposed joint law on the local Campaign 2 F1 assembly before changing the surrounding source shape. Use the accepted Phase 2.5 curves where available. Change only the source curves the connection needs. Record the unaffected neighbours in the same views. When a connection depends on a regional parameter, derive that parameter first and verify the two changes separately. [Campaign 2](https://github.com/samchon/automovie/issues/3150) · [Phase 2.5](https://github.com/samchon/automovie/issues/3197).

## Connections

Use [Lofting](../3d-modeling/crafting/lofting.md#connections) for the common connection rules. Choose the Human operator by anatomy and topology.

| Connection | Human operator |
| --- | --- |
| A child leaves a continuing parent surface along a drawn line | Landmark port, for example the nose |
| Children leave a parent's end, as fingers, toes, a thumb or an arm | [Root merge](../../../packages/human/docs/techniques/root-merge.md): the parent closes as a dome, each child is lofted back into it and merged |
| Two children divide one parent end between them | Split along the anatomical saddle, as at the crotch |
| Two compatible open ends continue one field | Continuation |
| A part rises from a surface round a closed root and folds back into itself, as an auricle | [Ear rings](../../../packages/human/docs/techniques/ear-rings.md): one loft of closed rings and a port at the first |
| One defined volume enters another | Seeded merge |
| A recess or opening removes a defined volume | Difference or trim |

The parent owns its shared loop and publishes the original curve and available transverse derivatives. The child starts at those values under the declared frame and parameter maps. Correct the source line where the band reveals a gap or a turn the source cannot support.

For a port, cut the parent's field with a surface defined in the relevant skeletal frame and check the loop against its defining landmarks. For a root merge, let the two lofts cross all round, and move the parent's dome or the child's root until they do. For a split, end the parent at its last regular common section and follow the measured web from the fork to its saddle. [Armscye](../../../packages/human/docs/techniques/armscye-join.md) · [Joint logic](../../../packages/human/docs/techniques/joint-logic.md).
