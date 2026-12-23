# Reorganization

Updating dependencies leaves production files in place. An authorized scaffold refresh with `--force` brings each page AutoMovie wrote in `AGENTS.md` and `.agents/` to the new version, and removes one the new version omits. It keeps every page the production added or changed and lists the changed ones. Read each listed page against the new version, move what the production decided to `PROJECT.md` or a skill of its own, then delete the page and refresh again.

Send a defect in a shipped page to the scaffold owner with the passage and the decision it led to. Commit `.agents/automovie.json`, which records what AutoMovie wrote. In a workspace, refresh shared instructions at the root. Adding a member ships no instructions.

## Ownership

Keep shared workspace instructions at its root, local decisions with production owners and reusable checks in the modules they verify.

## What a production may reorganize

Keep the [source layout](../development/source-layout.md#source) folders. Add subjects, disciplines, scenes and films within them.

Reorganize only paths no installed stage selects by name. Map old addresses to new owners and update links, citations, commands and consumers together. Follow [closed narrative repair](../story/correction/repair.md) for closed narrative records.

## Productions that import AutoMovieEvidenceConfig

AutoMovie no longer has the package that exports `AutoMovieEvidenceConfig`. The production now holds its own [table of relations](citations.md#the-table-of-relations). Published versions stay installable, so move before raising the `automovie` catalog.

1. Run the citation check and keep the counts of active claims, covered units and errors.
2. Print the object that `AutoMovieEvidenceConfig.create` returns. Keep each claim the check counts as active.
3. Rename the old `evidence.config.ts`.
4. Remove the package from `package.json` and from every catalog and override of `pnpm-workspace.yaml`.
5. Raise the `automovie` catalog, install and refresh the scaffold with `--force`. The refresh writes the starter's `evidence.config.ts` and adds `@wrtnlabs/evidence` to the default catalog.
6. Add `"@wrtnlabs/evidence": "catalog:"` to `devDependencies` and `"evidence": "evidence check"` to `scripts`, then install again.
7. Copy the kept claims into the starter's table. Join fixed lists of folders into patterns with `**`. Delete the starter's claims whose relation the production does not keep.
8. Run the check. The counts must equal those of step 1, except for files the old patterns missed, such as the scenes of a film with parts and episodes.
9. Delete the renamed file.

In a workspace, do steps 1 to 3 and 6 to 9 in each production, and steps 4 and 5 once at the root. The refresh there writes no production file, so also run `pnpm exec automovie add <folder> --force` for each production, which adds the starter files it lacks.
