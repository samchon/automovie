# CLI startup and host costs (`scaffold-cli`)

## Hot path

`packages/cli` is CommonJS. Before this campaign `src/bin.ts` imported `AutoMovieCliCommand`, whose `runCliCommand` imported every command runner. Through them `@automovie/engine` (9,053 non-test source modules, 16 MB of source) loaded on every invocation, `--help`, `--version`, `create` and `add` included. `@automovie/render`, `vite`, `playwright-core` and `ffmpeg-static` were already type-only or loaded through `loadProductionDependency`.

In this checkout `pnpm automovie --version` (ttsx, cold transpile cache) did not finish within 120 s on 2026-12-09 under shared load; the run was stopped by user order (no local measurement loops). Published installs run `lib/bin.js`, so the measured comparison is requested from CI.

## Applied (round 1)

| Change | Source | Expected effect |
| --- | --- | --- |
| Per-command `await import()` in `runCliCommand` | Vite 7.3.8 `dist/node/cli.js`: each command action awaits its chunk | `help`, `version`, `create`, `add`, `build`, `candidate` load no engine |
| `module.enableCompileCache()` before the command loads | TypeScript 5.9 `lib/tsc.js` lines 3-5 | Second and later runs reuse V8 code for the engine's modules |

## Remaining causes

- Two engine instances (#5026). Root cause is the dual package hazard, wider than the CLI: `interface` still exports `import -> lib/index.mjs` beside `default -> lib/index.js` (render and viewer resolved to one ES build in 74670dcd0a, ingest in 53be09d1be, engine in c39a0df988); `motions`, `archetypes` and the others ship CommonJS only, so `motions`' `require("@automovie/engine")` takes the CommonJS engine while the production's own `import` takes the ES one. Every production importing both runs two instances (2 x 9,053 modules; `instanceof` breaks across them), CLI or not. The CLI's `loadProductionDependency` (`require`) takes render's ES build since 74670dcd0a. A CLI-only reroute (an `.mts` gateway like `#production-check-entry`) cannot fix the production's own graph, so the CLI is left unchanged. Fix direction, Node's current guidance (nodejs/node#63582; Node package examples, "Shipping ESM for CommonJS consumers"; nodejs/node#54648 for `module-sync`, which Node advises bundlers not to implement): point `default` at `lib/index.mjs` so `import` and `require()` share one ES instance; every admitted Node (`>=22.23.2`) has unflagged require(esm). Filed as a cross-owner request to the package owners (dossier, 2026-12-09).
- Render host: streaming encode and parallel reference decode landed in PR #4972. The cross-frame PBO ring is `render-perf`'s.

## Measurements

`campaign-cli-startup` run 48321956226 (head 199dbcba28, SwiftShader, ubuntu runner):

| production command | wall ms |
| --- | ---: |
| `capture --subject starter --at 1` (one cell) | 35,011 |
| `render` (450 frames) | 180,185 (report 178,601) |

The command table is empty: the job's base side failed (`ERR_UNSUPPORTED_DIR_IMPORT`, workspace `main: src/index.ts`); fix requested from tests-ci, with `AUTOMOVIE_CAPTURE_TIMING=1` for the capture phase breakdown.

## Ingest audio resampling (#5034, 84082353d4)

`resampleProductionAudio` shared filter weights only at an exact doubling; every other rate pair re-interpolated the kernel for each of about 73 taps per output. Replaced by the rational polyphase form (Crochiere and Rabiner 1983 §3.3; SciPy `resample_poly`) with integer position stepping. One local run on 20 s of audio, Node 22, scratchpad copies with a local Bessel I0: 44.1 to 48 kHz 471 -> 98 ms, 48 to 44.1 kHz 483 -> 93 ms, doubling 90 -> 95 ms (noise). Output bit-identical on the sampled pairs (24->48, 44.1->48, 48->44.1, 16->48, 48->16 kHz).

## Draw page served by Vite's dev server (#5039, bf0af0b92f)

Before: each `capture` and `render` ran `vite.build` of the draw page (engine 9,053 modules, CommonJS SDK under `strictRequires`) into a per-run scratch folder, then `vite.preview`, and deleted it. The production's own build of nearly the same graph: 23,391 modules transformed, built in 29.38 s (e2e run 48323457390). One-cell capture: 35,011 ms (cli-startup run 48321956226).

After: `vite.createServer` with `hmr: false`, `watch: null`; dependencies pre-bundled once by esbuild into `node_modules/.cache/automovie/draw/.vite`, reused until the lockfile, patches or configuration change. Vite 7.3.8 `getConfigHash` includes `root`, so the page root is now one folder per kind with per-run entry files; `inspect` gains the same reuse. Verified 2026-12-10 (distrust pass): `getConfigHash` in vite 7 (`packages/vite/src/node/optimizer/index.ts`) hashes `mode`/`define`, `root`, `resolve`, `assetsInclude`, plugin names and `optimizeDeps.{include,exclude,esbuildOptions}` — not `entries` — so the per-run entry names do not bust the cache; the frame-transport plugin's name is constant across runs. The before-numbers match the run logs: capture started 14:53:07 and drew its cell 14:53:39.8 in 48321956226 (35,011 ms consistent), render 14:53:41.7 to 14:56:40.3 (178.6 s elapsed consistent), and 48323457390 prints "23391 modules transformed" and "built in 29.38s". Delta pending the next `campaign-cli-startup` run (head bf0af0b92f or later). Run 48335047627 (head b1e417c0d2) measured nothing: `Build head` failed in `packages/archetypes` (motion-visual: `addChainHinges.ts` evidence/singular, duplicate imports in `createFish.ts` and `createSnake.ts`), so the capture and render steps were skipped. Ingest's new ES build ran in that log: rolldown 39.6 s, almost all `ttsc-unplugin` transform, as in the other dual packages.

## Ingest ES build (#5040, 01728717a0; `default` flip 53be09d1be)

Render's ES build imports `@automovie/ingest` (dialogue admission and mixing, font decoding, WAVE identity). Ingest published CommonJS only, so its `require` of `@automovie/interface` and `@automovie/engine` took their CommonJS builds beside render's ES imports: two instances of each in Node, and in the draw page's esbuild pre-bundle, whose `require` resolution takes the `require` condition (`default`). Ingest now runs `config/rolldown.config.ts`; since 53be09d1be its `default` condition names `lib/index.mjs` with no separate `import` condition, as render and viewer's 74670dcd0a does. The remaining duplication (CommonJS-only `motions`, `archetypes`, `human`, `recovery`, and `interface`'s `default` target) stays with #5026's owners.

## Handoff: unmeasured at close-out (2026-12-10)

Measured: the before-numbers in the sections above and one local resampling run. Unmeasured or unverified:

- CLI startup delta (71b264b2fd lazy command loads and compile cache): never measured. Local measurement loops are banned by user order; the one cold ttsx `--version` attempt did not finish in 120 s, and published installs run `lib/bin.js`, so the comparison must come from CI once tests-ci fixes the base side (Measurements).
- Draw-page dev server delta (bf0af0b92f, #5039): pending a green `campaign-cli-startup` run at head bf0af0b92f or later.
- Audio resampling (84082353d4, #5034): no CI timing; the numbers above are one local run.
- ES-build dedup (74670dcd0a, 53be09d1be, engine's c39a0df988): no timing measurement. In the next green capture or render log, check the `[THREE_CJS_DEPRECATED] require("three")` warning is gone and the packed ingest holds `lib/index.mjs` (the dossier's open #5040 verification). `interface`'s `default` flip and the CommonJS-only SDK packages' ES builds stay with #5026's owners, batched with one lockfile regeneration.
- 53be09d1be type-check: the ttsc watch rebuild started 01:43:52 +0900 as close-out began and had logged no error at this writing; confirmation belongs to CI.
