# @automovie/evidence

Builds the configuration with which `@wrtnlabs/evidence` checks an AutoMovie production's source, tests and story documents against their checklists. A production made by `automovie create` already has `evidence.config.ts` and runs it with `pnpm run evidence`.

## Configure

Export the result of `AutoMovieEvidenceConfig.create` from `evidence.config.ts`. Engineering checks of source and tests always apply. The other options add checks.

| Option | Use |
| --- | --- |
| `location` | Absolute production directory, such as `import.meta.dirname` |
| `skills` | Path to the workspace root's skills, for a workspace member |
| `narrative` | The `short` or `long` story route, or `none` |
| `development` | Stages `entities`, `behaviors`, `composition` and `catalog` |
| `research` | Checks of studies under `docs/research/` |
| `claims` | Your own Evidence claims, added after AutoMovie's |

Use `narrative: { mode: "none" }` for a screenplay without story passes. Add `screenplay: "fixed"` within it to preserve supplied scene files and check scene-file coverage without new headings.

```ts
import { AutoMovieEvidenceConfig } from "@automovie/evidence";

export default AutoMovieEvidenceConfig.create({
  location: import.meta.dirname,
  narrative: {
    mode: "short",
    construction: { brief: "evidence", screenplay: "evidence" },
  },
  development: { entities: "evidence", composition: "evidence" },
});
```

Each stage is `"disabled"`, `"evidence"`, or `"complete"` (an accepted pass whose checks stay inactive like `"disabled"`). The installed `.agents/skills/evidence/configuration.md` says when to open and complete each stage.
