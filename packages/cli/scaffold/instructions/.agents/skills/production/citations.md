# Citations

Check that each consumer accounts for its selected sources. Have a human or reviewer compare each reason with the source and the work it claims to satisfy. Never infer fidelity from a passing check alone.

## The table of relations

Check the production's `evidence.config.ts` before relying on the starter's `requireSatisfied: true` for story, screenplay and code claims. Preserve the existing configuration on reinstallation.

Use `narrative.layers` for story consumers and `development.sources` for code consumers. Resolve patterns from each layer's root. For the default selection, include Markdown at every depth except `index.md` files.

- Add custom layers such as storyboards. Remove references to unused layers along with their entries.
- Narrow `files` to the commissioned pilot and dependencies. Keep the full settings scope.
- Use `stage: "disabled"` for drafts. Reopen a changed layer with `stage: "evidence"` before verifying it. Apply each layer's stage to its own claims only. Allow other consumers to cite its files even when disabled.
- Add layer checklists under `docs/contracts/story/principles/`, in `common.md` or `<layer>.md`. If `skills` changes the reference root, resolve shared story contracts under `contracts/story/` there.

### Empty selections

For each active consumer, inspect the selected targets after file filters and `except`.

- If exclusions are allowed, treat an empty target's relation as inactive. Require the code source to answer every other populated target and checklist. Treat its claim as disabled only when none remain.
- Set `exclusion: false` when every selected item is required. Expect the check to report an empty required target as missing. Restore the missing material or correct a mistaken selection.

Compare expected files, consuming declarations and active claims with actual coverage after scope or folder changes. Never count an absent consumer or inactive relation as proof.

### Settings outline

To enable outline checks in the starter, set `outline: "outline/index.md"` on the settings layer. Keep the index outside its selected files, including when overriding `files`.

- For an existing configured outline with neither outline contract, cite exactly one domain H2 from each settings file, even when the layer's own checks are disabled. Check H3 correspondence by hand.
- For file-level checks, install `principles/index.md` and `obligations/index.md` together under the shared story contracts. Reject a single contract. With checks active, supply the outline, match every settings record to one unique H3 entry and cite it once from that file. Answer the principles on each domain H2 and each arrangement obligation once for the entire outline.
- Without a configured outline, verify the entire correspondence by hand.

## Writing a citation

Give the production-relative path, any heading anchor, the reason and a satisfaction marker.

- In production Markdown records, put the citation in an HTML comment under the dependent heading.
- For code, use the exported declaration's doc comment.

| Citation | Last item |
| --- | --- |
| Inline `@evidence` tag | `(satisfied: true)` or `(satisfied: false)` |
| H2, H3 or H4 evidence section (such as `## @evidence`) or separate evidence file | `- satisfied: true` or `- satisfied: false` on the last nonblank line |

Mark a requirement true only after verifying it in full. For false, name the gap, repair the work and recheck every affected consumer before revising the verdict. Never cite a skill as proof.

### Coverage

Keep every heading anchor unique within its file.

- For ordinary layer and code coverage, cite a file or grouped heading to cover all its headings. Prefer one citation per scene file to one per line.
- For checklist contracts (`principles/` or `upstream/`), cite each selected H2 item individually on every host. Reject file-only checklist citations.
- For an intentionally unused fact, write `@evidenceExclude` with the reason unless `exclusion: false` forbids it. Require no satisfaction marker for exclusions or reviews.

## Review records

For review claims, use an `evidence` stage, at least one of `principles/review.md` and `obligations/review.md`, and selected reviews or a verdict. Never skip a required reading for an inactive claim.

Mirror the layer's paths under `docs/review/draft/<layer>/` with one review H2 per authored H2. Answer any review principles on each review H2 and review obligations once in `verdict/index.md`.

Under each review H2, cite its authored H2 with `@evidence`. Pair it with `@evidenceReview` on the same heading, naming the same target, the current fingerprint from the diagnostic and what the reviewer checked. Renew an expired fingerprint only after rereading the changed unit and its effects. Check for changed dependencies even with a current fingerprint.

## Running the check

During verification, run `pnpm run evidence` for the current layers and again before handoff if inputs changed. Cite or exclude selected story files. Keep notes and old drafts outside layer folders.

Repair the text or code an error names. Never add a citation, change a verdict to true or edit the table merely to silence an error.
