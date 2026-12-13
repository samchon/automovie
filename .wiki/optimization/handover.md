# December 14 handover for PR #5016

Compare the checkout with [PR #5016](https://github.com/samchon/automovie/pull/5016) before interpreting a check. The reference implementation starts at `6e5eef9ea8`. The first implementation and public name migration end at `386e1ecff3`. The website fixture correction follows at `7f1c4e48b6`. No matched performance run covers this combined revision.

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

## Next verification round

1. Match [Test](https://github.com/samchon/automovie/actions/runs/49130078229) and [profile](https://github.com/samchon/automovie/actions/runs/49130078175) to `72ae9f8ed7`. For each subsequent push, wait for the current head's Test to finish and its full log to become available. Check all workflows again on the new head.
2. Collect failures and slow successes together. Reconcile changed names and fixture IDs before comparing totals. Separate impossible reach, staging errors and solver failures. Inspect victory-lap grid bounds and allocation, mat-work fits, wine-toast targets, a-bicycle-ride, walking thigh overlap and the shared carry grip and arrival.
3. In the verification session, compare identical inputs for side plank and wide push-up first. Measure residual work outside body fitting. Report single actions separately from takes. Record preparation, per-query cost, call counts, iterations and refusals. Check reach, joint limits, clearance, natural posture, speed, continuity and reverse and random reads. Keep full suites in CI.
4. Reconcile the [issue dossier](../issues/dossier.md) against those results before closing issues or claiming readiness. Keep the PR open for review.
