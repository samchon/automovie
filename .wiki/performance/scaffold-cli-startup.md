# CLI startup and host costs (`scaffold-cli`)

## Hot path

`packages/cli` is CommonJS. Before this campaign `src/bin.ts` imported `AutoMovieCliCommand`, whose `runCliCommand` imported every command runner. Through them `@automovie/engine` (9,053 non-test source modules, 16 MB of source) loaded on every invocation, `--help`, `--version`, `create` and `add` included. `@automovie/render`, `vite`, `playwright-core` and `ffmpeg-static` were already type-only or loaded through `loadProductionDependency`.

Published installs run `lib/bin.js`; local measurement loops are banned by user order, so every delta comes from the campaign CI job `campaign-cli-startup`.

## Applied

| Change | Source | Commit, issue | Effect |
| --- | --- | --- | --- |
| Per-command `await import()` in `runCliCommand` | Vite 7.3.8 `dist/node/cli.js`: each command action awaits its chunk | 71b264b2fd, #5019 | `help`, `version`, `create`, `add`, `build`, `candidate` load no engine; measured below |
| `module.enableCompileCache()` before the command loads | TypeScript 5.9 `lib/tsc.js` lines 3-5 | 71b264b2fd, #5019 | Second and later runs reuse V8 code for the engine's modules |
| Draw page served by `vite.createServer` (HMR and watch off), one root per page kind, dependencies pre-bundled once into `node_modules/.cache/automovie/draw/.vite` | Vite dependency pre-bundling; `getConfigHash` hashes `root`, `resolve`, plugin names and `optimizeDeps`, not `entries` | bf0af0b92f, #5039 | One-cell capture 35,011 -> 9,067 ms; measured below |
| `default` names `lib/index.mjs` in every dual package | nodejs/node#63582 | render, viewer 74670dcd0a; ingest 01728717a0, 53be09d1be (#5040); engine c39a0df988; interface 94fcfc46c0 (#5026); Node range `>=22.23.2` on interface and ingest 828323cba3 | `import` and `require()` share one ES instance; the CommonJS render that required three's CommonJS build (`[THREE_CJS_DEPRECATED]`) is gone |
| One rational polyphase table for every resample rate pair | Crochiere and Rabiner 1983 §3.3; SciPy `resample_poly` | 84082353d4, #5034 | One local run on 20 s of audio: 44.1 to 48 kHz 471 -> 98 ms, 48 to 44.1 kHz 483 -> 93 ms; output bit-identical on the sampled pairs |
| The shared ES build lets Rolldown strip the TypeScript, with no `ttsc()` pass | `@ttsc/unplugin` 0.39.5 README ("Rolldown strips the types itself"); `transformTtsc` replays the whole project's proofs per file | ec56e95302, #5063 | ingest 80 modules 55.1 s (CI, with the pass) -> 5.23 s (local, without); CI after-numbers pending |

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

## Measurements

`campaign-cli-startup` run 48370041880 (head 983fa57fc1, SwiftShader, ubuntu runner), the first complete run. The installed CLI's medians, merge base against head:

| Command | Cold base | Cold head | Warm base | Warm head |
| --- | ---: | ---: | ---: | ---: |
| `--version` | 1,511.9 ms | 63.2 ms | 858.2 ms | 50.5 ms |
| `--help` | 1,515.1 ms | 66.3 ms | 857.2 ms | 50.4 ms |
| `create` | 1,536.5 ms | 94.5 ms | 871.4 ms | 79.9 ms |

In the generated production, `capture --subject starter --at 1` took 9,067 ms wall (35,011 ms before #5039, run 48321956226 on 199dbcba28). Its phases (`AUTOMOVIE_CAPTURE_TIMING=1`): command load 482 ms, Vite server 50 ms, Chromium launch 362 ms, page navigation 5,419 ms (the first navigation pre-bundles the page's dependencies), one beauty draw 441 ms. `render` of 450 frames took 151,408 ms wall (180,185 ms before), 333 ms per frame; its draw loop is render-perf's #4982.

The production's own `automovie build` in that run's `e2e` (48370041917): 23,346 modules transformed, built in 28.51 s; 23,391 modules in 29.38 s on e2e run 48323457390 before. #5058 records the change once `motions`, `archetypes` and `recovery` ship ES builds.

## Open

- #5058: `motions`, `archetypes` and `recovery` still publish CommonJS only, so a production's `automovie build` runs Rollup's CommonJS plugin with `strictRequires` over them. tests-ci lands their ES builds in one lockfile commit (dossier cross-owner request). `human` is excluded and stays CommonJS, so `strictRequires` stays.
- #5026 acceptance: `campaign-cli-startup` (tests-ci 09a4248a00) runs `automovie test` under `NODE_DEBUG=module` and counts the engine and interface builds it loads (`module-builds.md`); expected: `lib/index.mjs` only. The same commit times the production's `pnpm run dev` page to its `#root canvas` (`preview.log`). No run on a head containing 09a4248a00 has completed: 48380464961 (6cbf03ce90) stopped at its build step, and PR #5016 has run no `pull_request` workflow since master moved (dossier, 07:56).
- #4982 host side: the CLI's frame transport (`internal/page/createFrameTransport.ts`) stores each upload under its transfer id until `take` or `discard`, and render's `drawSessionCall` names each id `<session>-<sequence>`, so overlapping uploads of frames N and N+1 need no host change. Both ends of the per-frame protocol are render's.
