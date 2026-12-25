# Citations

<!-- @reference `@wrtnlabs/evidence` 0.12.1, README sections 1.3, 3.1, 3.3 and 4: claims, coverage, states and configuration. The starter's table was run with that version's checker on a film with parts and episodes, on a short and on a new production. -->

Citation checks verify that every subject, event and screenplay scene is cited by its consumer; a human or reviewer still judges whether each reason holds.

## The table of relations

`evidence.config.ts` belongs to the production. `layers` lists story layers and what each must cite; `sources` does the same for code. Files match at any depth under each layer's folder.

- Add entries for custom layers such as storyboards, and remove entries the production does not use.
- Set `exclusion: false` when every item in the cited layer must be cited.
- Narrow `files` for a pilot (for example `["<film>/001-part/**/*.md"]`) and set `stage: "disabled"` on draft layers.
- Add layer checklists under `docs/contracts/story/principles/`, in `common.md` or `<layer>.md`.

A relation whose citing or cited files do not yet exist is inactive. After changing folders, compare the reported active claim count with what you expect.

## Writing a citation

Write the production-relative path, heading anchor and reason: in Markdown as an HTML comment under the dependent heading, and in code in the exported declaration's doc comment.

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

Citing a file covers all of its headings. For an intentionally unused fact, write `@evidenceExclude` with the reason unless `exclusion: false` forbids it. Keep every heading anchor unique within its file.

## Running the check

Run `pnpm run evidence` when a layer finishes and before handoff. Cite or exclude story files and keep notes or old drafts outside layer folders. Repair the text or code an error names; never add a citation or edit the table merely to silence one.
