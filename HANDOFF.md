# Production readiness handoff

Continue campaign #4329 in draft PR #4331 on `campaign/production-readiness`. The commit containing this handoff preserves the remaining local changes. Its integrated build, installation and test results need verification.

## Resume instructions

- Work is paused. Start new work and workers only after the user resumes.
- Preserve the checkout. Commit and push small groups frequently after resuming.
- Leave no local source, test or documentation change without a pushed commit.
- Read #4646 and #4650, root and package `AGENTS.md`, and the routed skills.
- Use PowerShell for shell operations, including all worker briefs.
- Use [the development workflow](.agents/skills/development/workflow.md).
- Research the full assigned scope before making its changes.
- Develop declarations, JSDoc, logic and tests together by cause.
- Run one coordinated verification round for each complete change group.
- Choose the established industry approach for routine design decisions.
- Ask the user only when a required exception or approval cannot be resolved.

## Sources and public contracts

- Start with the issue's pinned source, API specification and test criteria.
- Use the local `D:/github/contributions` research clones when available.
- Fetch missing cited upstream revisions, then search primary sources.
- Design new behavior only when existing sources and kernels do not suffice.
- Respect source reuse terms and retain the required attribution for copies.
- Establish the public interface and exact JSDoc before implementing behavior.
- Export every admitted primitive, command and template through its public API.
- Review existing and new templates for composition of public primitives.
- Move calculations into their owning command, engine kernel or planner.
- Prepare fixed inputs once, then sample only live inputs by motion seconds.
- Preserve exact cues, coverage, hold and cut ownership, and typed refusals.
- Avoid fixed preparation, growing caches and repeated fits inside samples.

## Worker supervision on an authorized resume

- Follow the [multi-agent skill](.agents/skills/multi-agent/SKILL.md).
- Use standard `codex` and its supported delegation mechanism.
- Keep a single writer per source and a single owner per cause.
- Group related issues so each worker can implement and verify a batch.
- Fill independent lanes up to the platform allowance and the user's cap of 31.
- Route dependency blockers explicitly and avoid leaving work unassigned.
- Every 10 minutes inspect actual changes, tests and the active roster.
- Report head, actual worker count, roles, conflicts and verified results.
- Fill free independent lanes. Consolidate lanes that compete for a dependency.
- Reconcile both primitive and template ledgers, including existing features.
- Track assigned, implemented, publicly exported and verified separately.

## Validation and delivery

- The project pins `ttsc` at 0.39.1. Keep one supervisor-owned test watch.
- Workers must never launch `ttsc` or competing validation processes.
- Allow the first type-watch cycle to finish before interpreting its output.
- Locally use only selected `pnpm.cmd test:esbuild --include ...` cases.
- Keep full suites in CI. `evidence.yml` and `website.yml` are out of scope.
- Evidence statements and visual debugging are outside this PR's acceptance.
- Leave Evidence selection unchanged. Resolve real diagnostics and missing APIs.
- Test through public entries with independent expected results and refusals.
- Preserve unique old coverage when removing obsolete tests or migrating APIs.
- Review shared assembly and old and new public features across the whole PR.
- Verify build, production install, both test shards and review on one head.
- Keep #4331 in draft until those gates pass. Publish 0.5.0 only after merge.
- Use the repository's `pnpm release` workflow for that publication.

## Open work in priority order

1. Obtain a complete test watch for the new checkpoint. The last stable prior run reported 34 errors across nine legacy fixtures. A scoped interface check reported 13 unresolved TS12761 declarations. Migrate stale readers with their owning prepared contracts. Resolve missing SDK behavior before removing TODO markers.
2. Fix the current reproduced regressions at their producers. Keep all current tolerances.
   - Paired catch. Left forearm penetrates the spine 19.57 mm at 1.750 s.
   - Catch contact is 1.650773763 s. The display audit limit remains 10 mm.
   - Compare own-spine signed depth with both planner probe directions.
   - Tree ascent. Left hand misses by 50.6 mm at `bear6` against a 10 mm limit.
   - Keep the tree miss distinct from the passing ladder grips and descent.
   - Travelling turn. Verify the expected flat single-foot state at entry.
3. Validate the following locally passing candidates together on the exact checkpoint. Preserve their public readers, fixture assertions and package exports.
   - Feet-first immersion, moving butterfly and one-foot Flight support.
   - Motorcycle thigh and peg support, turning button, chord and strum.
   - Rigid collar and helmet removal, plus existing neighboring cases.
4. Reconcile the scope against #4382 and #4383 and review #4646's carried SDK gates. The primitive/backlog ledgers cover #4384, #4385 and #4620. Include both untouched legacy consumers and new public APIs. Verify scope from actual implementation and tests.
   - Finish #4403 inclined gait adoption from prepared ground frames.
   - Finish #4636 standalone stance parity after composed cut-entry work.
   - Finish #4448 neck-loop and yielding-apparel behavior at their owners.
   - Verify outstanding refusal transport, display, seconds and Flight custody.
   - Confirm prior carried-sampling, slide and old fixture obligations in #4646.
5. Continue the slow-path review from the eight audit handoffs. Confirm the budget is charged before CPU skinning. Bound swept candidate enumeration and share repeated center placement. Separate actual scene placement, inspection and output costs.
6. Confirm the Inspector's public red overlay for separate objects and self-penetration when changing collision paths. Keep hidden-witness reporting and draw behavior distinct. Camera-identity tests passed. Native transmission resources and output parity remain to verify as a focused performance check.

## Verification baseline

- The last focused contact, cut, proximity and swim round passed 10/10.
- The last focused quadratic and arm round passed 8/8.
- Full footwear passed in 15m 08s, including 139s natural and 766s placed prep.
- The earlier 18m 53s footwear pass was profiled. Compare matched conditions.
- The full checkpoint includes changes beyond these focused test snapshots.
- The stable-camera, mark-demand and collision-budget unit cases passed.

## Focused commands

```powershell
$env:npm_config_script_shell = (Get-Process -Id $PID).Path
pnpm.cmd test:types:watch
pnpm.cmd test:esbuild --include test_motions_sport_throwing_catch_object test_motions_authoring_base_climb_tree_round_trip test_motions_authoring_step_locomote_turn
pnpm.cmd test:esbuild --include test_engine_geometry_continuous_contact test_engine_composition_continuous_contact test_motions_perform_rotating_proximity_stop
pnpm.cmd test:esbuild --include test_motions_authoring_flight_feet_first_immersion test_motions_authoring_swim_butterfly_path test_motions_carrier_vehicle_riding_plan test_motions_authoring_hand_fasten test_motions_authoring_instrument_guitar_chord test_motions_authoring_instrument_guitar_strum_envelope test_motions_authoring_reach_remove_closed_collar test_motions_authoring_reach_remove_helmet
```

Prior checkpoint and recovery selections are in [#4646](https://github.com/samchon/automovie/issues/4646). Current published state is recorded in [#4650](https://github.com/samchon/automovie/issues/4650).
