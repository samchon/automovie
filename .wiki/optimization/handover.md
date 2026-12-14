# December 14 handover for PR #5016

Compare the checkout with [PR #5016](https://github.com/samchon/automovie/pull/5016) before interpreting a check. The product baseline is `6e5eef9ea8`. The first implementation and public name migration end at `386e1ecff3`. The website fixture correction follows at `7f1c4e48b6`. No matched performance run covers this combined revision.

## Publication and CI

[Review 6320802697](https://github.com/samchon/automovie/pull/5016#pullrequestreview-6320802697) confirms publication through `22f5fc378e`. On `22f5fc378e`, [build](https://github.com/samchon/automovie/actions/runs/49131861746), [test-build](https://github.com/samchon/automovie/actions/runs/49131861797) and [e2e](https://github.com/samchon/automovie/actions/runs/49131861731) passed, and [profile](https://github.com/samchon/automovie/actions/runs/49131861870) completed with [artifact 16684338096](../ci/motion-profiles.md#verified-first-pass-ci-run-on-22f5fc378e) (571 measured, 23 slow, 394 refused, 25 timeout, 0 error, 17 missing across 1,030 rows). [Test](https://github.com/samchon/automovie/actions/runs/49131861766) and [Website](https://github.com/samchon/automovie/actions/runs/49131861773) remained running; keep second-pass commits local until `49131861766` finishes and its log is inspected.

## What changed

| Area | Commits | What to inspect |
| --- | --- | --- |
| Support and posture | `246703e302`, `96d3765c47`, `e6b794cc72` | Authored contacts determine support keys. Check direct translation, active joints, digit constraints and the remaining coupled fit. |
| Limbs | `08a4d99555`, `72ae9f8ed7` | Check the requested chain prefix, wrist frames and shared grasp geometry against moving targets and obstacles. |
| Timing and interaction | `a94fe81fb7`, `ef78b15ac1` | Trace one shared event through both roles. Check time mapping, partial contact groups and inputs evaluated before the command receives them. |
| Engine and entities | `2f8fe618cc`, `3a275cfd6d`, `eb1ff05623`, `ec22aaf2d2` | Check selective transforms, independent reads of joints with a common ancestor and path geometry. Keep the slider restriction from `895880de27`. |
| Profiles and scenes | `d0d724c120`, `6a8d21dbd6`, `241225b2a8`, `e23ecb307f` | Reconcile fixture IDs, refusals and retained support across transitions. A staged input can still fail to play. |

Read the [14 candidate review](plan.md#first-implementation-pass) alongside the [pre-migration call graph](remaining.md#which-consumers-can-reach-a-candidate). A possible call path says nothing about how often a solver runs. For a moving pair, separate the [scheduled target, first contact and response](../oss/template-hints.md#planned-and-observed-contact). Trace which inputs reach the shared command before treating a template as optimized.

## Public names

| Count | Before | After | Migration |
| --- | ---: | ---: | --- |
| Callable names in four SDK directories | 768 | 760 | [Authoring, entity and engine replacements](remaining.md#public-name-migration) |
| Registered human template functions | 421 | 416 | [Human action replacements](../oss/template-hints.md#human-action-migration) |
| Human gallery names | 480 | 468 | 416 functions plus 52 fixed presets |
| Mutual records | 13 | 13 | Count separately from participant actions |

These rows overlap. Four Group members appear in both the SDK and template counts. External callers must migrate removed names. Keep distinct inputs when several fixtures use one command.

## Verification boundary

- The [baseline profile](../ci/motion-profiles.md#complete-run-on-december-13-2026) covers `6e5eef9ea8`. The [early local probes](rebaseline.md) predate the final changes. Exclude overlapping runs from timing comparisons.
- At `72ae9f8ed7`, [build](https://github.com/samchon/automovie/actions/runs/49130078211), [e2e](https://github.com/samchon/automovie/actions/runs/49130078178) and [test-build](https://github.com/samchon/automovie/actions/runs/49130078176) reported TS10454 in the partial limb writer. `b4abeb1a01` corrected the return type. After `386e1ecff3`, the shared test watch builds started at 00:55:46 and 00:56:45 KST both completed without errors.
- [Website](https://github.com/samchon/automovie/actions/runs/49130078189) reported TS2769 outside that program. The [fixture](../../website/build/profileActivityFixtures.ts) now supplies three rungs below the 1.20 m landing. The [planner](../../packages/motions/src/internal/support-contacts/planLadderAccess.ts) excludes rungs within 0.35 spacings of the landing. The ladder has eight rungs at 0.30 m intervals. Confirm compilation and actual playback separately in CI.
- The diff from `6e5eef9ea8` through `386e1ecff3` adds 12, modifies 72 and renames one test file. The final regression batch and website checks have no passing result recorded here.

## Can ordinary actions prepare in under 100 ms?

The hypothesis is only partly implemented. The [early paired probes](rebaseline.md#matched-local-probes-after-the-handoff) show that eliminating a repeated stage can help. They do not establish a lower bound or the speed of `22f5fc378e`.

| Probe | Prepare before → after (ms) | Total read time before → after (ms) | Reads |
| --- | ---: | ---: | ---: |
| Left side plank, 2 s | 15,778.47 → 4,825.99 | 109.84 → 98.78 | 121 |
| Wide push-up, two repetitions | 9,482.66 → 3,456.17 | 53.43 → 72.85 | 121 |
| SDK right side plank, 1 s | 34,386.40 → 4,937.12 | 207.24 → 225.05 | 300 |
| SDK wide push-up, one repetition | 17,995.47 → 3,380.94 | 131.08 → 189.39 | 300 |

The first pair compared `041b1bd5c3` with edits on `374d13ee55`. The SDK pair used edits on `e6b794cc72`. The 121 poses replayed in reverse and shuffled order. The SDK probe replayed the first pose. Neither check establishes natural movement. Compare each row only with itself.

From the first two early results, reaching 100 ms would require factors of 48.26 and 34.56. In the SDK probes, settlement fell to 0.89 and 0.50 ms, while placement still took 4,726.58 and 3,285.86 ms. Start attribution at placement. The slider reduced shoulder reads from 22 to two without improving preparation. Measure elapsed time as well as counts.

### What still invokes a fit?

[Mat stances](../../packages/motions/src/internal/exercise-floor/matStances.ts) specify the bearing hand, foot contacts, quarter turn, hold and return. The [body fit](../../packages/motions/src/internal/body-fit/prepareHumanBodyFitFit.ts) can try a [common translation](../../packages/motions/src/internal/body-fit/prepareSupportTranslation.ts) under restricted conditions. A roll changes orientation and support. The [support key solver](../../packages/motions/src/internal/support-contacts/prepareSupportKeySolved.ts) can fit all targets, retry held contacts, try the stated or bilateral pose and separate locked points from angles. These are conditional branches. Count actual entries and iterations per unique event before assigning cost to any branch.

### Proposed selection order

1. Construct a pose from the contact positions, active intervals, body dimensions and authored directions. For the plank, use the bearing palm, the shoulder direction, the body axis toward the feet and an explicit roll. Arm length alone leaves the shoulder on a sphere. Resolve twist and elbow direction before applying two-link IK. For push-ups, retain the hand and foot anchors and solve the top and bottom keys once when the entry and constraints match.
2. Solve only the remaining free coordinates. Reuse a hold or repeated cycle only while the body, incoming state, contacts, targets and timing permit it. Prepare the transition coefficients once and evaluate each time directly.
3. If direct construction misses a bound, solve the coupled joints locally. Reserve a whole-body fit for constraints that couple the supports through the trunk or balance. Keep the same admission checks and explicit refusals on every path.
4. Separate a scheduled meeting from an earlier interception. Share the target and time between participants. If an earlier contact is prescribed, make it a key. If it must be detected, search only the possible overlap interval and replace the remaining curve from that contact state.

The [original sample model](plan.md#two-hour-handoff) leaves about 983 and 582 ms outside fitting even if fitting were free. Those estimates concern the original inputs. Measure exclusive time in placement, pose evaluation, collision and clearance, validation, curve construction and allocation. If those costs dominate, optimize their consumers before tuning the solver again.

## Next verification round

1. Use the [published revision](#publication-and-ci) for comparisons. The earlier Test 49130078229 and profile 49130078175 belong to `72ae9f8ed7`. Follow the [push rules](../../.agents/skills/pull-request/SKILL.md) for the next batch.
2. Collect failures and slow successes together. Reconcile changed names and fixture IDs before comparing totals. Separate impossible reach, staging errors and solver failures. Inspect victory-lap grid bounds and allocation, mat-work fits, wine-toast targets, a-bicycle-ride, walking thigh overlap and the shared carry grip and arrival.
3. In the verification session, compare identical inputs for side plank and wide push-up first. Measure residual work outside body fitting. Report single actions separately from takes. Record preparation, per-query cost, call counts, iterations and refusals. Check reach, joint limits, clearance, natural posture, speed, continuity and reverse and random reads. Keep full suites in CI.
4. Reconcile the [issue dossier](../issues/dossier.md) against those results before closing issues or claiming readiness. Keep the PR open for review.

## Next session brief

Resume PR #5016 on `campaign/performance` in PowerShell. Read [AGENTS.md](../../AGENTS.md), the applicable skills and [workflow](../../.agents/skills/development/workflow.md), this handover and the latest PR reviews. Verify local and remote revisions, existing workers and the single test watch before starting work. Preserve unpublished changes.

Research the entire scope first. Collect the completed CI results and compare the published implementation with the baseline using matched inputs. Follow the [verification round](#next-verification-round) and [selection order](#proposed-selection-order). Treat the remaining fit cost as a hypothesis. Include slow successful cases and callers beyond the 14 candidates. Check the [open-source comparisons](../oss/template-hints.md) against the actual inputs available to each primitive.

Develop by cause in one batch with regression tests, then verify the batch together. Run full suites only in CI. Keep tolerances, monitors, lint and quality requirements intact. Report exact commits, runs, timings, call counts, failures and unknowns in the wiki and a PR comment review. Distinguish a single action from a full take. Report a missed target honestly. Do not merge.
