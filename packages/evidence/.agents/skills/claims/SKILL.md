---
name: claims
description: Designs the Evidence claims, stage activation and reading of existing production layouts.
---

# Claims

A claim binds a population of hosts to the reference items they must answer. A layer, its folder, its checklists and the layers it cites are data, so no claim builder names one. When a layer needs something [IAutoMovieEvidenceLayer](../../../src/narrative/IAutoMovieEvidenceLayer.ts) cannot say, add a property any layer can use.

## Choose the population

Select exactly the hosts that owe a claim's references. Two host kinds that owe different checklists need separate claims.

| Question | Host | Answer |
| --- | --- | --- |
| A principle every unit must meet on its own | Each H2 | A checklist each host answers, with no exclusion |
| A duty that compares the whole population | Each layer's documents, at file level | Exactly one answering document per duty, with unique evidence |
| A parent divided the same way as its children | The child unit | One parent per child and one child per parent |
| A parent divided differently from its children | Each child that realizes part of it | At least one child per parent, with no limit on either side |
| An independent review | A review H2 per authored H2 | Its own claim family |

Permit an exclusion only when a truthful negative exists, such as a search that found nothing, a unit that exposed no upstream defect or a parent outside the selected scope. Record every exclusion in `work/discovery/results.md`, and answer a discovery duty in the work contract that states the adopted rule. Never put a second claim over a file whose answers another claim already owns.

When one claim's file holds answers to both file and H2 references, give the file references their own address root, as [createLayerReference](../../../src/internal/contracts/references/createLayerReference.ts) does. Under a shared root, the checker also offers a file answer to the H2 reference and refuses it.

## Expire exactly what changed

Bind each review H2 to its authored H2 by lineage, one to one, so that an authored change expires exactly the reviews it touched. A verdict file per layer answers the obligations that compare the whole population.

## Activate by stage

Only the `evidence` stage activates a layer's claim, with three exceptions:

- A layer's discovery claim stays active while that layer or any later layer of the route is in `evidence`, because later citations resolve only to contracts an active claim selects.
- A relation that permits exclusion is disabled while its cited layer holds no file, because the checker refuses a reference that selects none.
- An installation without outline contracts keeps its optional outline coverage active at every stage.

## Read existing productions

A production's files lie in another repository, which this package cannot migrate. Decode every layout a supported production can hold.

- Omit the claim of an absent optional contract, and refuse an installation with only one of the two settings outline contracts.
- Refuse a retired contract location with an error naming its new path, because reading nothing there would drop its duties.
- Read the highest-numbered legacy round only when no current file exists, and never fill a missing current counterpart from it.
- Let filesystem errors and malformed entries propagate.

## Verify

Assert the assembled claims exactly. Cover a layer and a folder no code names, the inactive stages and each exception, the legacy reading and every thrown layout error.
