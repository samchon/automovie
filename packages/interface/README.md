# `@automovie/interface`

This type-only package defines the declarations that productions write and the records that AutoMovie packages exchange. Use `import type` for its [public exports](src/index.ts). The [compiler](https://github.com/samchon/automovie/blob/master/packages/compiler/README.md) provides the runtime operations.

## Describe a beat

```ts
import type { IAutoMovieScript } from "@automovie/interface";

export const script: IAutoMovieScript = {
  logline: "A courier crosses the square before the rain.",
  theme: "haste",
  beats: [
    {
      id: "cross",
      name: "The crossing",
      summary: "The courier runs across the square.",
      durationHint: 4,
    },
  ],
};
```

The beat ID connects the script to the shot. The duration hint is an estimate in seconds. The [staging](src/staging/IAutoMovieStaging.ts) identifies the bodies and states what they do. The edit determines what the audience sees and for how long.

## Read a result

[`IAutoMovieResult`](src/errors/IAutoMovieResult.ts) uses `success` to distinguish the branches. Both can carry warnings. On failure, inspect `errors` before using `value`. The operation's fallback type tells you whether a partial result can be present.

The [compiler contracts](src/compiler/index.ts) describe the operations and prepared readers. A reader's `read` method evaluates one request. Its `batch` method returns the corresponding answers in request order.
