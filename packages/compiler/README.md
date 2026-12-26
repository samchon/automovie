# `@automovie/compiler`

`AutoMovieCompiler` is the executable SDK. A session holds declarations and tracks which inputs each query reads. Use one session across edits to reuse calculations whose inputs have not changed.

## Compile a staging

The [greeting example](https://github.com/samchon/automovie/blob/master/packages/cli/scaffold/production/src/examples/greetingBeat.ts) returns the declarations of two people and a staging that refers to them. The following function accepts that pair.

```ts
import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieDeclaration, IAutoMovieStaging } from "@automovie/interface";

export function compileScene(
  declarations: readonly IAutoMovieDeclaration[],
  staging: IAutoMovieStaging,
) {
  const compiler = new AutoMovieCompiler();
  try {
    const edit = compiler.replace(declarations);
    if (!edit.success) return edit;
    return compiler.staging.compile({ staging });
  } finally {
    compiler.close();
  }
}
```

Check `success`, `errors` on failure and any `warnings`. A failed staging can still carry a motion and a report. `AutoMovieCompiler.audit` reads the compilation results and distinguishes passed, failed and unverified checks.

## Choose a query

| Session property | What to request |
| --- | --- |
| `model` | Compile a declaration or request a specific product such as a scene or joint table |
| `environment` | Resolve placements, anchors, support surfaces and routes |
| `staging` | Compile motion and its report, or request motion alone |
| `motion` | Sample physical effects and inspect measurements of the displayed motion |
| `film` | Prepare a sequence, schedule pictures and sound, check takes and plan delivery |

The session installs a query family on first use. Its database records dependencies as queries run. If an edit changes which inputs a query reads but leaves its answer and findings equal, callers can reuse their results. Later edits follow the new dependencies.

Use `pin()` to retain a revision while editing. Release the pin when the reader no longer needs it. `AutoMovieCompiler.createSharedStore` creates a bounded store for invariant results that sessions can share. The caller owns the store and closes it after use.

The [package root](src/index.ts) exports the session, family classes, services and session types. [Interface](https://github.com/samchon/automovie/blob/master/packages/interface/README.md) defines the shared contracts. [Kinematics](https://github.com/samchon/automovie/blob/master/packages/kinematics/README.md) computes the motion, and [film](https://github.com/samchon/automovie/blob/master/packages/film/README.md) places it in the edit.
