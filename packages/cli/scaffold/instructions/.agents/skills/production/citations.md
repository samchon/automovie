# Citations

<!-- @reference `@wrtnlabs/evidence` 0.12.1, README sections 1.3, 3.1, 3.3 and 4: claims, coverage, states and configuration. The starter's `evidence.config.ts` was run with that version on a film with parts and episodes and on a short. -->

A citation check finds a subject no event uses, an event no scene plays and a screenplay scene no code stages. It proves that a citation exists. A reader judges whether its reason is true.

## The table of relations

`evidence.config.ts` belongs to the production. Each claim in it names the files that cite and the files they must cite.

- Write folders as patterns. `**` covers any depth, so a scene is found below a film, a part and an episode alike.
- A new subject folder under `docs/body/settings/` or `docs/body/brief/` needs no change.
- Add a claim for a layer the starter does not know, such as a storyboard.
- Narrow a pattern to check a pilot, for example to `docs/body/screenplay/<film>/001-part/**/*.md`.
- Delete a claim whose relation the production does not keep.

A production whose `evidence.config.ts` calls `AutoMovieEvidenceConfig.create` from `@automovie/evidence` keeps that call. Its `claims` option takes further relations. Writing an own table instead is a choice, never a step an update needs.

A claim whose citing files do not exist is inactive and reports nothing. After changing folders or patterns, compare the active claims the report counts with those you expect.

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
- When a fact deliberately has no use, write `@evidenceExclude` with the reason instead.
- Give each anchor a text that no other heading of its file produces, or the citation is ambiguous.

## Running the check

Run `pnpm run evidence` when a layer is complete and before handoff. Repair the text or the code that an error names. Never add a citation or change the table only to silence one.
