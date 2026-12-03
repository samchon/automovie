# Production readiness handoff

Continue campaign #4329 from the checkpoint recorded in [#4650](https://github.com/samchon/automovie/issues/4650). Use the master merge commit once [PR #4331](https://github.com/samchon/automovie/pull/4331) lands. Carry unfinished work in a new pull request.

## December 3 checkpoint

Feature edits stopped at 12:50 KST. The user authorized merging after the local type check passes and the remote CI state is recorded. Package lint and test shard failures can carry to the next pull request. Publication of 0.5.0 remains deferred until the full campaign is verified.

- The previous head `40279a63a` failed build on 13 interface declaration gates.
- The next head `a9b307ca5` failed build on one weapon-tracking declaration.
- Both `a9b307ca5` shards stopped before cases at Engine compiler lint.
- The Engine log contains 112 duplicate-import and 35 declaration-name errors.
- Four equality and one literal-assertion errors also appear in that log.
- This checkpoint addresses the reported imports, equality and literal style.
- Keep the declaration-name diagnostics and their actual consumers in scope.
- On `40279a63a`, shard 0 did not bundle. Shard 1 passed 1,412 of 1,445.
- The old structural checks reported 937 wrappers and 294 sampling violations.
- Preserve those checks. Separate actual read-time work from static candidates.
- A focused pre-cutoff pool passed member functions and void preparation.
- The 156 primitive and 97 template leaves were routed by feature family.
- Some leaves have source or a fixture only. Reconcile each on the new branch.
- The final local type watch cycle completed with zero diagnostics.
- Read the exact merged checkpoint's CI state in #4650 and PR #4331.
- Keep the scoped formatter changes. The root formatter was stopped after it
  touched unrelated paths, and those formatter-only changes were removed.

Use the [build log at `a9b307ca5`](https://github.com/samchon/automovie/actions/runs/47029624494/job/143990971984), the [two-shard run at that head](https://github.com/samchon/automovie/actions/runs/47029624725), and the [last completed runtime shard](https://github.com/samchon/automovie/actions/runs/47025697882/job/143977925804) to recover the exact diagnostics and cases.

### Reproduced behavior to carry

- Moving turn passes with incoming displayed hips anchored through the blend.
- Catch passes its 10 mm audit after adding the signed own-body depth witness.
- The catch fix certifies prepared waypoint depths. Keep interval proof open.
- The tree ascent now admits its folded bridge. Reverse descent still fails.
- Its original descent misses `bear1` with the right foot by 241.6 mm.
- Reversing group order instead failed the left hand at `bear2` by 328.0 mm.
- Old elbow contact still misses by 482.2 mm. New tracking passed separately.
- Timed Meeting follow still exceeds wrist reach by about 6.6 mm at 1.144 s.
- Direct Meeting link passes after binding its actual terminal gait second.
- Stride ball now follows the hand at pickup. The world-aim assertion fails.
- Set-down restores displayed feet and reaches the later two-dice obstacle.
- Its right index probe enters `bench:top` by 2.1 mm at about 0.227 s.
- The final focused pose and locomotion run passed 11 of 12 cases.
- Pose now reaches a failing skill-dependent result and report assertion.
- Its support, cycle, Reach keep and both Legged contact cases passed.
- Guard-step still reports glove/head contact, foot slip and flexion faults.
- Foot bounce/slide now reaches a separate arm pace refusal at 2.833 s minimum.
- Shuffle has a 1.602 mm left ankle error at 0.2 s. Keep the original witness.
- Capture reports its infinite-horizon bound. Test short-window refusal apart.
- Ledge shimmy needs an admitted dual-grip pose at the 0.375 s `leadGrip` key.
- Wardrobe loop staging is preserved in `146486dd5` and deferred from this PR.
- To restore it, reapply the `IAutoMovieMotionHumanPlaceOverHead.IReach` input.
  Use the union in `AutoMovieMotionHumanReach.overHead` and its type import.
- The admitted loop refused overhead clearance after the placed grip passed.
- Keep yielding garment aperture and grip fitting in their owning commands.
- Cargo custody deflection, grouped contact and other removed stubs are open.
- Genuine unimplemented declarations and their public checks go in the next PR.

### DEV article audit handoff

All eight scopes were rechecked by Codex owners against the current sources. Findings below are source observations unless a cited case measured them. The [DEV article](https://dev.to/samchon/claude-code-sabotage-my-engine-ran-300x-slower-every-motion-ballooned-to-2000-lines-and-the-44an) supplies the audit criteria.

1. Engine. `compilePerformShotPracticalLights` builds full flames for area.
   Separate true live values from fixed geometry and count generated cells.
2. Human core. `HumanLimbPair` still mirrors, sorts and serializes some reads.
   Preserve arbitrary-input comparison and constrain the prepared fast path.
   Check repeated opening-track reads in `fitHumanSegment` and composition.
3. Templates. Catalog reachable public owners separately from old law rows.
   Verify which of the remaining 97 leaves still compute their own mechanics.
4. Render. `readCollisionMesh` can CPU-pose vertices before a vertex budget.
   Share center placement and bound swept pair enumeration, including rejects.
5. Physics. Drag bake now prepares its finite horizon once. Its case passed.
   The old bake read derivatives 1,597,847 times against a reference of 8,211.
   Cord still visits all nonneighbor pairs. Cloth grips replay prefix steps.
6. Solvers. Arm material checks share a spline, but FK repeats per witness.
   Review sparse numeric retries, timing-knot refinement and digit fit binding.
7. Vehicles. Ackermann spins share nodes. Tracks and the pedal chain repeat.
   Vehicle GroundFit repeats setup and constrained leg playback can run FABRIK.
8. Render depth. Shared camera identity has unit coverage. Native r187 texture
   retention, guide-pass diagnostics, cyclic collision bounds and parity remain.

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
- Apply the December 3 merge instruction to #4331 only.
- Validate the follow-up on one revision before considering a release.
- Leave `pnpm release` and version changes for the maintainer's release order.

## Open work in priority order

1. Run one type watch and reconcile the first build and test CI failures.
   - The nine legacy fixture files and their 34 errors belonged to `40279a63a`.
   - Preserve the moved tests' independent behavior when fixing owners.
   - Keep supported declarations truthful. Realize promises before publishing.
2. Fix the reproduced remaining cases at their owning producers.
   - Use the two-shard and local measurements above. Preserve their tolerances.
   - Keep the ladder, tree ascent and reverse descent checks independent.
   - Verify elbow contact, repeated-dice set-down and the stride aim separately.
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
