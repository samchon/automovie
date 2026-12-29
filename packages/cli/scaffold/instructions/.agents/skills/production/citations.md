# Citations

<!-- @reference `@wrtnlabs/evidence` 0.13.0, README sections 1.3, 3.1, 3.3, 4 and 5.1: claims, coverage, states, configuration and recording satisfaction. The starter's table was run with that version's checker on a film with parts and episodes, on a short and on a new production. -->

Citation checks verify that every subject, event and screenplay scene is cited by its consumer with an explicit satisfaction verdict. Have a human or reviewer judge each reason.

## The table of relations

The production owns `evidence.config.ts`. Check it before relying on the starter defaults. A new scaffold sets `requireSatisfied: true` for story, screenplay and code claims. Reinstallation leaves an existing `evidence.config.ts` unchanged.

Use `layers` for what each story layer must cite and `sources` for what code must cite. Files match at any depth under each layer's folder.

- Add entries for custom layers such as storyboards, and remove entries the production does not use.
- Set `exclusion: false` when every item in the cited layer must be cited.
- Narrow `files` for a pilot (for example `["<film>/001-part/**/*.md"]`) and set `stage: "disabled"` on draft layers.
- Add layer checklists under `docs/contracts/story/principles/`, in `common.md` or `<layer>.md`.

A relation stays inactive until both sides have files. After folder changes, compare reported and expected active claim counts.

## Writing a citation

Give the production-relative path, any heading anchor, the reason and a satisfaction marker.

- In Markdown, put the citation in an HTML comment under the dependent heading.
- For code, use the exported declaration's doc comment.

| Citation | Last item |
| --- | --- |
| Inline `@evidence` tag | `(satisfied: true)` or `(satisfied: false)` |
| H2, H3 or H4 evidence section (such as `## @evidence`) or separate evidence file | `- satisfied: true` or `- satisfied: false` on the last nonblank line |

Mark a requirement true only after verifying it in full. For false, name the gap and repair.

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

### Coverage

Keep every heading anchor unique within its file.

- For ordinary layer and code coverage, cite a file or grouped heading to cover all its headings. Prefer one citation per scene file to one per line.
- For checklist contracts (`principles/` or `upstream/`), cite each selected H2 item individually on every host. A file citation cannot satisfy a checklist.
- For an intentionally unused fact, write `@evidenceExclude` with the reason unless `exclusion: false` forbids it. Exclusions and reviews need no satisfaction marker.

## Running the check

Run `pnpm run evidence` when a layer finishes and before handoff. Cite or exclude story files. Keep notes and old drafts outside layer folders.

Repair the text or code an error names. Never add a citation, change a verdict to true or edit the table merely to silence an error.
