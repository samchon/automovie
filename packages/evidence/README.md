# `@automovie/evidence`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/evidence.svg)](https://www.npmjs.com/package/@automovie/evidence) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/evidence.svg)](https://www.npmjs.com/package/@automovie/evidence) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://automovie.dev/docs/)

Work out a film's story and screenplay without losing anything on the way. This package configures [Evidence](https://github.com/wrtnlabs/evidence) to check that settings, treatments, scripts, screenplay and code cite each other, and to name each subject, event or scene that nothing uses.

```ts
import { AutoMovieEvidenceConfig } from "@automovie/evidence";

export default AutoMovieEvidenceConfig.create({
  location: import.meta.dirname,
  engineering: "disabled",
  narrative: {
    mode: "layers",
    layers: [
      { name: "settings" },
      { name: "treatments", cites: [{ layer: "settings" }] },
      { name: "screenplay", cites: [{ layer: "treatments" }] },
    ],
  },
});
```

A layer is a folder under `docs/body`, or any folder you name, with files at any depth. Name as many layers as the film has and state which ones each must cite. The `long` and `short` routes are two ready sets of layers with stages, reviews and answers kept in separate files.

The public declarations use claim and configuration types from `@wrtnlabs/evidence`. Installing this package also installs that dependency. Creating a configuration does not load the external checker or run its parsers.

Checklists are optional for described layers. The integration reads them from `docs/contracts/development` and `docs/contracts/story` in the production. The optional `skills` setting selects an existing external resource root.

See the [API reference](https://automovie.dev/api/modules/_automovie_evidence.html) for configuration options.
