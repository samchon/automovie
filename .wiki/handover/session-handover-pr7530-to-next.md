# Resume PR #7530 and open the next draft

## Operational handover

At 10:13 KST on 26 December 2026, [#7530](https://github.com/samchon/automovie/pull/7530) was open against `master`. The supervisor requested an immediate transition. Check GitHub first. If merged, record the merge SHA and locate the new draft before creating one. Otherwise finish the authorized push and check the current merge instructions. Report any carried failures explicitly. Never infer a passing check from a merge.

### Resume the shared checkout

1. Read `AGENTS.md`, the multi-agent and package instructions and the latest user orders. Have the coordinator compare `git --no-optional-locks status --short --branch`, `git log -n 40 --oneline`, PR head and check runs. Preserve every uncommitted file. Reconcile live thread IDs, owners and outstanding grants before starting replacements.
2. Use Wrtn `{"providerInstanceId":"codex","model":"gpt-6.3-astra","options":{"reasoningEffort":"high"}}` for every subagent and coordinator. The main supervisor communicates with the user and delegates all implementation, research, auditing, verification and pushes. Assign one writer per file. Cap implementation at 16 owners. Documentation, website, research and coordination use no slots.
3. Route all grants and pushes to [astra-coordinator](t3-thread://v2/c9bc659a-f5b0-46f0-b7e5-aabf102bd8a7/thread:delegated-task:command%3Amcp%3A1a64a070-590a-401d-9771-f12493348dee%3Adelegate-task%3A3a93b0bb-5b9c-4316-9666-fcfa5029ccf0). Its thread ID is `thread:delegated-task:command%3Amcp%3A1a64a070-590a-401d-9771-f12493348dee%3Adelegate-task%3A3a93b0bb-5b9c-4316-9666-fcfa5029ccf0`. Discard grants from the retired coordinator. Use PowerShell only in every brief. Check live processes before granting either of two host-wide Vitest tokens. Avoid concurrent runs in one package. Require targeted `-t`, `--maxWorkers=1`, a cutoff of 45 seconds or less and immediate release on exit. Leave longer cases to CI. Read the shared type watch. Never start another type check.
4. Finish each inspection round, group failures by cause and repair them together before the next round. For a hard optimization or math problem, assign a separate read-only Wrtn Astra High advisor to consult open-source algorithms and local wiki research. Keep all work clean-room. Omit outside product and repository names, links and assets. Write English without AI, model or `Co-Authored-By` trailers.
5. Commit by exact owned path. The coordinator checks committed dependencies, shared type diagnostics, lint and trailers over the outgoing range. Push an authorized clean batch immediately even during older CI. Close each issue as soon as its initial implementation is complete. Cite the commit and available checks, recording pending verification separately.

### Branch and check evidence

GitHub head `bd86100fe52516e02aceb98e9976882db78c5411` included the preparation rules in `856932de7d`, geometry allocation work in `c1a254a668`, garment rest and clearance work in `beeb9e0028`, Human reuse changes in `359cd6e929` and target preview reuse in `bd86100fe5`.

| Result at that head | Check runs |
| --- | --- |
| Failed | [build](https://github.com/samchon/automovie/actions/runs/51873048604), [test-build](https://github.com/samchon/automovie/actions/runs/51873048655), [host](https://github.com/samchon/automovie/actions/runs/51873048597), [evidence](https://github.com/samchon/automovie/actions/runs/51873048652), [unit (engine)](https://github.com/samchon/automovie/actions/runs/51873048620/job/160374631841) |
| Pending | [Human and motions](https://github.com/samchon/automovie/actions/runs/51873048620) |
| Passed | [Website](https://github.com/samchon/automovie/actions/runs/51873048602), [archetypes and rest](https://github.com/samchon/automovie/actions/runs/51873048620), both Socket checks |

Local `fix/stabilization-phase-6` at `90c103644b3785e83ca6e8fa51899e08a0ccae5a` was eight commits ahead. The range contained `08e0bccd35` (row residual), `44902f0197` (mass parabola), `a10659e1e4` (span acceleration), `11554cc0f3` (bounded supports), `aaf4b5f51b` (part solids), `b4539c73c3` (READMEs), `8b2233fb70` (bearing searches) and `90c103644b` (supports and joint stops). The published runs do not verify these commits or the dirty checkout.

### Ownership at transfer

The supervisor assigned 12 of 16 implementation slots. Recount before dispatch. The table lists kinematics files by stem, including their paired tests. Transfer an overlapping file explicitly before editing it.

| Owner | Scope and remaining check |
| --- | --- |
| `astra-path-timing-machine` | Excavator pipe and grade in `path-timing`, `way-playing`, `factorRows`, `prepareBalance`, `nearTarget`, `leadTargets` and `boundApproaches`. Verify timing and stored playback. |
| `astra-staging-trial-person` | Box and glass trials at both statures. Owns `placeMasses`, `moveMasses`, `IMovement`, `halveSpan`, `chooseSpans`, `poseTarget`, `planApproaches` and `findTargets`. |
| `astra-pose-singularity` | `warmPose` and `searchPose`. Check straight limbs, flat grip distances, Stance and Jump. Track airborne height separately from crouching. |
| `astra-physics-equilibrium` | Physics sheet equilibrium, contact and clearance. Measure garment rest and fitting. |
| `astra-human-construction-perf` | Human sketch, loft inputs and skin rig preparation. Preserve shape and defer visual changes. |
| `astra-geometry-loft-perf` | Geometry construction, implicit surfaces, loft, skin binding, winding and mesh queries. Leave drawing integration to detail core. |
| `astra-mass-support` | `mass-movement` except `leanMass`, plus `prepareBearingMeasure`. Recheck partner loads after `11554cc0f3` and `8b2233fb70`. |
| `astra-walk-range-and-lead` | `placeFramesIn`, `wishMass`, `keepRanges` and `solveSecond`. The `90c103644b` report still records toe slip. |
| `astra-garment-foundation` | Archetype garment exports, pattern, assembly, fabric, closures, covers, handwear, headwear, footwear and socks. Publish the contract for B and C. |
| `astra-detail-core` | Interface model drawings, geometry model fields, runtime and form, archetype sketch, detail, profile loft and shared assertions. Publish the contract for 2–4. |
| `astra-audit-finisher` | Compiler records and staging compilation, hold and solid diagnostics, stated ties, relation loads, track and way preparation, load reading, placed units and clearance sampling. Verify both batches. |
| `astra-grip-rate-motions` | `pairRows`, `solidsOf`, `solveMoment`, `rateSides`, Grip, horse walk, kneeling and motion template tests. Check choreography and remove diagnostic probes without weakening assertions. |

| Outside the cap | Assignment |
| --- | --- |
| `astra-website-revamp` | Website content, documentation and smoke checks. Recheck collection after the drawing imports land. |
| `astra-readme-revamp` | Root and workspace READMEs. Reported complete at `b4539c73c3` with 119 links checked. |
| `astra-stylized-human-and-issues` | Publish the rendering and Human adapter campaign and children. Close completed implementation issues. |
| `astra-archetypes-skills-and-scaffold` | Revise archetype AGENTS and local skills plus CLI scaffold skills under `scaffold-prompting` for independent units, layering and both detail levels. |

The first open issue query returned 16 records. Recheck `gh issue list --state open --limit 40` for new campaign IDs before dispatch. At inspection the list covered Human #7531 and #6050, physics option #7529, evidence #7292, geometry #7278–#7280, #7156, #7157 and #7146, kinematics #7099, #7095 and #6960, and compiler #5578, #5546 and #5539. A subsequent query confirmed [campaign #7532](https://github.com/samchon/automovie/issues/7532). Follow its child links as they appear.

### Immediate decisions

- Apply the design rules in the draft below and the preparation and reuse rules at `856932de7d`. Check both implementation and predicates. Use the four phase 4 reviews as historical probes. Repeat the full review on the delivered head.
- Dispatch B and C when A commits, then workers 2–4 when core 1 commits, or reverse the groups if core lands first. Recount slots at each release. The 12-owner snapshot leaves four vacancies for five successors.
- Finish the optimization and stabilization checks below. The reported surface baseline used 204,944 vertices on `averageWoman`. Binding exceeded the cutoff. Compare identical inputs and outputs. The Human package owns the entry points, geometry owns surface and binding algorithms, physics owns settling, and compiler owns the staging and storage suites.
- Verify build, test-build, evidence, all other checks and holistic review on the outgoing SHA. Follow the latest authorized merge order. Open the next draft immediately from merged `master`. Use the local phase 5 architecture roadmap and motion showcase catalog for the 166 scene IDs. Carry forward every unverified item.

## Ready-to-use next draft PR body

Extract only the text between the markers. On the authorized new branch, after confirming no draft exists, use PowerShell from the repository root.

```powershell
$OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$page = Get-Content -Raw -Encoding utf8 -LiteralPath '.wiki/handover/session-handover-pr7530-to-next.md'
$body = [regex]::Match($page, '(?ms)^<!-- BEGIN DRAFT -->\r?\n(.+?)\r?\n<!-- END DRAFT -->').Groups[1].Value
if ([string]::IsNullOrWhiteSpace($body)) { throw 'Draft body missing' }
$body | gh pr create --draft --base master --title 'Complete Human form, composable archetypes and motion inspection' --body-file -
```

<!-- BEGIN DRAFT -->
### Scope after #7530

Start from the merge commit on `master`. Record the merge SHA, the new head, carried failures and the last check run for each. Reconcile the work below with committed changes and open issues before assigning files. Keep unverified items open in this checklist even when their implementation issues close.

- [ ] Finish stabilization carried from #7530. Recheck excavator timing, box and glass supports, walking ranges and slip, singular poses, Jump, Grip, bearing loads and compiler reuse. Pass StagingPartners, StagingTrial (25/25), storedMotion (6/6) and all motions tests.
- [ ] Measure Human construction, skin preparation and binding separately on the same input. Recheck the 81.19 s surface and >106 s binding reports. Bring `fitHumanUnderwear` below 30 s with a 20 s target. Preserve geometry, contacts, tolerances and ordered findings.
- [ ] After garment foundation A lands, assign B the upper body and C lower and integrated garments. Test combinations and layered wear with non-clothing coverings. After detail core 1 lands, assign 2 animals and nature, 3 vehicles, music and weapons, and 4 furniture, props and architecture.
- [ ] Complete realistic Human round 5. Inspect the male lower-nape trapezius curve and the V-notch at the bob’s center part in clothed captures. Verify rigging and deferred Human and engine work across builds and poses.
- [ ] Compose 166 playable website scenes from existing motions and props. Start with idle, pour, walk, handshake and stop. Inspect 32, then 100, then 166 scenes in playback and stills. Check contacts, handoffs, slip and seeking. Finish website, README, archetype guidance and shipped scaffold checks.
- [ ] Follow the stylized rendering and custom Human campaign #7532 and its children. Keep the default rendering path. Make each major body region replaceable through profile-loft factories and adapters. Verify fantasy proportions with existing rigs, expressions, clothing, motion and physics.
- [ ] Resolve evidence gaps at their owners. Require build, test-build, host, evidence, website, all unit suites and a fresh full Astra review on the same head. Report the SHA and check runs for each result.

### Design rules

Keep `motions` and `archetypes` declarative. Expose open-ended public primitives for any movement, object, garment or film covering. Keep unrelated items independent and allow layers to combine. Support `"low"` and `"high"` throughout. Build smooth high detail from 2D sketches through profile lofts while preserving attachment sites and physical behavior. Keep solvers and IK in the engine. `compiler` owns compilation, sessions and stores. `geometry`, `kinematics`, `physics` and `human` own their domain algorithms.

Declare the base motion and solve only its unmet constraints. Return results with findings. `PrepareFN` builds the minimal curve or index once. `TimeFN(t)` only locates and evaluates a segment. No repeated preparation, arbitrary fixed-slot LRU or FIFO caches, mutable module caches or `WeakMap` caches. Keep persistent reuse in compiler sessions. Preserve all tests, tolerances and `HANG_LIMIT_MS = 120_000`. Reject cross-package `/internal/` imports, `**` (TS13456), host `Math` transcendentals, TS17397 and TS16744. `Math.sqrt` is allowed.

### Coordination

The supervisor delegates implementation, research, audits, verification and pushes. Use Wrtn `{"providerInstanceId":"codex","model":"gpt-6.3-astra","options":{"reasoningEffort":"high"}}` for all workers and the coordinator. Limit implementation to 16 owners with one writer per file. Documentation, website, research and coordination are outside the cap. Assign a dedicated read-only researcher to difficult math or optimization problems to check prior research and open-source algorithms.

Use PowerShell only. Only `astra-coordinator` grants the two local Vitest slots and pushes. Check live processes before each grant. Use targeted `-t`, `--maxWorkers=1`, at most 45 seconds and immediate release. Read the shared type watch. Collect a full round of evidence, fix all findings by cause in one batch and repeat the round. Commit only owned paths. Push each authorized clean batch immediately even during older CI. Close issues at initial implementation with the commit and available checks. Identify outstanding verification separately.

Write in English. Keep all work clean-room. Omit outside product and repository references, copied assets, model attribution and co-author trailers.
<!-- END DRAFT -->
