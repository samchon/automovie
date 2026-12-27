---
name: claims
description: Designs the Evidence claims, stage activation and reading of existing production layouts.
---

# Claims

A claim binds hosts to the reference items they must answer. Layers are data, so no claim builder names one. When a layer needs something [IAutoMovieEvidenceLayer](../../../src/narrative/IAutoMovieEvidenceLayer.ts) cannot say, add a property any layer can use.

## Choose the hosts

Select exactly the hosts that owe a claim's references, with a separate claim for each checklist.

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

Only the `evidence` stage activates a layer's claim, with three exceptions:

- A layer's discovery claim stays active while that layer or a later one of the route is in `evidence`, because later citations resolve only to contracts an active claim selects.
- A relation that permits exclusion is disabled while its cited layer holds no file, because the checker refuses a reference that selects none.
- An installation without outline contracts keeps its optional outline coverage active at every stage.

## Read existing productions

This package cannot migrate a production's files, so read every layout a supported production can hold.

- Omit the claim of an absent optional contract. Refuse an installation with only one of the two settings outline contracts.
- Refuse a retired contract location with an error naming its new path. Reading nothing there would drop its duties.
- Let filesystem errors and malformed entries propagate.
- Read the highest-numbered legacy round only when no current file exists, and never fill a missing current counterpart from it.

Test the assembled claims exactly through the [public entry](../contracts/clauses.md#public-proof-on-unrelated-layouts), with a layer and a folder no code names, each stage exception and every layout error.
