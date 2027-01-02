# Assign references to hosts

For each claim, select the units that answer a requirement as hosts and the material they cite as references.

Trace every subject, event, scene and gate across story layers into code.

For a claim about animated interaction, follow the intended target, timing and attachment through the responsible declarations. Distinguish a citation establishing intent from evidence that the visible performance fulfills it.

Add no claim, exclusion or folder for one production or story. Pass layers as data, keep hardcoded layer names out of claim builders, and extend [the layer options](../../../src/narrative/IAutoMovieEvidenceLayer.ts) only with properties any layer can use.

- Select every responsible host and no others.
- Give each required checklist one responsible claim per host.
- Allow claims to reuse a checklist for different hosts or check different duties on the same host.
- Never assign the same answer in a file to two claims.

| Requirement | Host and coverage |
| --- | --- |
| A principle for every unit | Require each H2 to answer the full checklist without exclusions. |
| An upstream defect check | Require each H2 to report the defect or explain why it found none. |
| Discovery of a missing rule | Assign the duty to the production contract that adopts the rule. Collect negative findings in the discovery results. |
| An obligation comparing all units | Require exactly one document in the layer to answer each item at file level. |
| Matching parent and child divisions | Require each child to cite one parent and each parent to have one child. |
| Different parent and child divisions | Require each child to cite the parts it realizes. Cover every parent at least once and allow multiple citations in either direction. |
| Independent review | Use a separate claim family. Pair each review H2 with one authored H2 and vice versa. On an edit, expire only the affected reviews. |
| Development and engineering checklists | Require each selected [source declaration](../../../src/development/IAutoMovieEvidenceSource.ts) or test function to answer every item on its assigned checklists. |

Allow an exclusion only when the host explains why the individual reference does not apply. Also allow one when the host explains why a required search found nothing.

For detached answers to both file and H2 references, [use separate address roots](../../../src/internal/contracts/references/createLayerReference.ts).
