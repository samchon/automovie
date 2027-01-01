# `@automovie/host`

This package runs production commands in Node. It serves pages, controls browser and encoder processes, and writes files. The [compiler](https://github.com/samchon/automovie/blob/master/packages/compiler/README.md) decides which results to reuse and whether a delivery meets its requirements. [Render](https://github.com/samchon/automovie/blob/master/packages/render/README.md) draws the frames.

The [launcher](https://github.com/samchon/automovie/blob/master/packages/cli/README.md) resolves `@automovie/host` from the production directory and calls its `run` export. Run `pnpm exec automovie --help` there for the options supported by the installed host.

## Production commands

| Command | Use |
| --- | --- |
| `doctor`, `inspect` | Check subject preparation in Node or serve an inspector page |
| `capture`, `render` | Save stills and contact sheets or encode a video with its report |
| `check`, `test` | Run declared production checks or exported test functions |
| `motion-take`, `physics` | Save, open or branch a take, or precompute a simulation archive |
| `review`, `candidate` | Record playback, annotate a video or track delivery candidates |
| `export` | Preview or write a portable asset or cut |
| `build`, `cache` | Bundle the production page or manage retained results |

New productions include the host. For an older production, install `@automovie/host` as a development dependency at the production's SDK version. The [manifest](package.json) lists optional peers. For example, drawing a subject needs `@automovie/render`, Vite and Playwright Core, while portable export needs `@automovie/exchange`.

## Preview and write a GLB

Save the [export module](https://github.com/samchon/automovie/blob/master/packages/exchange/docs/export.md#run-the-production-command) as `model.ts` in the production. The host executes it in Node. Use a trusted module.

```powershell
pnpm exec automovie export --module model.ts --strict --preview
pnpm exec automovie export --module model.ts --format glb --out figure --report audit.json
```

Preview prints the report without writing the delivery. The strict preview refuses conversion losses. Review the report before writing to a new directory under an existing parent. The second command uses the loss policy in the module.

## Node API

The [package root](src/index.ts) exports typed operations including `AutoMovieHostInspect`, `AutoMovieHostCapture` and `AutoMovieHostRender`. Use `AutoMovieHostCaptureSession.open` to share a browser across captures. Await `close()` when finished to release the browser, server and built page.
