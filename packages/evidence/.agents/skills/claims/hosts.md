# Assign references to hosts

A claim selects the units that answer a requirement (hosts) and the material they cite (references).

Trace each subject, event, scene and gate from settings through treatments, scripts and screenplay to code.

Pass layers as data. Keep hardcoded layer names out of claim builders. Extend [the layer options](../../../src/narrative/IAutoMovieEvidenceLayer.ts) only with properties any layer can use.

Select every responsible host and no others. Give each required checklist one responsible claim per host. Claims may reuse a checklist for different hosts or check different duties on the same host. Never assign the same answer in a file to two claims.

| Requirement | Host and coverage |
| --- | --- |
| A principle for every unit | Each H2 answers the full checklist without exclusions. |
| An upstream defect check | Each H2 reports the defect or explains why it found none. |
| Discovery of a missing rule | The production contract that adopts the rule answers the duty. Collect negative findings in the discovery results. |
| An obligation comparing all units | Exactly one document in the layer answers each item at file level. |
| Matching parent and child divisions | Each child cites one parent and each parent has one child. |
| Different parent and child divisions | Each child cites the parts it realizes. Cover every parent at least once and allow multiple citations in either direction. |
| Independent review | Use a separate claim family. Pair each review H2 with one authored H2 and vice versa. An edit expires only the affected reviews. |
| Development and engineering checklists | Each selected [source declaration](../../../src/development/IAutoMovieEvidenceSource.ts) or test function answers every item on its assigned checklists. |

Allow an exclusion only when the host can explain why the individual reference does not apply or why a required search found nothing.

For detached answers to both file and H2 references, [use separate address roots](../../../src/internal/contracts/references/createLayerReference.ts). Otherwise the checker can mistake a file citation for an aggregate answer to an H2 requirement.
