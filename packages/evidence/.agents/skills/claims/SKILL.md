---
name: claims
description: Designs Evidence claim populations so that each host answers exactly the references it owes, once, while its stage is active.
---

# Claims

A claim binds a population of hosts to the reference items they must answer. The configuration only assembles claims; the external checker parses and judges them. Never load the checker or run its parsers while creating a configuration.

## Choose the population

Select exactly the hosts that owe a claim's references, no more. An answer on a host outside the population is unhosted, so two host kinds that owe different checklists need separate claims, and a checklist they share needs its own claim over both.

Bind the host kind to the question:

| Question | Host | Answer |
| --- | --- | --- |
| A principle every unit must meet on its own | Each H2 | A checklist each host answers, with no exclusion |
| A duty that compares the whole population | Each layer's documents, at file level | Exactly one answering document per duty |
| An independent review | A review H2 per authored H2 | Its own claim family |

A population question restated on every unit is no longer one comparison. Answer an obligation once, with unique evidence, and never repeat it per H2. A built-in claim that already owns a carrier keeps it; a second claim over the same carrier duplicates the answer.

## Expire exactly what changed

Bind each review H2 to its authored H2 by lineage, one to one. An authored change then expires exactly the reviews it touched, and the graph shows which unit to read again. The bijection already leaves no authored H2 without a review, so add no second claim binding review files to authored files.

A verdict file per layer answers the review obligations once, because they compare the whole population.

## Activate by stage

Only the `evidence` stage is active. `disabled` and `complete` both leave a claim inactive, so a completed pass does not re-trigger its checks during later passes. Leave the files of an inactive layer unread. A deferred obligation is inapplicable only while a first-part pilot defers it.

## Read existing productions

Productions supply their own data, and the configuration must keep reading it.

- Copy every caller claim and option before using it, so that assembly never mutates the caller's objects. Keep a supplied claim's own roots.
- Support an older layout through an explicit option rather than detection by guess, such as a single combined contract file in place of separate ones.
- Prefer current files over legacy rounds. Fall back to the highest-numbered legacy round only when no current file exists, and never fill a missing current counterpart from a legacy round.
- Let filesystem errors and malformed entries propagate. Never hide unavailable input behind another population.
- Require an absolute production location and fail on an invalid contract layout with the offending path.

## Verify

Build each production layout in an isolated temporary root and remove it afterwards. Assert the assembled claims exactly: names, roots, host files, host kind, references and the disabled flag. Cover the inactive stages, the legacy fallback, a host outside the population and every thrown layout error.
