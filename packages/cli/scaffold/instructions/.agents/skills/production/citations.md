# Citations

<!-- @reference `@wrtnlabs/evidence` 0.12.1, README sections 1.3, 3.1, 3.3 and 4: claims, coverage, states and configuration. The starter's table was run with that version's checker on a film with parts and episodes, on a short and on a new production. -->

A citation check finds a subject no event uses, an event no scene plays and a screenplay scene no code stages. It proves that a citation exists. A reader judges whether its reason is true.

## The table of relations

`evidence.config.ts` belongs to the production and passes its table to `AutoMovieEvidenceConfig.create` from `@automovie/evidence`. `layers` names each part of the story and the parts it must cite. `sources` does the same for code.

- A layer lies in `docs/body/<name>/` unless `root` names another folder. Its files are found at any depth, so a scene is found below a film, a part and an episode alike.
- A new subject folder under `docs/body/settings/` or `docs/body/brief/` needs no change.
- Add an entry for a layer the starter does not know, such as a storyboard, and list the layers it must cite in `cites`.
- Set `exclusion: false` on a citation when nothing of the cited layer may be left out.
- Narrow `files` to check a pilot, for example the screenplay's to `["<film>/001-part/**/*.md"]`.
- Set `stage: "disabled"` on a layer that is still a draft.
- Delete an entry whose relation the production does not keep.
- Add checklists the layers answer under `docs/contracts/story/principles/`, in `common.md` for all layers or in a file with the layer's name.

A config written for the `long` or `short` route, or with native claims, stays valid. No update needs a rewrite of the config. On those two routes a newer `@automovie/evidence` can report [files an older one passed over](reorganization.md#new-citation-errors-after-an-update).

A relation whose citing or cited files do not exist yet is inactive and reports nothing. After changing folders, compare the active claims the report counts with those you expect.

## Writing a citation

Name the cited file from the production's folder, then the heading's anchor, then the reason.

In Markdown, put it in a comment under the heading that depends on it.

```md
## The crane lifts Mira {#e010-lift}

<!-- @evidence docs/body/settings/vehicles/crane.md#reach The lift stays within the crane's reach. -->
```

In code, put it in the doc comment of the exported declaration.

```ts
/**
 * Stage the dock.
 *
 * @evidence docs/body/screenplay/harbor/010-dock.md Stages this scene.
 */
```

- Citing a file covers every heading in it.
- When a fact deliberately has no use, write `@evidenceExclude` with the reason instead, unless the table forbids it.
- Give each anchor a text that no other heading of its file produces, or the citation is ambiguous.

## Running the check

Run `pnpm run evidence` when a layer is complete and before handoff. Repair the text or the code that an error names. Never add a citation or change the table only to silence one.
