# Reorganization

Updating dependencies leaves production files in place. An authorized scaffold refresh with `--force` brings each page AutoMovie wrote in `AGENTS.md` and `.agents/` to the new version, and removes one the new version omits. It keeps every page the production added or changed and lists the changed ones. Read each listed page against the new version, move what the production decided to `PROJECT.md` or a skill of its own, then delete the page and refresh again.

Send a defect in a shipped page to the scaffold owner with the passage and the decision it led to. Commit `.agents/automovie.json`, which records what AutoMovie wrote. In a workspace, refresh shared instructions at the root. Adding a member ships no instructions.

## New citation errors after an update

<!-- @reference `@automovie/evidence` claims of its former and its present version, compared on small long and short productions. `@wrtnlabs/evidence` 0.12.1, EvidenceGraphEvaluator, for the messages. -->

On the `long` and `short` routes, `@automovie/evidence` once passed over some files without a word. It now reads them, so a production that passed can fail with its text unchanged. A config with `layers` selects its own files and is not affected.

| Newly read | Error | What to write |
| --- | --- | --- |
| A treatment or script in a deeper folder or without a three-digit number, such as `treatments/storm.md` | `Missing acknowledgement for '<the file or its section>'` | `@evidence` from the script or scene that realizes it. No exclusion is allowed. |
| On the `long` route, a scene in such a place, such as `screenplay/<film>/<part>/<episode>/010-dock.md` | `Host '<the scene>' cites 0 distinct selected evidence unit(s); singleEvidencePerSymbol requires exactly 1.` | `@evidence` for the one script the scene realizes. |
| On the `short` route, a brief kept directly in `brief/` or in numbered folders | `Host '<the section>' has not acknowledged <n> of <n> checklist item(s)` | An answer to each principle the error lists, for that section. |
| With entity or composition checks on, a subject kept directly in `settings/` or `brief/` or in numbered folders | `Missing acknowledgement for '<the subject's file>'` | `@evidence <file> <reason>` in the doc comment of the type in `src/entities/` that builds the subject. For a subject with no type of its own, such as a place or a rule of the world, `@evidenceExclude <file> <reason>` in the doc comment of a related type there. |

Write the answers for story files where the production keeps its others, in the mirrored files under `docs/evidence/construction/`.

When a newly read file is no part of the story, such as a note or an old draft, move it out of the layer's folder. Keep a real part of the story where it is and answer for it. An error can also show a script or scene that was never written. Write that part, or remove the treatment that no longer belongs to the film.

## Ownership

Keep shared workspace instructions at its root, local decisions with production owners and reusable checks in the modules they verify.

## What a production may reorganize

Keep the [source layout](../development/source-layout.md#source) folders. Add subjects, disciplines, scenes and films within them.

Reorganize only paths no installed stage selects by name. Map old addresses to new owners and update links, citations, commands and consumers together. Follow [closed narrative repair](../story/correction/repair.md) for closed narrative records.
