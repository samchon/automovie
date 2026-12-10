# Scaffold and CLI completeness audit

Owner: `scaffold-cli`. Scope: `packages/template/**`, `packages/cli/**`. Started 2026-12-09.

## Can a production approximate any filmable subject

Each row names the route the shipped instructions give a production, and what the product supplies behind it.

| Subject | Shipped route | Product capability | Verdict |
| --- | --- | --- | --- |
| Person | `development/entities.md#people`: polygon man | `@automovie/human`, `@automovie/motions` human laws | covered |
| Provided object | `entities.md#objects`: archetype from facts and seed | `@automovie/archetypes`: about 450 archetype modules over animals (equine-heavy), architecture, furniture, gym, music, nature, props, sport, vehicles, weapons | covered |
| Object without archetype | `entities.md#objects`, `3d-modeling/coarse-forms.md` | coarse form; crafting, diffusion, sources for detail | covered |
| Creature or craft without archetype | `entities.md#everything-else` → `motion/laws/declaring.md` | `@automovie/motions` laws take any `IAutoMovieEntity<Link>`: Quadruped, Bird, Flock (birds, school, swarm), Fish, Snake, Squid, Jellyfish, Crab, Frog, Invertebrate, Vehicle, Aircraft, Rotorcraft, Spacecraft, Sail, Rail, Traffic | gap closed: the shipped text named no law; now names them |
| Fog, haze | `entities.md#atmosphere-effects-and-cloth` | `IAutoMovieStage.fog`, `fogVisibility`, `medium` | gap closed: unmentioned before |
| Smoke, dust, mist, spray, rain, snow, sparks, debris | same | `IAutoMovieEffectRecipe` (fog, smoke, dust, spray; ballistic gravity, floor, stains) → `AutoMovieEngineEffect.materializeCompiledEffects` → declared per shot in `IAutoMovieRenderFilmProduction.shotEffects`, which the film host builds, samples and hides (render-perf's b861043771, #5027) | covered: b519688ee3 routes the shipped text to it |
| Water surface | same | `AutoMovieMotionWave`; pool water archetype | gap closed in instructions |
| Simulated water in a building's pool, basin or channel | same | `IAutoMovieFluidDomain` and `IAutoMovieWaterFeature` admitted by `AutoMovieEngineFluid.validateWaterFeatures`, declared in the same `shotEffects` | covered by the same b519688ee3 |
| Cloth, flag, sail | same | `AutoMovieMotionCloth`, `AutoMovieMotionSail`; `AutoMovieEngineSoftBody` under physical feedback | gap closed in instructions |
| Plants in wind; a leaf or sheet of paper blown | same | `AutoMovieMotionProp.vegetationPose`, `vegetationSiblingPose`, `flutterInWind` on one `IAutoMovieWind` per shot | gap closed: fc6a6c9a8b names them (the text named no wind before) |
| Breaking object | same | `AutoMovieArchetypeFracture`, `AutoMovieEngineConvexFracture` | gap closed in instructions |
| Fire | `entities.md#flames-screens-and-lettering` | flame cue bound to its practical light | covered |
| Explosion | `entities.md#atmosphere-effects-and-cloth`: compose | flame cue + smoke and debris recipes + fracture | covered by composition |
| Screens, text, signs | `entities.md#flames-screens-and-lettering` | surface graphics, font sources | covered |
| Crowds | `entities.md#people` group capability | formations, instance sets | covered |
| Unstaged subject in a diffusion hint | `3d-modeling/SKILL.md#default-form` | generation prompt | covered |

#5028 (motion-visual) added bird, snake, fish, aircraft, helicopter, bee, daisy, bunchgrass and boxwood archetypes, so these subjects take the "Provided object" route; a kind with no archetype still takes a coarse form plus the law of its kind.

## Defects found and fixed in this round

Issues, filed 2026-12-09: #5019 lazy commands and compile cache (71b264b2fd); #5020 aggregated errors and #5021 command help (f92434713a); #5022 compatibility forms (30bce9e5a5, `instanceSets` open); #5023 one-pass note stripping and #5024 production `.gitignore` (30bce9e5a5); #5025 shipped routing to effects and entity laws (48b19d33e8; film-host effects and water b519688ee3); #5026 engine loaded twice (every dual package flipped, `interface` in 94fcfc46c0; acceptance pending). OSS sources: `.wiki/oss/scaffold-cli.md`.

| Defect | Cause | Fix |
| --- | --- | --- |
| Every CLI command, `--help` included, loaded the whole engine (9,053 source modules) and every host | `runCliCommand` imported every command runner statically into the CommonJS entry | Load each command's modules when it runs, as Vite 7.3.8 `dist/node/cli.js` does (`await import("./chunks/server.js")` inside the action) |
| Each CLI run recompiled every SDK module | No V8 code cache | `module.enableCompileCache()` in `bin.ts` before any command loads, as TypeScript 5.9 `lib/tsc.js` lines 3-5 do |
| A failed render printed only the wrapper of an `AggregateError` and dropped the reasons (publish failure, close failure) | `describeCliError` walked `cause` only | List `AggregateError.errors` under their holder with their own causes |
| `automovie <command> --help` failed as an unknown option or an argument error | Help was read only as the first token | A help flag alone after a known command prints the usage |
| `AutoMovieTemplateScaffold.renderWorkspace` accepted an untagged request and a bare kind string; `AutoMovieCliReview.reviewFile` accepted untagged options | Kept compatibility forms, which the convention forbids since AutoMovie is unreleased | Removed `IAutoMovieTemplateWorkspaceRequest.ILegacy`, the bare string, `Mode`; removed `AutoMovieCliReviewTypes.ILegacyFileOptions` and `readReviewFileOperation` |
| `removeMarkdownReferences` protected fenced notes by swapping them for NUL tokens and restoring them with one string replace per note | Regex over the whole text could not see fences | One pass over the lines with CommonMark fence tracking |
| A production's `.gitignore` listed `.wiki/`, this repository's campaign store, and Python caches no shipped workflow makes | Copied from the repository | Removed |
| `create` assembled every scaffold file before refusing a non-empty target | Order | Refuse first |

## Decisions

- `--force` keeps stale shipped instruction files that a newer scaffold no longer ships. Pruning `.agents/**` could delete skills a production wrote under the shipped `prompting` skill; left as is.
- Per-call-site `await import("@automovie/engine")` in `review` and `capture --retained` stay: `review --url` needs no engine, so the deferral is real, not a compensation.
- `check` judges a retained still only by its row's `fileSha256`. render-perf made the digest required and the engine refuses rows without it (#5030), so 006b88142e deleted the PNG pixel-digest branch and its optional render import.

## Open

- #4982 (host side): no CLI change. The frame transport keeps each upload under its transfer id until taken, and render names each id `<session>-<sequence>`, so frames N and N+1 can overlap; the issue order lives in render-perf's `renderDrawnVideo`. `campaign-cli-startup` times capture and render on every campaign push; numbers in `.wiki/performance/scaffold-cli-startup.md`.
- #3534 (shipped text): no change. The shipped `$capture.md` says to keep each sheet within the reading model's documented image limits, which stays true after render-perf bounded sheets by visual-token area (c061e3c2bf).

## Round 2 (2026-12-09)

| Finding | Cause | Action |
| --- | --- | --- |
| #5026 engine loaded twice | Dual package hazard: `engine`, `interface`, `render`, `viewer` export `import -> .mjs`, `default -> .js`; CommonJS-only `motions` and `archetypes` require the `.js` engine while a production imports the `.mjs` one | Cross-owner request to the package owners: point `default` at `lib/index.mjs` (Node's current guidance, nodejs/node#63582). No CLI change; `.wiki/performance/scaffold-cli-startup.md` |
| #5034 ingest resampler re-interpolated the kernel for every tap except at an exact doubling | Doubling special-cased instead of the rational polyphase form | 84082353d4: one polyphase path, rows shared per remainder; 44.1 to 48 kHz 471 -> 98 ms on 20 s, bit-identical on sampled pairs |
| #5035 258 of 274 `AutoMovieDiagnosticCode` members have no emitter or reader | Production builder retired in 4e998b5636 (#2775), codes and doc claims left | edeaef908a (pushed) prunes the union to the 16 emitted codes; owners dropped the engine, harness and grammar claims (c39a0df988, a0a9513027, 7e29e9a2d7), and motion-visual's `IAutoMovieValidateDesignEvidence.ts` and `IAutoMovieWaterFeature.ts` hold the last ones; 7459ebe6b4 rewords the builder claims in eleven live production contracts (materialization digests, grounding, subject boxes, cues, bounds, contributions, shot runtime); 69e456c27c rewords the compiled film-effect identity contract; timeline-family claims wait on #5042 |
| #5036 compiled instance sets, slots and guide-pass deliverables keep a second "legacy" shape | Fields added later, short form kept | 09467eb043 rewords the frame-rate and dry-path docs; c39a0df988 makes the engine emit the full shape; the interface's required fields wait on render-perf's two test literals and motion-core's engine test, then consumers drop their fallbacks (cross-owner request) |
| #5037 eleven production contracts used by nothing (media-probe union members, sound-evidence and WebVTT cue types, `IAutoMovieSubject`, `IAutoMovieSubjectGroup`) | Producers left with #2775 or were rewritten on the engine class | 1fd9aa1e45 removes them; found by a liveness closure over all 4,568 interface types (live when named outside `interface` or referenced by a live type), which leaves no other dead type in `production` or `service` |
| #5038 `review --pick`, `--module`, `--props` missing from `--help` | Options added to the review reader without a usage edit | 17217553a7 documents them; `CLI_USAGE.test.ts` holds the usage to `REVIEW_OPTIONS` |
| #5039 every capture and render ran a full `vite build` of the draw page (about 25-29 s on CI; one-cell capture 35 s) and `inspect` re-bundled dependencies each run | Build path chosen to match `automovie build`; per-run page roots defeat Vite's root-keyed dependency cache | bf0af0b92f serves the draw page from Vite's dev server (HMR and watch off) with a stable per-kind root and `cacheDir`; per-run entry files |
| #5040 render ES build imported a CommonJS-only ingest, which required the CommonJS interface and engine beside render's ES imports of them | Ingest built with `ttsc` only while its neighbors also run the shared rolldown config | 01728717a0 runs `config/rolldown.config.ts` in ingest and exports `lib/index.mjs` under `import`; 53be09d1be points `default` at the ES build as render and viewer's 74670dcd0a does (`Refs #5026`); engine's and interface's `default` stay with #5026's owners |
| #5041 `realizeShotContract` keeps a `production` mode every caller passes as null, with a promoted-hero branch and `heroesMaterialized` behind it | Retired production builder's caller mode left in place | c39a0df988 (motion-core, interface edit granted) removes the branch and the field; closes on a green `test-run` |
| #5042 the shipped soundtrack skill routes event foley to a sound plan, but a film's mix has `events: []` and the event producer needs a film timeline nothing writes | Film path replaced the builder without an event route; timeline consumers stayed | 83593744ff routes event sound to adopted cues; 828f217925 describes the live sound plan (`mixFilmSound` derives it from the sound list); film-level event lowering and removal of the timeline-only entry points requested from render-perf and motion-core |
| #5060 the next steps `create` and `add` print called a new production an empty harness, told the user to author TypeScript and run `lint` and `evidence`, and named neither `pnpm run dev` nor `git init`; the workspace README opened a film's folder in the agent | The READMEs and the setup guide were rewritten in #4968, the CLI's next steps were not | 4e444ca9ef prints the guide's order (install and `git init`, `pnpm run dev`, the agent opened at the folder or workspace root) and its address; both READMEs open the workspace root |
| #5061 `--help` omitted capture's `--world-root`, render's `--background` and its `--passes` key, and said render takes `--subject` alone | #5038's usage test read `REVIEW_OPTIONS` only | 994217283e names them; `CLI_USAGE.test.ts` now reads `CAPTURE_OPTIONS`, `INSPECT_HOST_OPTIONS`, `RENDER_OPTIONS` and `REVIEW_OPTIONS` |
| Not changed: `check` reading a capture record without a scoped receipt when its `revision` matches the checkout | A git-revision currentness proof for records a plain `capture` wrote, not a migration form | Kept |
| Not changed: a production installs two FFmpegs (`postinstall` Playwright `ffmpeg`, devDependency `ffmpeg-static`) | `review` records through Playwright's `recordVideo`, which runs Playwright's build; capture and render encode with `ffmpeg-static` | Kept; each has a consumer |
| Not changed: `IAutoMovieProductionWaveSourceFormatLegacy` | "Legacy" is Microsoft's name for the `WAVEFORMATEX` header, a current file format | Kept |

## Round 3 (2026-12-10)

| Finding | Cause | Action |
| --- | --- | --- |
| #5063 every workspace build spent about 35 of 45.5 CI minutes in the ES build's `ttsc()` pass (engine 1,144 s, interface 556 s) | `config/rolldown.config.ts` ran `@ttsc/unplugin` before Rolldown; it replays the whole project's proofs per file and returns every file unchanged | ec56e95302 drops the pass; `config/` had no routed owner, and scaffold-cli took the file because it serves #5026, #5040 and #5058; tests-ci removes `@ttsc/unplugin` from `config/package.json`, the catalog and the lockfile ([startup page](../performance/scaffold-cli-startup.md#workspace-build-cost-5063)) |
| #5036 a guide-pass deliverable could omit its pass | Optional field kept for records written before it | 008e5f23b8 splits `IAutoMovieProductionDeliverable` into a guide-pass and a presentation variant; the slot and compiled-set fields become required once motion-core commits `readInstanceSlot.ts`, its fixture and its test |
| #5022 `instanceSets` still optional | The engine suite's `noInstanceSetsKey` case calls the inventory without the field | The required field lands after motion-core removes that case (cross-owner request) |
| #5062 the MP4 probe reports width, height, frame count and rate twice | Compatibility projections kept beside the coded and sample-clock records | f1143c42ce changes the interface, parser and render profile check in one commit under render-perf's grant (round 5) |
| Shipped instructions cite 109 SDK names and 63 `Owner.member` references; every one resolves at a1512109d3, but no check holds them to the code (#5032's cause) | The link test covers Markdown links only | Requested from tests-ci as an integration scenario: template has no dependency on the SDK packages; triage-wiki filed it as #5064 |
| Not changed: `createProductionCheckInputScope` called a capture record proved current by its Git revision a "legacy capture" | Wording | a93d6254cc rewords it; the form stays (round 2 decision) |

## Round 4 (2026-12-10): the commands no job runs

`create --workspace`, `add`, `inspect`, `review` and `check` ran in no CI job, so they were read statically against their option readers, dispatch and shipped READMEs, and tests-ci's f378eeca14 added them to `campaign-cli-startup` (goal 9). Its first run, 48434399042 on 1a50d7719b, passed every one with exit 0: `create --workspace` 7,121 ms, `add shorts/demo` 706 ms, the member's `pnpm --filter demo run build` 21,329 ms (16,033 modules), `inspect` to its address 1,534 ms, `review --url` 6,955 ms (0 page errors, four playback readings), `check --json` 975 ms (no targets: the starter ships no check module). No command log shows a defect.

| Finding | Cause | Action |
| --- | --- | --- |
| #5065 a reinstall (`create --force`) kept every instruction page the installed version no longer ships; 171 shipped pages were deleted or renamed since 2026-11-10. The production README promised that AutoMovie replaces `AGENTS.md` and `.agents/` "when you update AutoMovie", and no page named the command | The installer overwrote the shipped paths instead of replacing the directory it owns; the update steps were never written | `writeScaffold` removes, before writing, every file under `.agents/` the scaffold does not return and the folders left empty, and reports them; a workspace production ships no instructions and removes none. Both READMEs name the update: catalog version, `pnpm install`, `pnpm exec automovie create . --force` (`--workspace` at a root), as the project skill's "What a production owns" defines an update |
| #5066 `--help` described none of check's options, and `--module` omitted check and its default `src/executable/check.ts` | check declared its options inline in `parseArgs`, so #5061's usage test could not hold them | `CHECK_OPTIONS` table; the usage describes each option; `CLI_USAGE.test.ts` requires each check option's own entry to name check |
| `runCliCommand`'s JSDoc omitted `check`, `physics`, `candidate` and `motion-take`; `runReviewCommand`'s named render's internal `readCaptureArguments` | Commands added without the dispatcher's doc | Fixed with #5066 |
| #5039 regression (motion-visual, `campaign-capture` 48370042192): on a cold dependency cache the repository's first draw page got 504 "Outdated Optimize Dep" and installed no draw function | The draw page runs without HMR, yet its address went to Chromium before Vite's optimizer settled. With no request in flight the crawl "ends" 50 ms after `listen()`, the scan result is committed, and render's `#three-addon/*` targets, which the scanner treats as source, are found only when the page loads, so the rebundle outdates the bundles it already holds | `settleProductionPageDependencies`: the server transforms the page's static graph and awaits the scan and each discovered dependency's batch before returning the address. It awaits each batch's promise once: Vite 7.3.8's `runOptimizer` resolves every batch but keeps `discovered` when it finds the server closed (Vite closes it on SIGTERM), and waiting until `discovered` empties would then spin without end. Productions bundle render whole and never hit the alias, but any late discovery now settles before a page loads. The inspector keeps HMR, so Vite reloads it |
| Not changed: `review --url` rejects its `failed` promise for a page error after initialization | `Promise.race` already subscribed, so the late rejection is handled; the error is still counted in `playback.json` and the exit status | Kept |

## Round 5 (2026-12-10): the production contracts nothing reads

render-perf's 430f955c22 removed `planProductionJob` and the caption readability and WebVTT helpers (#5042 step 2). Each name below was then searched with `git grep -w` over every tracked file outside `.wiki/`; none has a reader left.

| Finding | Cause | Action |
| --- | --- | --- |
| `IAutoMovieProductionDesign` declared 20 fields and 11 nested shapes, and only `frameFormat` is read: `Pick<IAutoMovieProductionDesign, "frameFormat">` in four engine test files and `IAutoMovieGeometryMeasurementInput`, and two `["frameFormat"]` lookups (`IAutoMovieEngineShotRuntime`, `IAutoMovieRealizeShotContractProps`) | `planProductionJob` read `id`, `targetRuntimeSeconds`, `deliverables` and `frameFormat`; no code reads any other field | 969f2e7d33: the design keeps `frameFormat` and `IFrameFormat` (#5037, #5042); motion-core renames the soft-body messages that still cite `simulation.liveWearableSoftBodies` (dossier) |
| 23 `production` contracts reached only through those fields: the `deliverables` union with its guide-pass and presentation members, the seven caption readability types and `IAutoMovieCaptionGraphemeSegmentationIdentity`, the nine repaint types, `IAutoMovieProductionVisualDeliveryLane`, `IAutoMovieProductionMixedVisualDeliveryPolicy` and `IAutoMovieStoryClock` | Same | Deleted with their barrel lines; the scaffold's "confirm deliverables" and "a change in deliverables" name the commission's outputs that `project-context.md` records, not the contract, and stay |
| `IAutoMovieProductionRenderFrame` described a proxy-tier renumbering by `AutoMovieRenderFilm.planProductionJob` | The planner left; `sampleProductionRenderFrame`, its only producer, sets `globalFrame` to `timelineFrame` | The doc states what is true now; the contract and `IAutoMovieFilmTimeline` go with motion-core's timeline-only entry points (#5042) |
| #5062: the delivery probe reported `width`, `height`, `frameCount` and `fps` beside `coded`, `samples.count` and `frameRate` | Compatibility projections kept after the parser gained the exact facts | f1143c42ce: one field per fact; render-perf granted `assertProductionVideoProfile.ts` and its test, whose profile rows read `coded` and the sample clock |
| #5022: `IAutoMovieWorldDesign.instanceSets` was optional "for backwards compatibility" | Every producer writes it since 6743983fec | Required in the tree; it commits after motion-core deletes the `noInstanceSetsKey` fact, and motion-core then drops `?? []` (dossier) |
| #5036 step 2: the slot's `prototype`, `rotation`, `scale3` and `visible` and the compiled set's `prototypes` were optional | The engine emits them since c39a0df988; motion-core's 4d49c901a2 asserts them | Required in 28f807eb03; render's fallbacks go in cf31c668d1 (render-perf's files, committed under its grant); motion-core's engine fallbacks remain (dossier) |
