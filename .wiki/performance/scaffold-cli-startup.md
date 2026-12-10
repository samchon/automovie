# CLI startup and host costs (`scaffold-cli`)

## Hot path

`packages/cli` is CommonJS. Before this campaign `src/bin.ts` imported `AutoMovieCliCommand`, whose `runCliCommand` imported every command runner. Through them `@automovie/engine` (9,053 non-test source modules, 16 MB of source) loaded on every invocation, `--help`, `--version`, `create` and `add` included. `@automovie/render`, `vite`, `playwright-core` and `ffmpeg-static` were already type-only or loaded through `loadProductionDependency`.

Published installs run `lib/bin.js`; local measurement loops are banned by user order, so every delta comes from the campaign CI job `campaign-cli-startup`.

## Applied

| Change | Source | Commit, issue | Effect |
| --- | --- | --- | --- |
| Per-command `await import()` in `runCliCommand` | Vite 7.3.8 `dist/node/cli.js`: each command action awaits its chunk | 71b264b2fd, #5019 | `help`, `version`, `create`, `add`, `build`, `candidate` load no engine; measured below |
| `module.enableCompileCache()` before the command loads | TypeScript 5.9 `lib/tsc.js` lines 3-5 | 71b264b2fd, #5019 | Second and later runs reuse V8 code for the engine's modules |
| Draw page served by `vite.createServer` (HMR and watch off), one root per page kind, dependencies pre-bundled once into `node_modules/.cache/automovie/draw/.vite` | Vite dependency pre-bundling; `getConfigHash` hashes `root`, `resolve`, plugin names and `optimizeDeps`, not `entries` | bf0af0b92f, 8c08d7051a, #5039 | One-cell capture 35,011 -> 9,067 ms; measured below. On a cold cache in the repository, where render's `#three-addon/*` imports reach `three/examples/jsm` past the scanner, the first page rebundled after loading and answered 504 (`campaign-capture` 48370042192, `gallery`). 8c08d7051a settles the bundles before the page loads, and a local cold-cache `gallery` capture drew 10 of 10 cells (2026-12-10 10:00-10:03) |
| `default` names `lib/index.mjs` in every dual package | nodejs/node#63582 | render, viewer 74670dcd0a; ingest 01728717a0, 53be09d1be (#5040); engine c39a0df988; interface 94fcfc46c0 (#5026); Node range `>=22.23.2` on interface and ingest 828323cba3 | `import` and `require()` share one ES instance; the CommonJS render that required three's CommonJS build (`[THREE_CJS_DEPRECATED]`) is gone |
| One rational polyphase table for every resample rate pair | Crochiere and Rabiner 1983 §3.3; SciPy `resample_poly` | 84082353d4, #5034 | One local run on 20 s of audio: 44.1 to 48 kHz 471 -> 98 ms, 48 to 44.1 kHz 483 -> 93 ms; output bit-identical on the sampled pairs |
| The shared ES build lets Rolldown strip the TypeScript, with no `ttsc()` pass | `@ttsc/unplugin` 0.39.5 README ("Rolldown strips the types itself"); `transformTtsc` replays the whole project's proofs per file | ec56e95302, #5063 | `pnpm run build` 45.5 min -> 694 s on CI (`build` 48434398943); each Rolldown step under 2 s; table below |
| ES builds of `motions`, `archetypes` and `recovery`, so a production's Vite build stops running Rollup's CommonJS plugin over them | Vite 7.3.8 `build.commonjsOptions` applies `@rollup/plugin-commonjs` to every CommonJS dependency | tests-ci e282a8d1f0, #5058 | The e2e production's `automovie build`: 23,391 modules in 29.38 s -> 16,033 modules in 24.58 s (`e2e` 48434399122 on 1a50d7719b) |

## Workspace build cost (#5063)

`pnpm run build` took 45.5 minutes in `e2e` run 48370041917 (983fa57fc1, 18:56:36 to 19:42:02 UTC). Rolldown reported its `ttsc-unplugin transform` callbacks as 100% of each ES build:

| Package | Files | Rolldown step |
| --- | ---: | ---: |
| engine | 8,704 | 1,144 s |
| interface | 4,594 | 556 s |
| render | 1,982 | 292 s |
| viewer | 124 | 67 s |
| ingest | 81 | 55 s |

The per-file cost grows with the project (ingest 0.68 s per file, interface 0.12 s), because `transformTtsc` compiles the project once and then replays its source, project and dependency proofs for every file Rolldown requests. The pass changed no output: no package declares a ttsc transform plugin, `@ttsc/lint` only checks, and `transformTtsc` returns `undefined` for source it leaves unchanged. #5058's ES builds of `motions` (11,693 files), `archetypes` (4,789) and `recovery` (291) would have paid the same step, `motions` alone about 34 minutes if the engine's cost scales with the square of the file count.

After ec56e95302 and tests-ci's e282a8d1f0 (which removed `@ttsc/unplugin` and added the three ES builds), `build` run 48434398943 on 1a50d7719b ran `pnpm run build` in 694 s, against 45.5 minutes, with eight ES builds instead of five. Rolldown's own times:

| Package | Before (983fa57fc1) | After (1a50d7719b) |
| --- | ---: | ---: |
| engine | 1,144 s | 1.58 s |
| interface | 556 s | 382.61 ms |
| render | 292 s | 359.39 ms |
| viewer | 67 s | 33.14 ms |
| ingest | 55 s | 150.83 ms |
| recovery | none | 107.80 ms |
| archetypes | none | 1.25 s |
| motions | none | 1.99 s |

## Measurements

`campaign-cli-startup` run 48370041880 (head 983fa57fc1, SwiftShader, ubuntu runner), the first complete run. The installed CLI's medians, merge base against head:

| Command | Cold base | Cold head | Warm base | Warm head |
| --- | ---: | ---: | ---: | ---: |
| `--version` | 1,511.9 ms | 63.2 ms | 858.2 ms | 50.5 ms |
| `--help` | 1,515.1 ms | 66.3 ms | 857.2 ms | 50.4 ms |
| `create` | 1,536.5 ms | 94.5 ms | 871.4 ms | 79.9 ms |

In the generated production, `capture --subject starter --at 1` took 9,067 ms wall (35,011 ms before #5039, run 48321956226 on 199dbcba28). Its phases (`AUTOMOVIE_CAPTURE_TIMING=1`): command load 482 ms, Vite server 50 ms, Chromium launch 362 ms, page navigation 5,419 ms (the first navigation pre-bundles the page's dependencies), one beauty draw 441 ms. `render` of 450 frames took 151,408 ms wall (180,185 ms before), 333 ms per frame; its draw loop is render-perf's #4982.

Run 48434399042 on 1a50d7719b (after the ES builds of #5058 and #5063) measured the same commands:

| Command | Cold base | Cold head | Warm base | Warm head |
| --- | ---: | ---: | ---: | ---: |
| `--version` | 1,857.0 ms | 58.4 ms | 938.0 ms | 45.5 ms |
| `--help` | 1,863.4 ms | 57.9 ms | 950.8 ms | 45.4 ms |
| `create` | 1,889.0 ms | 85.7 ms | 955.6 ms | 72.0 ms |

`capture --subject starter --at 1` took 7,458 ms wall: command load 465 ms, Vite server 39 ms, Chromium launch 1,391 ms, page navigation 2,797 ms and one beauty draw 324 ms. `render` of 450 frames took 123,036 ms wall (121,431 ms of progress, 270 ms per frame). The production's `pnpm run dev` page reached its `#root canvas` 4,610 ms after the dev server started, which was ready in 130 ms.

The same run held #5026's acceptance: under `NODE_DEBUG=module`, `automovie test` loaded the engine's `lib/index.mjs` (2 lines) and no `lib/index.js`. Interface appears in neither form: no `require()` reached it, and `NODE_DEBUG=module` traces only the CommonJS loader (the engine's `.mjs` shows because the CommonJS CLI requires it), so whatever imported interface did so through the ES loader. No CommonJS copy of either package loaded.

The production's own `automovie build` in that run's `e2e` (48370041917): 23,346 modules transformed, built in 28.51 s; 23,391 modules in 29.38 s on e2e run 48323457390 before. After tests-ci's e282a8d1f0 gave `motions`, `archetypes` and `recovery` ES builds (#5058), `e2e` 48434399122 on 1a50d7719b transformed 16,033 modules and built in 24.58 s: 7,358 fewer modules (31 %) and 4.8 s (16 %) less. Master's last `e2e` (47877262949, ee3ae020d0) built 22,564 modules in 33.73 s. That run failed after the build, in `test_sdk_motion_compose` (#5018, motion-core's foot-slip verdict).

## Open

- #5058: `human` is excluded and stays CommonJS, so a production's build keeps `strictRequires` for it. The issue closes once `build` and `e2e` pass on one head.
- #4982 host side: the CLI's frame transport (`internal/page/createFrameTransport.ts`) stores each upload under its transfer id until `take` or `discard`, and render's `drawSessionCall` names each id `<session>-<sequence>`, so overlapping uploads of frames N and N+1 need no host change. Both ends of the per-frame protocol are render's.
