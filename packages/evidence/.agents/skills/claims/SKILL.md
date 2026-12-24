---
name: claims
description: Describes story layers and source kinds as data, and designs their Evidence claims, stage activation and the reading of existing production layouts.
---

# Claims

A claim binds a population of hosts to the reference items they must answer.

## Describe the story as data

A layer, its folder, its checklists and the layers it cites are data. No claim builder names a layer, a folder or a route.

- Express a new layer or relation with [IAutoMovieEvidenceLayer](../../../src/narrative/IAutoMovieEvidenceLayer.ts). When a layer needs something that type cannot say, add a property any layer can use.
- Express a new kind of source with [IAutoMovieEvidenceSource](../../../src/development/IAutoMovieEvidenceSource.ts).
- Keep the `long` and `short` routes rows of [STORY_ROUTES](../../../src/internal/manuscript/STORY_ROUTES.ts).
- Select folders with `**`, so that depth, subject folders and the width of a number stay the production's choice.

## Choose the population

Select exactly the hosts that owe a claim's references. An answer on a host outside the population is unhosted, so two host kinds that owe different checklists need separate claims, and a checklist they share needs its own claim over both.

Bind the host kind to the question:

| Question | Host | Answer |
| --- | --- | --- |
| A principle every unit must meet on its own | Each H2 | A checklist each host answers, with no exclusion |
| A duty that compares the whole population | Each layer's documents, at file level | Exactly one answering document per duty, with unique evidence |
| A parent divided the same way as its children | The child unit | One parent per child and one child per parent |
| A parent divided differently from its children | Each child that realizes part of it | At least one child per parent, with no limit on either side |
| An independent review | A review H2 per authored H2 | Its own claim family |

A built-in claim that already owns an evidence carrier file, such as `work/discovery/results.md`, keeps it. A second claim over the same file duplicates the answer.

Permit an exclusion only when a truthful negative exists, such as a search that found nothing, a unit that exposed no upstream defect or a parent outside the selected scope.

When one claim's file holds answers to both file and H2 references, give the file references their own address root, as [createLayerReference](../../../src/internal/contracts/references/createLayerReference.ts) does. Under a shared root, the checker also offers a file answer to the H2 reference and refuses it.

## Place the answers

The `layers` narrative reads answers from the authored files and names each target from the production's folder. The `long` and `short` routes keep answers out of the authored Markdown:

- Answer for `docs/body` in mirrored files under `docs/evidence/construction/`: `files/` for file hosts and `units/` for H2 hosts. Assembly selects them for each claim rooted at `docs/body` that names no `evidenceFiles`, including the caller's `narrative.claims`.
- Answer for research studies in `docs/evidence/construction/files/research/`.
- Answer for TypeScript declarations in their doc comments, and for reviews in the review files.
- Answer a discovery duty in the work contract that states the adopted rule. Record every exclusion in `work/discovery/results.md`.

## Expire exactly what changed

Bind each review H2 to its authored H2 by lineage, one to one. An authored change then expires exactly the reviews it touched, and the graph shows which unit to read again. The bijection already leaves no authored H2 without a review, so add no second claim binding review files to authored files.

A verdict file per layer answers the review obligations once, because they compare the whole population.

## Activate by stage

Only the `evidence` stage activates a claim. These claims depart from their own stage:

- A layer's discovery claim stays active while that layer or any later layer of the route is in `evidence`. Later citations resolve only to contracts an active claim selects.
- Engineering claims and the legacy outline claim have no stage and are always active.
- An omitted `index` follows `settings`.
- An omitted `catalog` activates with `composition` when the catalog film or a case source exists.
- An omitted `research` activates on the short route when a study exists beyond the index.

- A relation that permits exclusion is disabled while its cited layer holds no file, because the checker refuses a reference that selects none.

Leave an inactive layer's review files unread.

## Read existing productions

Productions supply their own data, and the configuration must keep reading it.

- Copy every caller claim and option before using it, so that assembly never mutates the caller's objects. Keep a supplied claim's own roots.
- Recognize an older installation by the contract files it lacks. Omit the claim of an absent optional contract, and refuse an installation with only one of the two settings outline contracts.
- Refuse a retired contract location with an error naming its new path. Reading nothing there without an error would drop its duties.
- Prefer current files over legacy rounds. Read the highest-numbered legacy round only when no current file exists, and never fill a missing current counterpart from a legacy round.
- Let filesystem errors and malformed entries propagate. Never hide unavailable input behind another population.
- Require an absolute production location and fail on an invalid contract layout with the offending path.

## Follow the checker

[createFileSelection](../../../src/internal/selection/createFileSelection.ts) decides every pattern as the checker's `EvidenceFileGlob` does, without loading its parsers. Its test compares the two. Read files through [selectFiles](../../../src/internal/selection/selectFiles.ts) and add no second matcher.

## Verify

Build each production layout inside [ProductionWorkflowFixture.withRoot](../../../src/internal/test/evidence/ProductionWorkflowFixture.ts). Assert the assembled claims exactly: names, roots, host files, host kind, references and the disabled flag. Cover a layer and a folder no code names, the inactive stages and each departure from them, the legacy reading, a host outside the population and every thrown layout error.
