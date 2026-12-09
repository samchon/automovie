# CLI startup and host costs (`scaffold-cli`)

## Hot path

`packages/cli` is CommonJS. Before this campaign `src/bin.ts` imported `AutoMovieCliCommand`, whose `runCliCommand` imported every command runner. Through them `@automovie/engine` (9,053 non-test source modules, 16 MB of source) loaded on every invocation, `--help`, `--version`, `create` and `add` included. `@automovie/render`, `vite`, `playwright-core` and `ffmpeg-static` were already type-only or loaded through `loadProductionDependency`.

Published installs run `lib/bin.js`; local measurement loops are banned by user order, so every delta comes from the campaign CI job `campaign-cli-startup`.

## Applied

| Change | Source | Commit, issue | Expected effect |
| --- | --- | --- | --- |
| Per-command `await import()` in `runCliCommand` | Vite 7.3.8 `dist/node/cli.js`: each command action awaits its chunk | 71b264b2fd, #5019 | `help`, `version`, `create`, `add`, `build`, `candidate` load no engine |
| `module.enableCompileCache()` before the command loads | TypeScript 5.9 `lib/tsc.js` lines 3-5 | 71b264b2fd, #5019 | Second and later runs reuse V8 code for the engine's modules |
| Draw page served by `vite.createServer` (HMR and watch off), one root per page kind, dependencies pre-bundled once into `node_modules/.cache/automovie/draw/.vite` | Vite dependency pre-bundling; `getConfigHash` hashes `root`, `resolve`, plugin names and `optimizeDeps`, not `entries` | bf0af0b92f, #5039 | `capture` and `render` stop running a full `vite build` of the draw page per run |
| `default` names `lib/index.mjs` in every dual package | nodejs/node#63582 | render, viewer 74670dcd0a; ingest 01728717a0, 53be09d1be (#5040); engine c39a0df988; interface 94fcfc46c0 (#5026); Node range `>=22.23.2` on interface and ingest 828323cba3 | `import` and `require()` share one ES instance; the CommonJS render that required three's CommonJS build (`[THREE_CJS_DEPRECATED]`) is gone |
| One rational polyphase table for every resample rate pair | Crochiere and Rabiner 1983 §3.3; SciPy `resample_poly` | 84082353d4, #5034 | One local run on 20 s of audio: 44.1 to 48 kHz 471 -> 98 ms, 48 to 44.1 kHz 483 -> 93 ms; output bit-identical on the sampled pairs |

## Open

- #5058: `motions`, `archetypes` and `recovery` still publish CommonJS only, so a production's `automovie build` runs Rollup's CommonJS plugin with `strictRequires` over them. Their ES builds land in one tests-ci lockfile commit (dossier cross-owner request). `human` is excluded and stays CommonJS, so `strictRequires` stays.
- #5026 acceptance: `campaign-cli-startup` (tests-ci 09a4248a00) runs `automovie test` under `NODE_DEBUG=module` and counts the engine and interface builds it loads (`module-builds.md`); expected: `lib/index.mjs` only. The same commit times the production's `pnpm run dev` page to its `#root canvas` (`preview.log`).
- #4982 host side: the CLI's frame transport (`internal/page/createFrameTransport.ts`) stores each upload under its transfer id until `take` or `discard`, and render's `drawSessionCall` names each id `<session>-<sequence>`, so overlapping uploads of frames N and N+1 need no host change. Both ends of the per-frame protocol are render's: `drawSessionCall` awaits one `page.evaluate` per frame, and the page's `draw` comes from `AutoMovieRenderDraw.installAutoMovieDraw`.

## Measurements

Before, `campaign-cli-startup` run 48321956226 (head 199dbcba28, SwiftShader, ubuntu runner): one-cell `capture --subject starter --at 1` 35,011 ms wall time (log: started 14:53:07, drew its cell 14:53:39.8); `render` of 450 frames 180,185 ms wall, 178,601 ms reported. The production's own `automovie build` in e2e run 48323457390: 23,391 modules transformed, built in 29.38 s.

The command table (`--version`, `--help`, `create`, base against head, cold and warm) has never filled: the base side ran the workspace CLI, whose `main: src/index.ts` Node refused (`ERR_UNSUPPORTED_DIR_IMPORT`). tests-ci's 407ec04227 installs each side's CLI from its packed packages and keeps `AUTOMOVIE_CAPTURE_TIMING=1` phase lines in the artifact. Every later run up to 006b88142e was cancelled by the next push or stopped at `Build head` on an archetypes compile error (43d7fd2d42, fixed by d32d4c1691); after-numbers are pending the first complete run.
