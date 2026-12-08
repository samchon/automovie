# `@automovie/evidence`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/evidence.svg)](https://www.npmjs.com/package/@automovie/evidence) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/evidence.svg)](https://www.npmjs.com/package/@automovie/evidence) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://samchon.github.io/automovie/docs/)

Configures the [Evidence](https://github.com/wrtnlabs/evidence) checks of an AutoMovie production: which screenplay layers, research and code must answer which written questions.

A production made by `npx automovie create` already depends on this package. Its `evidence.config.ts` calls this package, and `pnpm run evidence` runs the checks.

## Example

The `evidence.config.ts` of a production on the short route.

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

The coding agent opens each stage as the production reaches it. Add your own questions with the `claims` option.

## Learn more

Where to see and read more.

- [Evidence](https://samchon.github.io/automovie/docs/screenplay/evidence/): what the checks ask and why
- [API Documents](https://samchon.github.io/automovie/api/modules/_automovie_evidence.html)
