# Citations

<!-- @reference `@wrtnlabs/evidence` 0.13.0, README sections 1.3, 3.1, 3.3, 4 and 5.1: claims, coverage, states, configuration and recording satisfaction. The starter's table was run with that version's checker on a film with parts and episodes, on a short and on a new production. -->

Citation checks verify that every subject, event and screenplay scene is cited by its consumer with an explicit satisfaction verdict. A human or reviewer judges each reason.

## The table of relations

`evidence.config.ts` belongs to the production. New scaffolds enable `requireSatisfied: true` across their generated story, screenplay and code claims; reinstalling keeps an existing `evidence.config.ts` unchanged. `layers` lists what each story layer must cite. `sources` does the same for code. Files match at any depth under each layer's folder.

- Add entries for custom layers such as storyboards, and remove entries the production does not use.
- Set `exclusion: false` when every item in the cited layer must be cited.
- Narrow `files` for a pilot (for example `["<film>/001-part/**/*.md"]`) and set `stage: "disabled"` on draft layers.
- Add layer checklists under `docs/contracts/story/principles/`, in `common.md` or `<layer>.md`.

A relation stays inactive until both sides have files. After folder changes, compare reported and expected active claim counts.

## Writing a citation

Write the production-relative path, heading anchor, reason and satisfaction marker: in Markdown as an HTML comment under the dependent heading, and in code in the exported declaration's doc comment. End each inline `@evidence` tag with `(satisfied: true)` only after verifying the whole requirement, or `(satisfied: false)` naming the gap and repair. For an H2, H3 or H4 `## @evidence` section or a separate evidence file, put `- satisfied: true` or `- satisfied: false` on the last nonblank line.

```md
## The crane lifts Mira {#e010-lift}

<!-- @evidence docs/body/settings/props/crane.md#reach The lift stays within the crane's reach. (satisfied: true) -->
```

```ts
/**
 * Stage the dock.
 *
 * @evidence docs/body/screenplay/harbor/010-dock.md Stages this scene. (satisfied: true)
 */
```

For ordinary layer and code coverage, citing a file or grouped heading covers all of its headings, so keep broad units such as one scene file instead of splitting citations per line. For checklist contracts (`principles/` or `upstream/`), cite each selected H2 item individually on every host because checklists reject aggregate file citations. For an intentionally unused fact, write `@evidenceExclude` with the reason unless `exclusion: false` forbids it; exclusions and reviews need no satisfaction marker. Keep every heading anchor unique within its file.

## Running the check

Run `pnpm run evidence` when a layer finishes and before handoff. Cite or exclude story files and keep notes or old drafts outside layer folders. Repair the text or code an error names; never add a citation, change a verdict to true or edit the table merely to silence one.
