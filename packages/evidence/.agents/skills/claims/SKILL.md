---
name: claims
description: Designs the Evidence claims, stage activation and reading of existing production layouts.
---

# Claims

Trace every subject, event, scene and gate across settings, treatments, scripts, screenplay and code. Include development and engineering checklists. Correct [rules that reject valid citations or accept false ones](../contracts/clauses.md#no-rules-for-one-production) for every production.

Keep [checker imports type-only](../contracts/clauses.md#types-only-from-the-checker) outside tests. Keep [`AutoMovieEvidenceConfig.create` and its options backward compatible](../contracts/clauses.md#compatible-surface-and-one-matcher). Check the single matcher after each checker upgrade by running the [file selection comparison](../../../src/internal/selection/createFileSelection.test.ts) against `EvidenceFileGlob`.

A claim links hosts to the references they must answer. Pass layers as data. Never name a layer in a claim builder. If [IAutoMovieEvidenceLayer](../../../src/narrative/IAutoMovieEvidenceLayer.ts) cannot express a layer's needs, add a property any layer can use.

## Choose the hosts

Select exactly the hosts responsible for the references. Give each checklist its own claim.

| Question | Host | Answer |
| --- | --- | --- |
| A principle every unit must meet | Each H2 | A checklist, with no exclusion |
| A duty that compares all units | Each layer's documents, at file level | One answering document per duty, with unique evidence |
| A parent divided the same way as its children | The child unit | One parent per child and one child per parent |
| A parent divided differently from its children | Each child that realizes part of it | At least one child per parent, with no limit on either side |
| An independent review | A review H2 per authored H2 | Its own claim family |

- Permit an exclusion only when a truthful negative exists, such as a search that found nothing.
- Never put a second claim over a file whose answers another claim owns.
- When one file answers both file and H2 references, give the file references their own address root, as [createLayerReference](../../../src/internal/contracts/references/createLayerReference.ts) does. Otherwise the checker offers a file answer to the H2 reference and refuses it.
- Bind each review H2 to its authored H2 one to one, so that a change expires only the reviews it touched.

## Activate by stage

Activate a layer's claim only in `evidence`, with three exceptions.

- Keep discovery active while the layer or a later one on its route is in `evidence`. Later citations resolve only to contracts selected by an active claim.
- Disable a relation that allows exclusion while its cited layer has no files. The checker rejects references that select nothing.
- An installation without outline contracts keeps its optional outline coverage active at every stage.

## Read existing productions

Read every supported production layout. This package cannot migrate files.

- Omit the claim of an absent optional contract. Refuse an installation with only one of the two settings outline contracts.
- Refuse a retired contract location with an error naming its new path. Reading nothing there would drop its duties.
- Let filesystem errors and malformed entries propagate.
- Read the highest-numbered legacy round only if no current file exists. Never use it to fill a missing current counterpart.

Test the assembled claims exactly through the [public entry](../contracts/clauses.md#public-proof-on-unrelated-layouts), with a layer and a folder no code names, each stage exception and every layout error.
