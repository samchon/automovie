# `@automovie/evidence`

Configure citation checks across a production's story documents, screenplay and TypeScript. For example, a production can require each scene in code to cite the screenplay file it stages. A missing citation is a checkable omission. Whether the scene conveys the intended story still requires a reader.

## Describe the story

In `evidence.config.ts`, name each layer and the layers it cites. This example checks a short production with a brief and a screenplay.

```ts
import { AutoMovieEvidenceConfig } from "@automovie/evidence";

export default AutoMovieEvidenceConfig.create({
  location: import.meta.dirname,
  engineering: "disabled",
  narrative: {
    mode: "layers",
    layers: [
      { name: "brief" },
      { name: "screenplay", cites: [{ layer: "brief" }] },
    ],
  },
});
```

By default each layer maps to a folder under `docs/body`. The [scaffold configuration](https://github.com/samchon/automovie/blob/master/packages/cli/scaffold/production/evidence.config.ts) also defines development sources, including scene and entity files. Use `development.sources` to describe how code cites the story.

`AutoMovieEvidenceConfig.create` assembles the configuration. Run `pnpm run evidence` in a scaffolded production to invoke `@wrtnlabs/evidence`. The [package exports](src/index.ts) include types for layers, citations, source selection, narrative scope and production stages.
