# Citations

<!-- @reference `@wrtnlabs/evidence` 0.12.1, README sections 1.3, 3.1, 3.3 and 4: claims, coverage, states and configuration. The starter's table was run with that version's checker on a film with parts and episodes, on a short and on a new production. -->

A citation check finds a subject no event uses, an event no scene plays and a screenplay scene no code stages. It proves that a citation exists. A reader judges whether its reason is true.

## The table of relations

`evidence.config.ts` belongs to the production. Its `layers` name each part of the story and the parts it must cite, and its `sources` do the same for code. Files are found at any depth of a layer's folder.

- Add an entry for a layer the starter does not know, such as a storyboard, and delete one whose relation the production does not keep.
- Set `exclusion: false` on a citation when nothing of the cited layer may be left out.
- Narrow `files` to check a pilot, for example the screenplay's to `["<film>/001-part/**/*.md"]`, and set `stage: "disabled"` on a layer that is still a draft.
- Add checklists the layers answer under `docs/contracts/story/principles/`, in `common.md` for all layers or in a file with the layer's name.

A relation whose citing or cited files do not exist yet is inactive and reports nothing. After changing folders, compare the active claims the report counts with those you expect.

## Writing a citation

Name the cited file from the production's folder, then the heading's anchor, then the reason. In Markdown, put it in a comment under the heading that depends on it. In code, put it in the doc comment of the exported declaration.

```md
## The crane lifts Mira {#e010-lift}

<!-- @evidence docs/body/settings/props/crane.md#reach The lift stays within the crane's reach. -->
```

```ts
/**
 * Stage the dock.
 *
 * @evidence docs/body/screenplay/harbor/010-dock.md Stages this scene.
 */
```

Citing a file covers every heading in it. When a fact deliberately has no use, write `@evidenceExclude` with the reason instead, unless the table forbids it. Give each anchor a text that no other heading of its file produces.

## Running the check

Run `pnpm run evidence` when a layer is complete and before handoff. Repair the text or the code that an error names. Never add a citation or change the table only to silence one.

After an update, a config on the `long` or `short` route can report files an older `@automovie/evidence` passed over. Cite or exclude a file that belongs to the story, and move a note or an old draft out of the layer's folder.
