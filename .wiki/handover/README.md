# AutoMovie handover

Start with the [post-#7757 merge & Draft PR #7783 handover (2026-12-28 03:30 KST)](compiler-engine-handover.md#resume-here-post-7757-merge--draft-pr-7783-handover-2026-12-28-0330-kst), the [17-package boundary audit summary](boundary-audit/README.md), the [Motions variation & skills audit](motions-variation-audit.md), and the [Motions CI ledger](motions-ci.md). Compare the [verification ledger](compiler-engine-progress.md) with actual commits and checks. The [execution plan](compiler-execution-plan.md) describes the optimization design, and [human-defects/README.md](human-defects/README.md) tracks Realistic Human visual verification.

## Historical records

The [orders archive](user-orders/MEMORY.md), [prior takeover](takeover.md), [roster](takeover.md#roster), [successors](takeover.md#wrtn-successors) and [27 December orders](takeover.md#orders-on-27-december) document previous sessions. The [working tree](next-working-tree.md), [failures](planned-work.md#red-at-the-pushed-head) and [commit ledger](commit-results.md) describe those revisions only. All instructions, ownership, priorities and permissions below have expired.

<details>
<summary>Earlier campaigns, findings and decisions</summary>


## Continue the stabilization follow-up

On 27 December 2026 the checkout is `D:/github/samchon/automovie@performance`, branch `feat/stabilization-followup`, [draft #7738](https://github.com/samchon/automovie/pull/7738) against `master`. [#7542](https://github.com/samchon/automovie/pull/7542) was merged. The current entry supersedes [the former request](next-session.md) and [the operating notes of 26 December](next-operations.md). Their experiments and failed attempts remain evidence.

### Current reading order

The [reading requirements](takeover.md#read-before-your-first-step) include the original order, repository instructions, both PRs and the earlier evidence below. The first section of each subject record points to the latest findings.

1. [Operations and stopped runs](next-operations.md)
2. [Working tree, digests and preservation checks](next-working-tree.md)
3. [CI, issues and incomplete verification](next-checks-and-issues.md)
4. [Research, experiments and rejected methods](next-research.md)
5. [Staging, locomotion and motion declarations](next-staging.md)
6. [Contact, clearance, support and transfers](next-contact.md)
7. [Geometry and construction](next-geometry.md)
8. [Compiler, reuse and playback](next-compiler.md)
9. [Human construction, roster, appearance and rigging](next-human.md)
10. [Garment declaration, fit, layers and simulation](next-wear.md)
11. [Rendering and capture](next-render.md)
12. [Models, independent parts and detail levels](next-models.md)
13. [Website, scene playback and documentation](next-website.md)
14. [Follow-up PR record](next-pr.md)
15. [Previous session request, superseded](next-session.md)
16. Unit audits of [core](unit-tests/core.md), [motion](unit-tests/motion.md), [models](unit-tests/models.md), [Human](unit-tests/human.md), [render](unit-tests/render.md) and [geometry](unit-tests/geometry.md), including [A to M](unit-tests/geometry-a-m.md), [N to Z](unit-tests/geometry-n-z.md), [lofts](unit-tests/geometry-lofts.md) and [solids](unit-tests/geometry-solids.md)
17. [Website callers and the reduced scope](next-website-callers.md)
18. [Planned work](planned-work.md): red cases of the pushed head, causes, slow items and all optimizations with owner and state
19. [Results by commit](commit-results.md) and [issues closed at their first implementation](issues-closed.md)
20. Research of causes: [support](research-support.md), [the other support cases](research-support-rest.md), [accelerations](research-accelerations.md), [soles](research-soles.md), [stretch of a top](research-top-stretch.md), [rest of the garments](research-garment-rest.md), [rest of the red cases](research-reds-rest.md), [acts whose played tests are gone](research-acts-rest.md), [slow places of the engine](optimization/16-slow-engine.md), [slow geometry and models](optimization/17-slow-geometry-models.md), [transitions and fingers](optimization/18-transitions-fingers.md), [one net of a person](optimization/20-human-net.md), [red cases of the high forms](optimization/21-high-form-reds.md) and [defects of the Human form](human-defects/README.md)
21. Surveys of optimization: [necessity](optimization/1-necessity.md), [waste](optimization/2-waste.md), [mathematics](optimization/3-mathematics.md), [tolerance](optimization/4-tolerance.md), [structure](optimization/5-structure.md), [measurement](optimization/6-measurement.md), [cost of a pose](optimization/7-operations-pose.md), [cost of a contact](optimization/8-operations-contact.md), [Human construction](optimization/9-human-construction.md), [kinematics](optimization/10-full-kinematics.md), [physics and geometry](optimization/11-full-physics-geometry.md), [declarations](optimization/12-full-declarations.md), [compiler and picture](optimization/13-full-compiler-picture.md), [goals of the compiler](optimization/14-compiler-goals-and-proof.md), [rounds of the pose solver](optimization/15-pose-rounds.md) and [tables](optimization/19-tables-approximations.md)
22. [First implementations](first-implementations.md) and [high detail](high-detail.md) by lane for [gym and sport](high-detail-gym-sport.md), [furniture and architecture](high-detail-am-high-building.md), [vehicles, animals and nature](high-detail-vehicles.md), [music and hard fittings](high-detail-am-high-music-weapons.md), [equipment](high-detail-am-high-equipment.md) and [household](high-detail-am-high-household.md). The [current counts](start-here.md#5-미션별-현황) include later commits by models.
23. [Human defects](human-defects/README.md) by [face](human-defects/face.md), [body](human-defects/body.md), [measures and limbs](human-defects/measures-limbs.md) and [rig](human-defects/rig.md). Sources cover [models](human-defects/research-models.md), [face](human-defects/research-face.md), [sex differences](human-defects/research-face-sexes.md), [body outlines](human-defects/research-body.md), [joints](human-defects/research-joints.md) and [unresolved causes](human-defects/research-causes.md).
24. [Second survey and ten principles](optimization/22-outside-survey.md) and [investigators](takeover.md#researchers-and-surveys). The pages present at 10:50 KST are [23](optimization/23-compiler.md), [24](optimization/24-pose-solving.md), [25](optimization/25-kinematics-rest.md), [26](optimization/26-human-form.md), [27](optimization/27-human-skin.md), [28](optimization/28-physics-geometry.md), [29](optimization/29-hard-motion.md), [30](optimization/30-hard-human.md), [31](optimization/31-skills.md). Check coverage in each report.

### Earlier evidence for the follow-up

The seven preceding records retain the [operations](7542-operations.md), [working tree](7542-working-tree.md), [Evidence inventory](7542-evidence.md), [checks and issues](7542-checks-and-issues.md), [slots](7542-slots.md), [optimization comparisons](7542-optimization.md) and [18 research reports](7542-research.md). The [full #7542 body](https://github.com/samchon/automovie/pull/7542) and [review 6513820530](https://github.com/samchon/automovie/pull/7542#pullrequestreview-6513820530) preserve the mission and original acceptance criteria. Git, live PRs, checks, sources and the latest user orders supersede stale state.

## Archive

Everything below records earlier instructions and measurements. The [current orders](takeover.md) supersede all previous requests, priorities, grants, staffing, web scope, issue and publication rules here. Dates, branches and process IDs belong to their snapshots.

### Follow-up before the 27 December takeover

The [former request](next-session.md) was used for this restart. The working copy is `D:/github/samchon/automovie@performance`. [Draft PR #7738](https://github.com/samchon/automovie/pull/7738) is open from `feat/stabilization-followup` against `master`. The [draft record](next-pr.md) carries the open work and the limits of each measurement.

### State after the restart

Recorded at 23:21 KST on 26 December 2026. This section was superseded on 27 December. The orders came through the coordinator of the current session.

Orders of the user since the restart:

1. The website is out of scope. Watch only its CI job, and never record full scene playback as verified. This replaces the plan of 166 scenes in the pages below. Reproduce an engine defect that a scene exposed as a unit case at its owner.
2. Unit tests alone decide everything except the realistic Human.
3. The Human work asks only whether the parameters sculpt a beautiful, realistic face and body exactly as intended. Dressing is not part of it, and nothing waits for a clothed picture. Dressing belongs to the garment owner and is judged by unit tests and measured time: #7548, #7597, #7541, #7674, #7676, #7722 and the fit part of #7615.
4. The order of work is the Human form, then engine regressions, then the rest. #7620 is a Human form item together with geometry.
5. At most 4 implementation owners work on the realistic Human and at most 12 on everything else. Neither group borrows from the other.
6. A wrong test is corrected by its owner with the physical, geometric or contract reason in the commit body, never to match what the code returns. Tolerances, time limits and quality gates stay. Tests that feed or compare NaN are removed or replaced with finite cases.
7. The rules of the root and member `AGENTS.md` files and of the skills hold without exception. Motions and archetypes declare and never calculate. The compiler and the engine stay universal. Unit tests are genuine units.
8. Follow the recorded missions, skip none and start no new direction in place of one. Report a difference between this record and live evidence.
9. No command may raise an approval prompt. Use one short line, no inline code and no file text from the shell.

Published state:

- The head of #7738 is `2d034f7a4883aabc4db4c2c73143c07faea9ef0c`, pushed after 23:11:48. It adds seven commits to `1624f00ae6`. A local commit, `3974a37986`, was ahead of it at 23:21:03.
- At 23:21:03 build, test-build, host, Rest and both security checks had passed on that head, Evidence had failed, and website, Archetypes, Engine, Motions and Human were in progress. The package jobs are in [run 51959468631](https://github.com/samchon/automovie/actions/runs/51959468631).
- At 23:31:49 the published head was unchanged. Host, website and Rest had passed. Archetypes had failed with 7,362 passed and 21 failed, the same 21 cases as on `1624f00ae6`. Engine, Motions and Human were still in progress. Local HEAD was `960949d182`, 23 commits ahead and not pushed.
- At 23:33 KST `81406401427cf131e8f38285a7903fc7a55018b2` was pushed, 27 commits after `2d034f7a48`. The push cancelled the unfinished Engine, Motions and Human jobs of the older run.
- At 23:45 build, test-build, host, website, Rest and both security checks had passed on `8140640142`. Evidence had failed. Archetypes had failed with the same 21 cases. Engine, Motions and Human were in progress in [run 51961817642](https://github.com/samchon/automovie/actions/runs/51961817642). A second [run 51962236401](https://github.com/samchon/automovie/actions/runs/51962236401) of the same head was dispatched by hand at 23:37.
- At 23:46 local HEAD was `0817f474f4`, 29 commits ahead and not pushed. It includes `3315fe44a2`, which removes demands from the contract pages of exchange, recovery and compiler that contradict the root rules. The user approved that change at 23:34:59 in the session transcript.
- At 23:46 `aad9d2148238d1fa7811525b71677188fca35fa0` was pushed with 9 commits, and at 23:52 `f45037729ea051de6a73e8934b8f0cdceafde235` with 32 more, `3315fe44a2` included. The first push cancelled run 51961817642. Run 51962236401 on `8140640142` goes on and gives the complete Engine, Motions and Human results of that commit. The package run of the new head is [51963983457](https://github.com/samchon/automovie/actions/runs/51963983457). Its integration suites have separate jobs.
- Between 00:03 and 00:16 KST on 27 December 2026 the published head moved through `316b76da03`, `d7cb72aa6b` and `8bed82eb72` to `d6258db6a28b5685fdb82c1eaf0a7bc178c0fd1f`. Each push cancelled the package jobs still running, so the latest complete Human result is that of `8140640142`, and the latest complete Engine result that of `316b76da03`. At 00:16:54 the pull request body equalled [next-pr.md](next-pr.md).
- The complete results of `1624f00ae6`, the partial results of `2d034f7a48`, the reopened and new issues, and the owner of each issue are in [checks and issues](next-checks-and-issues.md#after-the-restart).

### Orders and decisions after 23:21

Recorded at 23:33 KST on 26 December 2026 from messages of the coordinator, unless a line names another source.

Orders of the user:

1. Every unit test is examined against [the unit test rules](../../.agents/skills/development/testing/unit.md). Six read-only auditors write their ledgers to `.wiki/handover/unit-tests/`, listed below. Nobody else writes into the ledgers.
2. The limit on pictures of minors changed on 26 December 2026. This replaces line 764 of the written order. Pictures are limited to faces and heads, and to whole figures standing neutrally in a plain, opaque, loose T-shirt and shorts, from the front, side and back. No picture frames the torso or hips, and none shows a minor's body without this clothing, intermediate pictures included. Adults come first, and the capture refuses any other picture. The session transcript holds the user's message of 23:10 that allows clothed pictures of children. The loose clothing and the views are the supervisor's narrower terms.
3. An adult head that ends at the neck may be shown without a cover. Everything below the neck needs one.

**All agents of the old session were closed at 00:57 KST on 27 December 2026 and started again. [takeover.md](takeover.md) holds the present roster, owners and rules, and takes precedence over this section.** In the orders below, sentences about relaying messages, `issues` and `motion-cost` are history.

Local test runs start only under a named lock and never wait for it, see [takeover.md](takeover.md#rules-that-bind-everybody). Nobody grants a run. No approval exists for a plan, an edit, a commit or a next step, and every older line in this directory that asks for one is void (order of the user, 02:23 KST). Integration tests are abolished (order of the user, about 02:14 KST), so every line that names them as work is void too. The ledger of all planned measures is [planned-work.md](planned-work.md).

Orders of the supervisor at 00:06 KST on 27 December 2026. The conversation that held `main` stopped answering at 23:57 and continues in a new session, which cannot send messages to the running agents. It reads their threads and this page. All agents keep their assignments, and the coordinator goes on pushing batches. The time of a push follows the order of about 01:52 KST below.

Order of the user of about 01:52 KST on 27 December 2026, passed on by the coordinator. It replaces every older rule on this page about pushing at once or during a running CI.

- No push while a run of the pushed head is going. When every job of that head has ended, the results go to the owners and the whole batch goes up at once. Until about 02:14 KST this included the integration jobs. Then the user abolished the integration tests, and the coordinator waits for all other jobs only.
- No push for a single commit and no cancelled cycle. The same head is measured once.
- Commits go on. Nobody waits for a push.
- `records` sends the coordinator one table for each cycle: head, newly green and newly red cases with names and owners.

- For `issues`: you are the only agent who has read this block so far. Send all of it to `coordinator`, `human-lead`, `human-wear` and `auditor` now, and send every later change of it when you see one. Write the time of each message here.
- No picture of a minor is drawn at all, clothed or not, heads included. This is permanent and does not end when an adult head and an adult figure are accepted. This replaces order 2 above. Their form is proven by numbers, under the same laws and limits as adults.
- The Human lead alone views and judges pictures of adults, under the [picture rules](next-human.md#rules-for-pictures-now). A capture waits for no gate. The program no longer checks an age (`7841e64a303`), so whoever draws looks at the age first and draws adults only.
- Movement plan, for `coordinator`, `motion-cost`, `grip`, `mass`, `relay`, `compiler-sessions` and `flight`, written 00:55 KST. It replaces the order of 00:49. The user ordered a new owner for it: `compiler-plan`, started by the supervisor's new session, now owns the plan and all five passes. It works in this checkout and commits to this branch. It cannot exchange messages with you, so it reads git and this page.
  - `motion-cost` gives up the plan, `movement-plan/IMovementPlan.ts` and the counts for passes 5 and 2. It keeps its corrected `playSteps` cases and its repair of "lowered stance" and "both legs back", commits them, and then ends with its final report. Its place counts for `compiler-plan`.
  - `compiler-plan` starts with pass 5 in `kinematics` `clearance-measuring/*` and `staging-reporting/*` and in the clearance proof of `physics`. Nobody else opens these files. `least-work/*`, `span-correcting/*` and `leg-solving/playSteps.ts` follow with pass 2, after the repair of `motion-cost` is committed.
  - `grip` finishes its open edits of `until: "each"` in the clearance proof of `physics` and leaves them uncommitted and untouched. `compiler-plan` commits them with their first use.
  - `mass` keeps its repairs. Passes 1, 3 and 4 are led by `compiler-plan`. Whoever holds a file it needs commits soon and names the commit here.
  - `coordinator` pushes the commits of `compiler-plan` like those of every lane.
- Pushes, replaced by the order of about 01:52 KST above: line 926 of the user's written order holds. A batch that passed its checks goes up at once, even while an earlier CI run is in progress. The supervisor wrote the opposite here at 00:19 KST by mistake and withdrew it at 00:23. A push cancels the unfinished package jobs of the head before, so complete results come from runs of `test-run` that the coordinator dispatches by hand, one after another. These survive a push. The next one starts on the current head when run 51962236401 ends, and gives the Human team its complete Human job.
- Until the new session starts owners of its own, reports for `main` go into the thread as before. A lane that ends states in its last message what is open and which files it leaves uncommitted.

Relayed by the coordinator between 23:52 and 23:57 as decisions of the user:

4. The website is adapted once, before the merge. Nobody edits it now. Its check is red at the callers of changed motions APIs, listed in [website callers](next-website-callers.md). Any other failure of it is examined. This narrows order 1 of the state above.
5. The movement plan with its five passes is a main mission. Its owner is motion-cost.
6. #7738 is merged when everything except the realistic human form is finished. A new draft pull request then takes visual debugging and the advancement of motions. Nobody merges before `main` says so.

Decided by the coordinator for the merge:

- A test that shows a real fault of the human form stays red and visible. The pull request names each one with its cause and issue. Errors of the tests themselves are repaired first. `main` shows the user the list, and the user has the last word. The table is in [the Human page](next-human.md#red-or-never-run).
- Evidence is no condition of the merge, and its red check is named in the pull request. A real defect that it uncovers is repaired. No statement is made true that is not. Statements about code that this work changes or deletes are corrected with that code.

Ledgers of the unit test examination, in `.wiki/handover/unit-tests/`. All six existed at 23:45.

| Ledger | Covers by its name |
| --- | --- |
| motion | Motion packages |
| core | Core packages |
| geometry | Geometry |
| render | Rendering packages |
| human | Human |
| models | Models |

Owners repair the findings in this order: the slowest end-to-end and repeated tests, then wrong expectations and NaN, then the rest. The exact package list of each ledger is to be taken from the ledger itself.

Decisions of the coordinator:

- The production reader answers for its own motion after an edit or a close (B1).
- The archive memory of a draw-page server evicts nothing.
- The garment fit keeps 240 + 480 sweeps until the split and the comparison record exist.
- The high detail drawings of Jellyfish, Myriapod and Fish are removed, because they repeat work of the engine. This was uncommitted when it was reported.

The first head pictures of `averageWoman` were rejected for the neck, lower face, nose and eyes. Their exact code state is not pinned.

Nothing in this section goes to GitHub before its commit is pushed, except the picture rule, which is on #7596.

### Realistic Human priority

The next session has one dedicated Realistic Human lead who acts as both supervisor and coordinator for that team. The [new allocation](next-operations.md#realistic-human-lead-and-implementation-limits) supersedes the former shared pool. Up to four implementation owners work on Realistic Human and up to twelve on everything else, with sixteen in total. Only the global coordinator pushes. Owners settle file conflicts among themselves.

Users may dismiss AutoMovie at first sight if it cannot create appealing faces and beautiful, natural body shapes. They may never see how well its motion system, engine and compiler work. The [Human review](next-human.md#first-impressions-and-integrated-review) therefore checks each adult's face and full silhouette together, at rest and in motion.

### Published revisions

[PR #7542](https://github.com/samchon/automovie/pull/7542) merged at [4f764eea89](https://github.com/samchon/automovie/commit/4f764eea895619f8015beabd85a7aee8c9db9815). Its remote branch was deleted. The one-time merge permission covered only [79e5c6b904](https://github.com/samchon/automovie/commit/79e5c6b9042cab78ede892acb0e8842055ba4cc7). Its [test-build](https://github.com/samchon/automovie/actions/runs/51948890610/job/160616126079) passed. The local watch reported zero errors on a mixed tree. Full acceptance remains open. The successor requires separate merge approval.

The draft opened with the [next ten commits](https://github.com/samchon/automovie/compare/79e5c6b9042cab78ede892acb0e8842055ba4cc7...d4c88a96540669115aff7980680c6c914bdd61d3) ending at `d4c88a96540669115aff7980680c6c914bdd61d3`. The [pre-commit inventory](next-working-tree.md) captured 410 additional product changes with rename detection, plus this tracked local README. That inventory reconciles the earlier 278 entries and records matching product digests across the branch switch. It describes the input to publication. Reconcile later commits before comparing it with the current checkout.

### Publication after the inventory

On 26 December 2026 at 22:11 KST, local HEAD, the tracking ref and [draft #7738](https://github.com/samchon/automovie/pull/7738) all pointed to [1624f00ae64616aea0253189fcf3be10e99856d7](https://github.com/samchon/automovie/commit/1624f00ae64616aea0253189fcf3be10e99856d7). This eleventh commit published the 410 product changes in one batch, with 307 modifications, 102 additions and one rename. Git recorded 19,655 insertions and 3,152 deletions. Nothing remained staged. Only this local README remained in Git status. Never reapply those changes, repeat the push or recreate the PR.

The 411 paths with rename detection disabled matched the pre-commit inventory in both directions. Four disk digests changed before publication for authorized diagnostic output, evidence corrections and whitespace. They belong to `AutoMovieGeometryLoftContract.md`, `IAutoMovieLoftViewFullSource.md`, `orientRotation.ts` and `addCurves.test.ts`. Compare the inventory with the [published changes](https://github.com/samchon/automovie/compare/d4c88a96540669115aff7980680c6c914bdd61d3...1624f00ae64616aea0253189fcf3be10e99856d7) before treating a difference as lost work.

The commit records syntax and relative import checks on 404 TypeScript files and the completed 22:09:32 KST watch pass. No new test or benchmark accompanied the snapshot.

The public PR body at 22:15 KST recorded four passes, one failure and seven pending checks. At 22:15:43 KST on 26 December 2026, [draft #7738](https://github.com/samchon/automovie/pull/7738) still pointed to `1624f00ae6`. Five checks had passed, including [test-build](https://github.com/samchon/automovie/actions/runs/51952448618/job/160627150153). [Evidence failed](https://github.com/samchon/automovie/actions/runs/51952448637/job/160627142923) and six checks remained pending. Recheck the [package jobs](https://github.com/samchon/automovie/actions/runs/51952448670) and [all checks](https://github.com/samchon/automovie/pull/7738/checks) on the live head.

The team closed 34 issues for published initial implementations and left 98 open. Use the final [checks and issues record](next-checks-and-issues.md) over earlier handover counts. Reconcile the live issues before taking further action. Verify outstanding acceptance separately.


## Archive from bb3da9fb79 and earlier

Everything below this line records earlier sessions. The former draft instructions, stop orders, branch names, role assignments, process IDs, test grants and issue counts describe those dates only. All former threads are retired. The [current reading order](#current-reading-order) above supersedes every earlier restart procedure.

---

## Resume draft #7542 here

Read the [public handover review](https://github.com/samchon/automovie/pull/7542#pullrequestreview-6513820530) posted at 19:17:12 KST on 2026-12-26 alongside the [draft #7542 body](https://github.com/samchon/automovie/pull/7542). The review records instructions only. Merge requires separate user approval.

Every role must read the [research findings and next checks](7542-research.md) before reassignment. The coordinator confirmed 18/18 reports from the six named research roles in the original team of 32 (6/6) and the additional read-only researchers (12/12). No reports were partial, missing, cancelled or still in progress. Track implementation, measurements and acceptance separately.

Start with three findings. Trace actual consumers before computing mass or repeating a pose or span check. For gait, compare the planted contact in world coordinates across cycle boundaries. For clothing, keep the 2D pattern and seams as the source, bind selected supports to the body, and check the physical and rendered meshes together after posing. Verify each proposed change in its owning package on the original inputs.

At 19:17:56 KST on 2026-12-26, local HEAD was `bb3da9fb79a770b5fd7004052182733e17da08aa` on `feat/stabilization-next-wave`, matching the remote-tracking branch and PR head checked at 19:16:06. No commits were ahead. Git listed 278 changes including this tracked README. Excluding the wiki leaves 277 paths (198 modified, 36 intent to add, five deleted and 38 untracked). Preserve all of them. The earlier 273-path inventory describes a different revision.

The shared type watch failed the pass begun at 19:16:23 KST with TS2339 at [drawWithSubsurface.test.ts:58](../../packages/render/src/internal/subsurface-scattering/drawWithSubsurface.test.ts#L58). The test calls `AutoMovieRenderInspection.visibleMaterial`, which the inspected type lacks. Reconcile the test and its owner before relying on another pass. The watch includes local edits.

At 19:19 KST, the [PR checks](https://github.com/samchon/automovie/pull/7542/checks) on `bb3da9fb79` showed four passes, seven pending and one failure (`evidence`). No unresolved review threads were listed. Recheck the live jobs. This snapshot leaves acceptance open.

### First inspection

1. Keep this local wiki and the existing checkout at `D:/github/samchon/automovie@performance`. Use PowerShell only, including scripts and hooks. Never invoke Bash, Git Bash or WSL. Never clone, create a worktree, amend, reset, restore, stash, rebase, clean, force-push or delete a lock. Keep the wiki local. Never merge without separate user approval.
2. Treat all previous assignments, file ownership and test grants as expired. Never contact or restart old agents or threads. Follow the latest user order. This handoff grants no execution or publication rights. Recheck Git, the live PR, running processes and the single shared type watch before assigning any writes or tests.
3. Every role reads the [root instructions](../../AGENTS.md), this entry, [operations](7542-operations.md), [working tree](7542-working-tree.md), [historical verification inventory](7542-evidence.md), [checks and issues](7542-checks-and-issues.md), the full current PR body and latest review instructions, then the [multi-agent rules](../../.agents/skills/multi-agent/SKILL.md) and every applicable root and package instruction, skill and linked rule. Read firsthand in full and repeat on scope changes. Include this order in each initial brief.
4. Use the [owner and dependency map](7542-slots.md) and [optimization agenda](7542-optimization.md) before a restart. Give one new coordinator exclusive control of pushes and test grants. Limit concurrent implementation owners to 16 and writers to one per file. Keep Evidence statement work on hold across all packages.

Optimization comes first. State paths, cycles, contacts and constraints. Let the common engine remove unnecessary work and compute only what the picture or a requested check needs. Templates may compose templates through pure declarations. Keep all calculation out of motion declarations and their helpers. Collect the full round and present causes to the user before repairs. Keep F1 clothed.

## Historical handoff at b355ab60b3

The following material preserves earlier decisions and recovery records. Dates, counts, grants and stop orders below belong to that handoff. Current user instructions and directly observed state take precedence.

## Before any work on [draft #7542](https://github.com/samchon/automovie/pull/7542)

Every supervisor, coordinator, worker, researcher, reviewer and auditor must personally read the following in full before starting work and repeat the reading whenever the scope changes. Include this requirement in every brief. A summary or another agent's reading cannot substitute for it.

1. Read the latest user orders, the [root AGENTS.md](../../AGENTS.md) and the `AGENTS.md` of every affected package and other [workspace member](../../AGENTS.md#workspace-members). User orders take precedence.
2. Follow the [root skill index](../../AGENTS.md#skills) and each member's local index. Read every applicable root and package `SKILL.md` and all linked rules that apply, including the [workflow](../../.agents/skills/development/workflow.md), [multi-agent rules](../../.agents/skills/multi-agent/SKILL.md), [every role](../../.agents/skills/multi-agent/every-role.md) and your role page.
3. For this handoff, include [prompting](../../.agents/skills/prompting/SKILL.md), [review](../../.agents/skills/review/SKILL.md) and [pull requests](../../.agents/skills/pull-request/SKILL.md). Read the [testing rules](../../.agents/skills/development/testing/SKILL.md) before interpreting checks.

Use PowerShell only. Never invoke Bash, Git Bash or WSL, even indirectly through a script or hook. Include this restriction in every brief.

The user authorized new delegates for the handoff only and an update to the #7542 body if necessary. Implementation remains stopped. This order grants no tests, Git writes, issue changes, other publication or merge. The [published text rules](../../.agents/skills/pull-request/published-text.md) keep local working records out of the PR.

Start the next session in one T3 context. Keep all newly authorized delegates under that session's single supervisor in the same context and checkout. Never contact, resume or adopt earlier threads or reuse their IDs, assignments, queued requests or grants. Work alone unless the user orders delegation.

### Find the handoff

The supplements are local and Git ignores them. If any are missing, use the corresponding section here.

| Local supplement | In this guide |
| --- | --- |
| [Operations and agent briefs](7542-operations.md) | [Team and verification rules](#team-and-verification-rules) |
| [Working tree by path](7542-working-tree.md) | [First inspection and inventory](#first-inspection) |
| [Evidence by clause](7542-evidence.md) | [Evidence backlog](#evidence-backlog) |
| [Checks and issues](7542-checks-and-issues.md) | [Published and local state](#published-and-local-state) and [issue register](#issue-register) |

### Team and verification rules

These rules describe how to resume if the user orders a team. They confer no assignments.

- The [supervisor](../../.agents/skills/multi-agent/supervisor.md) only communicates with the user, relays orders and starts or stops agents. Answer questions first, report briefly in Korean and delegate every other task, including opening files, running commands, analysis and verification.
- One [coordinator](../../.agents/skills/multi-agent/coordinator.md) records orders, assigns whole outcomes, resolves overlaps and checks reports against commits, runs and logs. Only the coordinator grants test slots and makes authorized pushes.
- Give each cause, contract and file one owner through verification and repair. [Workers](../../.agents/skills/multi-agent/worker.md) report to the coordinator, preserve other writers' edits and never push. Researchers investigate and report only. Reviewers inspect the work firsthand. A separate [auditor](../../.agents/skills/multi-agent/auditor.md) is read-only and requires a user order.
- The user set the #7542 cap at 16 implementation owners. [Count by thread ID](../../.agents/skills/multi-agent/slots.md#counting) while a run or command is unfinished. List supervision, coordination, documentation, website, research and audit separately until an agent takes implementation ownership.
- Local runs follow the one [start rule](takeover.md#rules-that-bind-everybody). Leave long cases and full suites to CI. Read the [shared type watch](../../.agents/skills/development/testing/running.md#type-checking). Never start a second watch or a separate local type check.
- Complete each [round](../../.agents/skills/development/workflow.md#rounds) before repair. Collect all test results, logs, renders and measurements. Show the user each failure, proven cause and contributing factors together. Fix all causes at their owners in one batch and repeat the full round on the original inputs. Preserve workloads, clocks, assertions, tolerances, lint, monitors, visual and physical gates and [the 120-second hang limit](../../config/src/internal/ledger/HANG_LIMIT_MS.ts).
- Keep declarations composable. Templates combine, primitives declare, the compiler joins and stores, and the engine [solves only what the base motion leaves unmet](../../.agents/skills/optimization/work.md#method). Prepare minimal curves and indices once, evaluate only the required segment and return [results with findings](../../.agents/skills/development/convention.md#results-and-errors). Keep the same general laws across rigs, motions and scenes.
- Report each outcome with its commit, check run and unverified items. Write repository material in English. Write no scratch, log or temporary files.

## Snapshot at 11:00 KST on 2026-12-26

The user stopped all delegates because T3 tasks launched from different contexts were locking each other. A second active-thread inventory then showed only the supervisor. Some interrupted messages were dropped. The later handoff authorization above supersedes the initial wiki-only instruction. The counts, checks, issue states and process observations below describe the stop. Later reports about pre-stop work are identified separately. All implementation and verification steps below require renewed orders.

Use the existing Windows checkout `D:/github/samchon/automovie@performance` on `feat/stabilization-next-wave`. A clone of the published head would omit one local commit, 273 working tree entries outside the wiki and this revision of the handoff. Git tracks this README but ignores new files under `.wiki/`. The [previous session](session-handover-pr7530-to-next.md) and the historical record below describe earlier staffing, branches and grants. The old `.wiki/phase-4/common.md` and lane pages are absent here. Do not repeat the merge or draft creation.

### Morning inspection commands

1. Complete the advance reading above. Read this page and the live PR body.
2. Run the read-only checks below. Verify the exact PR head, latest check logs and issue states separately on GitHub. The local `origin/...` ref can be stale. Compare the index, disk, local commits and remote head separately. The work stopped during edits, tests and measurements.
3. Preserve all files, including additions recorded with intent to add and deletions. Do not amend, reset, restore, stash, rebase, clean or force push. Do not remove T3 locks, old worktrees, backup branches or stashes. No scratch or log files. Verify that all imports and newly created files are included in the owning change before an exact-path commit.
4. Reconcile active processes and file ownership before issuing new assignments or test grants. Keep implementation status separate from verification.

```powershell
Set-Location -LiteralPath 'D:/github/samchon/automovie@performance'
git --no-optional-locks status --short --branch --untracked-files=all
git rev-parse HEAD origin/feat/stabilization-next-wave
git log --oneline --decorate -n 40
git diff --cached --stat
git diff --cached --ita-visible-in-index --name-status
git diff --name-status
git ls-files --others --exclude-standard
Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
  Where-Object { $_.CommandLine -match 'vitest|tsc.+watch|automovie@performance' } |
  Select-Object ProcessId,ParentProcessId,CommandLine
Get-Content -Tail 24 -LiteralPath 'D:/github/samchon/automovie-stabilization-material/type-watch.log'
```

The pre-handoff status contained 230 modified paths, 28 intent-to-add entries in the working tree column, two deletions and 13 untracked files. The ordinary staged diff was empty. The wiki edit adds one modified path. Recheck the live count before assigning files.

| Area | Entries before documentation | Files that can be missed |
| --- | ---: | --- |
| archetypes | 142 | 20 additions including `upperBlock.ts`, `declareCoat.ts`, `declareHoodie.ts`, `skirtPanels.ts`, `trouserPanels.ts` and detail builders. Check the deleted `ISkirtDraft.ts` and `ISkirtQuarter.ts` with their consumers. |
| compiler | 8 | Untracked `rig-reading/rigProperty.ts` belongs with the physics result migration. |
| geometry | 13 | Untracked `loft-solid/{loftBoxDistance,measureLoftTriangle,projectLoftTriangle,searchLoftSubtree}.ts` are imported by the candidate. |
| human | 20 | Untracked `body-correctives/listSwingVertices.ts`, `skin-rig/prepareHumanSkinEdges.ts`, `sampleHumanLipWays.ts` and its test. |
| kinematics | 21 | Untracked `mass-movement/prepareBearingReader.test.ts`, `preparePyramidSeparation.ts` and its test. |
| motions | 3 | `internal/handling/grip.ts`, Jump and Run tests. The original Grip test remains intact. |
| physics | 25 | Untracked `clearance/ISurfaceWitness.ts`. Separate surface queries from cord and rolling services. |
| website | 41 | Eight additions under `src/content/docs/sdk` plus guides, catalogue, layout, styles and smoke checks. |

### Published and local state

[#7530](https://github.com/samchon/automovie/pull/7530) was squash-merged as `91d0869e0bf7972819a6295621ebe68429e56b3f`. Draft #7542 starts at `a83490fdc9` on that tree and targets `master`. No merge of #7542 was authorized. The published head was `40255a4bf6d8494fbcba610b2354f7998a3c3c2b`. Local HEAD was `b355ab60b3bb3cf9643827597d9db7d4b185404d`, one commit ahead. Earlier thread reports use old branch SHAs. Follow the current history.

| Landed on the draft | Change |
| --- | --- |
| `9b443e3593`, `da0f3f5d7c`, `19ddccada0`, `8d9be639a2` | Rigid drawing contract, swing and held slip, loft and bone rays, pinned bends. These replace `edc2b19c8f`, `41da1c0206`, `6db2a9560d` and `0aacf5548b` respectively. |
| `a9ec54c4a4`, `3253026d63`, `f55c1da6ac`, `764d42142d` | Garment and dressing blocks, pending poses and named clearance pairs, common ground and kneeling order. |
| `3cf5be05f0`, `083660609e`, `1b7061504a`, `40255a4bf6` | Mass supports and held targets, physical support fixtures, beam and cloth results, indexed landings and signal traversal. |

The remote checks below describe `40255a4bf6` at 11:00 KST. Recheck pending jobs before using their results. The green build and test-build on `8d9be639a2` do not cover this head.

| Check | Observation |
| --- | --- |
| [build](https://github.com/samchon/automovie/actions/runs/51880144075), [test-build](https://github.com/samchon/automovie/actions/runs/51880144023), [host](https://github.com/samchon/automovie/actions/runs/51880144036) | All three logs show TS11880 at `packages/archetypes/src/internal/garment-assembly/scopeFormula.ts` line 8. The default branch handles `least`, `most`, `product` and `sum` without explicit switch cases. Preserve the recursive mapping when covering all variants. Geometry was terminated downstream in build and host. |
| [evidence](https://github.com/samchon/automovie/actions/runs/51880144027) | Failed in three packages. The log shows 86 kinematics and 39 physics failures. Four compiler entries on the published tree bring the count to 129. See the evidence section below. |
| [test-run](https://github.com/samchon/automovie/actions/runs/51880144047) | Rest passed. Human, archetypes, motions and engine were pending. The [earlier engine failure](https://github.com/samchon/automovie/actions/runs/51878097635/job/160390756551) belongs to `8d9be639a2`. |
| [website](https://github.com/samchon/automovie/actions/runs/51880144065) | Pending. Both Socket checks passed. |

The [11:06 KST readback](7542-checks-and-issues.md#published-checks) recorded website and archetypes passing on the same published head. Human, motions and engine were still pending. The website pass excludes the 41 local website edits.

The existing shared `test/` TypeScript watch was PID 38112. It was left running. At 10:58:00 it reported TS6196 for the unused `ILoftSolid` import in `geometry/src/internal/loft-solid/nearestLoftTriangle.ts` line 2 and TS2322 at `kinematics/src/internal/clearance-measuring/prepareReader.ts` line 121. The latter returns `ISolids` where `IReading` requires `findings`. Carry real findings through the reader. This watch sees uncommitted files and misses website and lint rules. Never start a second watch. No AutoMovie Vitest process appeared in the process snapshot. Check again, including other projects sharing this host.

### Issue register

The last user request before the stop was to close every issue whose initial implementation was published and register active work under campaigns. The interrupted publisher started with 25 open issues. Readback at handoff found 43 open, 20 new issues [#7543](https://github.com/samchon/automovie/issues/7543) through [#7562](https://github.com/samchon/automovie/issues/7562) and two closures. Verify parent links and current states before any further publication. Avoid duplicate issues.

| Record | What remains |
| --- | --- |
| [#5539](https://github.com/samchon/automovie/issues/5539) and [#5546](https://github.com/samchon/automovie/issues/5546) | Closed at 10:53 KST on implementation evidence. [#5578](https://github.com/samchon/automovie/issues/5578) stays open because full acceptance is its deliverable. #6050 and #6065 were already closed. |
| [#6960](https://github.com/samchon/automovie/issues/6960) and #7095 | #7099 still lacks the requested CI monitor for changed numeric assertions. The four obsolete suites are gone. |
| [#7146](https://github.com/samchon/automovie/issues/7146), #7156 and #7157 | #7278 still uses 512 sweep guide directions. #7279 retains the second modeller. #7280 still calls `holdSurfaceGirths`. Preserve photo recovery and the polygon human. |
| [#7543](https://github.com/samchon/automovie/issues/7543) | #7544 bearing, #7549 box, #7550 glass motion, #7551 tilt, #7552 planted feet, #7553 Grip, #7554 Jump and Run, #7555 cancellation, #7557 seat. |
| [#7531](https://github.com/samchon/automovie/issues/7531) | #7545 skin fields, #7546 loft, #7547 Human rig, #7548 cloth fitting. |
| [#7556](https://github.com/samchon/automovie/issues/7556) | #7558 animals and plants, #7559 vehicles, instruments and weapons, #7560 furniture, props and architecture, #7561 upper garments, #7562 lower and integrated garments. At 11:06 KST all five named #7556 in their bodies but lacked GitHub parent links. Reuse the existing issues. Check #7558 after publishing the local commit. |
| [#7292](https://github.com/samchon/automovie/issues/7292) and website | The publisher stopped before registering the remaining evidence groups and website refresh. Search again before filing, including website layout and catalogue verification. Reuse #7292 for evidence. |
| [#7532](https://github.com/samchon/automovie/issues/7532) and #7533 through #7541 | Existing stylized rendering and custom Human plan includes part factories in #7537. Keep the default path. #7529 is a separate strong-physics option. |

### Interrupted work by cause

The following are the last worker reports and working tree observations. Local probes and filtered tests cover only their named cases. Refresh them against the recovered tree. The supervisor ran no tests, type checks, renders or benchmarks during this handoff.

#### Compiled motion and contact

- #7549. At `3cf5be05f0` the ranked free turn at step 3 amplifies tiny mirror noise. The shorter bare lift shifts the root 3.345 mm, reaches both wrist limits and splits the arms by 30.46°. A residual-scaled damping experiment kept both drifts below 0.001° with the ranks intact. The warm start can also pick a hinge at its stop when the other rotation reaches the target.
- #7549 late report on the same commit. A separate two-legged mirrored pin control showed 9.422° spread with a free root and 13.033° with a fixed root. The offset site reversed the derivative at a straight hinge. The disallowed direction left both hinges at zero. Damping alone left 21.7° of free-root spread. Choosing the feasible second cosine branch in `warmPose` together with damping reduced the control's spread below 0.000001° and met both ranks. This was a diagnostic experiment. The disk had no pending pose-solve edit. Inspect `pose-solve/{warmPose,searchPose,stepRanks}` with fixed and moving roots and an asymmetric control.
- #7550 and #7551. Reproduce “hands a glass” in `AutoMovieCompilerStagingTrial.test.ts`. The last isolated trace at `3cf5be05f0` counted palm speed peaks after lead, lift, routing and settling. At 1.75 m the base case gave 1/2/2/3 and the bare case 2/4/4/4. Both 1.55 m cases gave 1/2/2/2. The right-hand approach gains a 38–45 mm lift at 0.9125 s. Check the left-hand target, trunk motion and shoulder before attributing all peaks to lifting. Trace `findEdgeLifts`, `playSteps` and `settleStep` separately from tilt and holder transitions. All four cases still need acceptance.
- #7552 and #7557. Recheck toe and heel slip, equal steps, double support and range changes in `keepRanges`, `solveSecond` and `wishMass`. The 0.42 m seat probe ended at root height 0.644 m against 0.846 m at 2.2 s. Floor height returned to 0.845986 m. Kneel declarations passed 2/2 on the change in `764d42142d`. The full local case exceeded 45 s. Check stored playback, signals and both horse sizes in CI.
- #7553. `3253026d63` passed eight focused target checks. `nearTarget` retains pending coordinates and `solidsAt` keeps explicitly named pairs. The opening declaration in `grip.ts` is experimental. Keep the original ball, rig, limits, timings and tests. No change to the starting pose in `AutoMovieMotionGrip.test.ts` or to `whole-body/FINGERS.ts` was authorized. In `f-average` at 39.8 mm radius the thumb proximal base overlaps by 0.444452 mm at entry. Compare rest, open request, solved open and playback. Downstream flexion cannot move that base. In `m-large` the fixed cupped spread leaves little-finger gaps of 3.618 and 1.199 mm at 36.8 and 39.8 mm radii. Independent forward kinematics found coupled endpoints and candidate clear paths with free spread at the same palm position.
- #7553 late report. Production `readState` confirmed two diagnostic `m-large` endpoints with +0.008 mm clearance on both segments. Straight sweeps to them penetrated by 2.41526 and 4.41524 mm. At 39.8 mm radius, curling before changing spread gave successive minima of +1.12682 and +0.008 mm. A separate 14-start probe at 36.8 mm found +0.00087 mm endpoints with 1.121 mm penetration in the direct sweep. Native selection still chooses the wrong branch. Full Grip remains unresolved. Check active columns, the shared intermediate joint, both contact and clearance rows in `solveMoment` and `pairRows`, then actual spans, both cut sides and the whole hand. No tuned witness angles or global unlocking.
- #7554 and #7555. Uncommitted `weighTargets`, `leadTargets`, `wishMass` and `simulateLoose` address separate failures. A prior root curve suppressed the flight preview. A distal attitude request became a full centre target. The regression expects takeoff and landing at 0.3 and 0.7 s instead of one 0.5 s target. Without earlier simulation, cancellation restarted at 0.54934555 s before the 0.6 s cut and joined heights 0.87495 and 0.88405 m. Verify both resume paths, Jump, Run, the final stand and exact findings. The test changes need review.
- Signal and Walk late report. Six of six focused cases passed at 10:49:09 KST on `40255a4bf6`. The earlier equivalence probe matched 80 signals and 63 walks. These checks do not establish full motion acceptance.
- #7544. In the 33.27 s prefix of the equal-height handshake on `8d9be639a2`, support checks used 51.7% of samples and clearance 16.1%. All 35,113 clearance batches built readers. At the 300th cold pyramid question on `083660609e`, 256 turned layouts and 300 distinct questions ruled out simple repetition. The uncommitted bearing reader and separator need a paired replay. Count cold solves and warm starts and compare every reserve, witness and ordered finding. Skip a futile pyramid solve only with a conservative separation proof using the actual scaled rows and residual allowance. Retain the original fallback and round-cone result. Further proposals include interval-local invalidation, certified support-region bounds and prepared subset readers. No full speedup was established.

#### Models, garments and website

- #7558. The local commit `b355ab60b3` passed 21 focused tests and its package evidence check. No visual verification. Keep low detail as default. High detail uses sketches and lofts while preserving sites, joints, skin weights, physical cells, frames and travel.
- #7559 and #7560. The original warning gate exposed missing roughness. The working tree supplies the existing finish explicitly. Check the bicycle saddle width after the first contour exceeded it by about 1.2%. Four car and bicycle cases passed. All 26 default declarations were compared, with explicit finish and bicycle ground differences. Furniture and architecture passed 12/13 and props 12/12 before the stool taper. Verify the underside, leg tops, arch opening and masonry split again. Breakable walls keep individual physical blocks. Final filtered runs were interrupted or queued.
- #7561 and #7562. Foundation `a9ec54c4a4` scopes IDs exactly once through `Garment.block`, joins directed ports by reversing the second side and orders `Dressing.layer` from inside out. Dress uses `Shirt.block(bodiceDraft, { attachedWaist: true })` and four `waist.<quarter>` ports in `G.QUARTERS` order. Preserve external names, asymmetric arcs, free openings and non-clothing layers. The foundation reported 26 new passes and 117 existing passes with one Trousers measurement cutoff. The upper comparison matched 12 prior drafts. Its SDK retry hit 44 s and the stand lacks the referenced trunk ring. Check patch placement. Lower passed 4/5 new cases. Trace the self-crossing waist section on the cylindrical test wearer before changing any fixture. The six missing block checklists cleared locally.
- Website. The 41 local edits include guides, catalogue, search and navigation. Reported checks include 31 filtered cases, 32 static pages, 1,800 links and fragments across 27 pages, landing and 22 guides at two widths, and skip links after controls load. Verify the full software catalogue smoke run, both themes, reduced motion, export, bundles and search on one head. Keep actual website results separate from dependency failures.

#### Performance experiments

Compare identical cold inputs. Keep diagnostics, geometry, order, solver gates, archive values and posed output intact. The timing pairs below are individual observations under load.

| Issue | Last result and missing check |
| --- | --- |
| #7545 | Geometry-only comparison based on `083660609e` matched raw targets, archive, diagnostics and three poses. CG calls fell from 319 to 223 and full rays from 937,783 to 715,513. Binding took 52.11 then 49.13 s. Three in-memory regressions passed. Repeat with memory measurements. The alternative sparse factorization changed stored entries despite the same residual gate. Keep exact reuse, previous blocker checks and ordered morph neighborhoods. |
| #7546 | 26 focused tests and 7,020 scalar and packet comparisons passed. All 18 contours and the packed surface matched. Full projections fell to 32.8 million but the uninstrumented candidate took 78.7 s against 77.3 s. It was slower in this pair. Measure run-to-run variation and investigate packet masks after query divergence before retaining the changes. |
| #7547 | Use registered `averageWoman`, contact off, 204,944 vertices. The first Human-only pair matched 401 raw targets, a 26,354,599-byte archive, ordered diagnostics and five posed arrays. Face preparation took 38.94 then 35.01 s. 24 selected tests passed in nine files. Recheck body binding, detached archive, eyelids, jaw and swing support. Keep Human and geometry measurements separate. |
| #7548 | The earlier `f5aa4b786b` baseline used boxer briefs then bra and all 1,440 sweeps. Static open joins compete with self-contact. A global clearance bound restricts gravity steps. Check seam gaps before welding and extension after welding. The uninstrumented run took 76.801 s. The earlier estimate put at least 36.879 s outside facet pressing. New frontier and witness changes need exact parity across ties, cuts, reversal and 19,500 surface reads at three scales. The goal remains below 30 s with a 20 s target. |
| #7548 late report | A separate instrumented baseline before edits used physics at `f5aa4b786b` and other inputs at `ed9702baca`. It took 95.704 s, including 45.161 s in `pressFacets`, with 1,440 sweeps and 6,298 extra coupled passes. Seam errors were 2.87962 and 9.63637 mm. Stretch reached 53.45% and 121.60%. Time outside facet pressing alone exceeded the target. Paired outputs and timing on the changed code remain unverified. |

#### Evidence backlog

On `8d9be639a2` [run 51878097636](https://github.com/samchon/automovie/actions/runs/51878097636) failed with 141 clauses across 59 documents. The initial classification was 84 implementation problems, 13 missing public failure tests and 44 proof gaps. `1b7061504a` addressed 12 beam and cloth clauses with nine direct Node probe groups and no Vitest run. Local evidence on the later shared tree reported 129 false clauses and zero graph errors. A subsequent audit confirmed that one of the 44 proof gaps loses findings. Count it once.

| Group | Scope and next check |
| --- | --- |
| Kinematics 18 | Sampling, clearance, load and motion measurement. The 20 ms peak reached 1 but the old judge reported 0.9375 and accepted a 0.97 limit. The trace returned a flat zero curve. Five new cases failed on the baseline. Finish `seenSeconds`, cell boundaries, `samplePlaced` and findings propagation. Where speeds are unavailable preserve breaches and report uncertainty. Review prism approximation and the BVH method. Preserve held versus tracking semantics in `searchFaults`. |
| Kinematics 18 | Skin keys, staging reports, following ties, contact steps, rolling, timing and touch search. Remove unsupported fixed cadence, per-read search and silent missing movement together. |
| Kinematics 6 | Coordinate allowances, tie carrying, work sharing, key passing and path timing. Preserve tolerances and integration findings. |
| Kinematics 4 plus the reclassified gap | Frame preparation, loose stiffening, movement writing and rig division. `loose-running/stopLoose.ts` reads only the value of `simulateLoose`, dropping findings. Check isolation and pruning without duplicating diagnostics across cancellation. |
| Physics 14 | Cord mechanics and rolling resistance plus compiler rig reading. 38 in-memory cases passed after the local changes. Review the overflow warning for flat sections and the default sampling description. Keep one writer for `modelRig.ts` and forward the report through `modelMaterials`. Preserve valid zero and extreme rescaling. |
| Physics 25 | Fluid, waves, geometry and wind names and defaults (10). Drag and influence inputs (5). Impact, mass, inertia and contents (6). Loose handling, simulation and pressing (4). Trace all consumers before changing public results. |
| Remaining proof 43 | Four compiler loading, storing and staging obligations and 39 kinematics service promises depend on matching checks. Recheck changed callers and tests before marking any promise true. |

The [clause inventory](7542-evidence.md#published-baseline) groups the 129 remaining clauses in 57 documents at `40255a4bf6` into 79 implementation problems, seven missing public failure tests and 43 proof gaps.

The [audit of packages skipped by the evidence workflow](7542-evidence.md#packages-skipped-by-the-evidence-workflow) found 3,533 explicit false clauses at `40255a4bf6`, including Geometry. These claims need verification and count toward neither the current 129 nor the earlier 141. Of the seven skipped packages, only Geometry belongs to the original #7292 scope. Film checks references only. Verify Archetypes, Motions, Compiler, Kinematics, Physics, Geometry and Film under #7292 and record the six additional packages separately. Preserve every predicate and obligation.

### Remaining constraints and acceptance after authorization

- The former session followed its [team and verification rules](#team-and-verification-rules).
- Keep F1 clothed. Record unverified appearance honestly. Preserve the scaffold workflow, photo recovery and polygon human. No case-specific behavior, arbitrary caches, mutable module caches, cross-package internal imports, exponentiation operator or host transcendental calls. Omit outside assets, external project attributions and co-author trailers.
- When authorized, verify dependencies, lint, shared watch and trailers before an [exact-path commit](../../.agents/skills/pull-request/commits.md) and coordinated push. Under the earlier issue order, close initially implemented issues after publication with SHA and actual checks. Keep pending verification explicit.
- Acceptance needs the same head for build, test-build, host, website, evidence, all unit suites and a fresh full review. Include the motions suite and all compiler cases. At `b355ab60b3`, the source defines 25 [staging trials](https://github.com/samchon/automovie/blob/b355ab60b3bb3cf9643827597d9db7d4b185404d/packages/compiler/src/services/AutoMovieCompilerStagingTrial.test.ts), 17 [partner cases](https://github.com/samchon/automovie/blob/b355ab60b3bb3cf9643827597d9db7d4b185404d/packages/compiler/src/services/AutoMovieCompilerStagingPartners.test.ts) and six [stored-motion cases](../../packages/compiler/src/internal/motion-archive/storedMotion.test.ts). The earlier handoff listed 16 partner cases. Two lacing tests each run for both starting hands. These are source counts, not passing results.
- The draft also lists the clothed Human review of the lower nape and bob part, remaining rig and engine checks, and 166 playable scenes. Start with idle, pour, walk, handshake and stop, then inspect 32, 100 and 166 scenes. See the local [phase 4 record](../phase-4/README.md), [motion catalogue](../phase-5/motion-showcase-catalog.md) and [architecture roadmap](../phase-5/next-pr-architecture-and-roadmap.md). These are future checks.

---

## End of the #7542 handoff

Everything below belongs to the #7530 archive, including statements of precedence, commands, agent IDs, caps, grants and merge instructions. None authorizes work in the new session.

## Archived instructions for the previous draft

The [#7530 transition record](session-handover-pr7530-to-next.md) describes the earlier handoff. Use the #7542 snapshot above for the current checkout.

## Historical stabilization record

Written on 2026-12-25. This is the one entrance to `.wiki`. Read this page and [phase-4/README.md](../phase-4/README.md). Where an older page says otherwise, these hold.

- **Pull request:** draft #7530, branch `fix/stabilization-phase-6`, folder `R` = `D:/github/samchon/automovie@performance`. It is called the first draft PR here.
- **Before it:** #7400 (first version of the engine) and #7528. #7528 was merged with only its type errors removed, and part of its work is open.
- **After it:** the later PR runs, stabilizes and optimizes. Its body: [pr-next-mission.md](pr-next-mission.md).
- `M` = `D:/github/samchon/automovie-stabilization-material`, a folder outside the repository.

**Nothing of the new engine was ever run as a whole.** "In" and "done" mean that somebody read the code and that its types were clean. Only F1, her skin and her hair were drawn.

## Goal of #7530

Only the first implementation is in scope. No test run, experiment, tuning, stabilization, optimization or evidence statement is started before #7530 is merged.

1. The first implementation is complete: nothing unsolved, `@todo`, empty or "later". The simplest standard form counts as implemented.
2. Hard-coding is gone from the old and the new code, by its causes, and lane `auditor` confirms it for every package.
3. What code alone can repair is repaired here. The later PR gets only what a run of the tests has to show.
4. Every issue whose code is pushed is closed. A missing case does not hold it open; see [phase-4/README.md](../phase-4/README.md).

## Principles

- **Least calculation.** A simple animation is enough. What a drawn curve shows is never calculated.
- **General laws only.** The same code serves a human, a horse and an excavator.
- **Each layer keeps its own field.** A template combines, a primitive declares, the compiler joins, the engine calculates.
- **Never refuse.** Every request returns its result together with its findings.
- **Whole round first.** All faults, grouped by proven cause, repaired in one batch.
- **Tolerances stand.** None is narrowed or widened to change a verdict.
- **Reconstruction from photos stays whole.** #7278, #7279 and #7280 stay open and are not asked again.
- The polygon human is never deleted. The gallery is deleted and does not come back for now. The workflow of the scaffold stays as it is. F1 is always clothed.

## How to work

- The supervisor talks with the user, in Korean and short, and passes orders on. The coordinator divides the work and alone pushes. An owner works through its lane without waiting.
- At most 16 main owners now (user cap set 2026-12-25 13:13 KST), at most 8 in the later PR, where tests run. Coordinator, auditor and issue closer do not count.
- A fresh agent gets three things: `phase-4/common.md`, its lane page and its name. Say in the brief that it uses PowerShell only and never Bash.
- **6 Non-Slot Evidence Agents on Ready `unit (rest)` Packages & 3D Tooling Check (user order 2026-12-26 03:41 KST):** Launched 6 non-slot agents authoring directory-glob `evidence.config.ts`, `.agents/skills/contracts/clauses.md`, and honest `predicate/**/*.md` across `exchange`, `host`, `viewer`, `evidence`, `recovery`, and `render` (`cli` queued after U1 honesty commit; zero `package.json`/`src/` edits, `evidence check` only); verified no scaffold change was warranted for external 3D tooling. See [user-orders/2026-12-26-0341-six-rest-predicates-and-3d-builds-check.md](user-orders/2026-12-26-0341-six-rest-predicates-and-3d-builds-check.md).
- **4-Way Parallel Holistic PR #7530 Review (user order 2026-12-26 03:33 KST):** Launched 4 parallel non-slot holistic PR `#7530` reviewers covering 100% of `origin/main...HEAD` (`kinematics-compiler`, `geometry-physics`, `human-render-film`, `archetypes-motions-cli`, writing `.wiki/phase-4/pr7530-review-*.md` only); every real loophole or improvement is immediately routed to its owning lane and executed before merge. See [user-orders/2026-12-26-0333-four-way-astra-holistic-pr7530-review.md](user-orders/2026-12-26-0333-four-way-astra-holistic-pr7530-review.md).
- On 26 December 2026 at 03:20 KST, the [research request](user-orders/2026-12-26-0320-aggressive-astra-analysis-and-wiki-preresearch.md) covered architecture, soundness, the [next roadmap](../phase-5/next-pr-architecture-and-roadmap.md) and [closure analysis](../phase-4/astra-pr7530-closure-analysis.md). That assignment allowed wiki research only and excluded source edits and Vitest.
- **True Unit-Test Refactoring (U1/U2/U3) & Fast-Cycle Immediate Push (user order 2026-12-26 03:09 KST; its push rule is replaced by the order of about 01:52 KST on 27 December 2026 above):** Refactor the 3 bloated E2E / Cartesian-sweep suites into true, fast, principled unit tests without weakening real quality gates across 3 disjoint lanes (`U1` `film-exchange` `cli`, `U2` `garments` `motions` `stagedCases`/`variationCases`, `U3` `human-parameters` top-5 slow `human` test files — TOP PRIORITY in 2-Token Vitest queue), and **push immediately once clean regardless of in-progress CI** for fast convergence cycles. See [user-orders/2026-12-26-0309-true-unit-test-refactor-and-fast-cycle-push.md](user-orders/2026-12-26-0309-true-unit-test-refactor-and-fast-cycle-push.md).
- **PR #7530 Merge Authorization, Scaffold Skills Audit & Audio/GIF Investigation (user order 2026-12-26 03:03 KST):** Explicit authorization to un-draft and merge PR `#7530` on our judgment once ALL optimizations, unit tests, CI checks, and final adversarial audit are 100% GREEN (then open the next Draft PR); dispatched `archetypes-doors` (`0c9ea293`) to audit and tighten every shipped scaffold skill under `.agents/skills/scaffold-prompting/SKILL.md`; Supervisor researching live audio/voice & GIF third-path tooling for verified scaffold/`README.md` updates. See [user-orders/2026-12-26-0303-merge-auth-scaffold-and-audio-gif.md](user-orders/2026-12-26-0303-merge-auth-scaffold-and-audio-gif.md).
- **PR #7530 Exit Criteria & Next-PR Clean-Room Motion Gallery Charter (user orders 2026-12-26 02:50, 02:55 & 02:56 KST):** Conquer ALL optimizations + ALL unit tests/CI checks inside PR `#7530` until only Realistic Human visual completion remains -> upon explicit user approval, merge PR `#7530` and open a new Draft PR for Realistic Human visual completion + free-form Motion visual debugging/gallery buildout using **composition + props** (never bloating `@automovie/motions` with many new primitives/templates, and strictly **ZERO** citation/attribution/mention of any external reference repo or external formats anywhere in code, comments, gallery, PRs, or commits). See [user-orders/2026-12-26-0250-pr7530-exit-and-next-pr-charter.md](user-orders/2026-12-26-0250-pr7530-exit-and-next-pr-charter.md).
- **Non-Slot Predicate Campaign Across All Contract-Ready Packages (user order 2026-12-26 02:37 KST):** Dedicated non-slot predicate agents authoring honest `- satisfied: true/false` statements for `physics`, `kinematics`, `film`, `geometry`, and `compiler` (ZERO `src/` edits, ZERO Vitest, 100% disjoint from active workers), followed by fixing any `false` findings. See [user-orders/2026-12-26-0237-predicate-all-contract-packages.md](user-orders/2026-12-26-0237-predicate-all-contract-packages.md).
- **Close All Remaining Evidence Gaps & Maximize 16-Slot Parallelism (user order 2026-12-26 02:28 KST):** Implement all missing engine primitives & structural fixes across 6 newly fanned-out disjoint lanes (E1 `kinematics-perf`, E2a `geometry`, E2b `geometry-hulls`, E3a `archetypes-doors`, E3b `archetypes-forms`, E3c `compiler-opt` — 9/16 active main slots) to genuinely close all 31 remaining `- satisfied: false` clauses across `motions` (2) and `archetypes` (29). Do not hold Fast-Push #9 for E1/E2/E3. See [user-orders/2026-12-26-0228-evidence-gaps-and-max-parallelism.md](user-orders/2026-12-26-0228-evidence-gaps-and-max-parallelism.md).
- **Full Go on Over-Computation Consensus (Phase 1 + Phase 2) (user order 2026-12-26 01:02 KST):** Execute Phase 1 Class-A purges + finite articulated `maxSpeed` and Phase 2 solver upgrades (`compiler-opt` `registerPasses.ts:262`, `kinematics-perf` artificial-box soundness fix + `placeUnits.ts:85` + `outlineSharedLoad.ts:21` + 5-check-certified Active-Set QP, `engine` `measureClearances.ts:100` + `solvePose.ts:27` + `correctSpans.ts:122` + `pairRows.ts:93` + `encloseSolid`/`mapLink`) on `fix/stabilization-phase-6` with deterministic unit tests and zero weakened guarantees. Do not hold Fast-Push #8 for Phase 2. See [user-orders/2026-12-26-0102-overcomputation-phase1-phase2-go.md](user-orders/2026-12-26-0102-overcomputation-phase1-phase2-go.md).
- **Realistic Human Deep Opt Issue & Over-Computation Architectural Debate (user order 2026-12-26 00:46 KST):** Launched read-only `human-opt-issue-researcher` (file GitHub Issue post-`389bfd9157`/`4a01dd1b6b` for adversarial zero-quality-loss review) and `overcomputation-architect` (audit "not a simulator / calculate as little as the picture needs" across `compiler`/`kinematics`/`physics`/`geometry` -> `.wiki/phase-4/overcomputation-architecture-audit.md`). See [user-orders/2026-12-26-0046-human-opt-issue-and-overcomputation-debate.md](user-orders/2026-12-26-0046-human-opt-issue-and-overcomputation-debate.md).
- **5-Package Evidence/Predicate Campaign (user orders 2026-12-26 00:27, 00:36 & 00:41 KST):** `predicate-archetypes` and `predicate-motions` author honest `- satisfied: true/false` statements under `packages/{archetypes,motions}/predicate/**/*.md` ONLY (zero source edits, zero Vitest); `predicate-compiler`, `predicate-kinematics`, and `predicate-physics` are narrowed (00:41 KST) to read-only `clauses.md`/`evidence.config.ts` reasonableness audits ONLY (no `predicate/` statements written yet while optimizations are actively landing). See [user-orders/2026-12-26-0036-five-package-predicate-campaign.md](user-orders/2026-12-26-0036-five-package-predicate-campaign.md).
- **Remove Arbitrary `15 MiB` Archive Size Ceiling (user order 2026-12-26 00:25 KST):** Remove the pre-Stage-7 `15 MiB` archive byte-size ceiling assertion in `prepareHumanAppearanceHead.test.ts:69` (Stage-7 `198,074` verts / `417` targets = `26.83 MiB` level 1; even nulling every target normal exceeds `15 MiB`) while keeping all real round-trip, integrity, and quality assertions intact. See [user-orders/2026-12-26-0025-remove-15mib-archive-cap.md](user-orders/2026-12-26-0025-remove-15mib-archive-cap.md).
- **Root Skills vs Package Skills Documentation Reform (user order 2026-12-25 23:33 KST):** Completed via 2 disjoint markdown-only lanes: `root-skills-editor` (`d3b6923d00`, 15 root skill files) and `package-skills-editor` (`850e83a6b8`, 31 workspace-member Markdown files). See [user-orders/2026-12-25-2333-root-and-package-skills.md](user-orders/2026-12-25-2333-root-and-package-skills.md).
- **Immediate Optimization Gaps & Strict Package/Module Boundaries (user order 2026-12-25 21:00 KST):** Fix every timeout/slowness (`AutoMovieGeometryLoftAssembly:190`, `BaseChecking:649`, `dressingRig:63`, `Trial`/`Partners`/`person-glass`/`cli/example*`) at its real algorithmic bottleneck — NEVER mask slowness by bumping timeouts. Strictly protect 4-layer package borders, module encapsulation, and `TS12028` across every commit before pushing. See [user-orders/optimization-gaps-and-strict-boundaries.md](user-orders/optimization-gaps-and-strict-boundaries.md).
- **5-Suite `test-run.yml` (`engine` Split) & Engine Unit-Test Bulletproofing (user order 2026-12-25 20:32–20:33 KST):** Split `.github/workflows/test-run.yml` into 5 suites (`human`, `archetypes`, `motions`, `engine` = `geometry`+`kinematics`+`physics`+`compiler`, `rest`) and bullet-proof unit tests across all 4 engine packages (both correctness loopholes AND deterministic flake-free optimization/complexity/reuse guarantee tests — especially `compiler`; call/record/piece counts, tree/cap invariants, byte conservation, lazy eval, early-exit bounds, never wall-clock timers) via 4 parallel read-only audits (`engine-audit-{geometry,physics,compiler,kinematics}.md`). See [user-orders/engine-5-suite-ci-and-test-bulletproofing.md](user-orders/engine-5-suite-ci-and-test-bulletproofing.md).
- **Real Human 5 Disjoint Domain Subagents (user order 2026-12-25 19:52 KST; supersedes 19:38 KST sculpt-only restriction):** Direct user order to `human-shape` to run 5 disjoint subagents under `packages/human/src/internal/` (`face-join`, `body-join`, `skin-surface`, `eye-brow-lash`, `scalp-hair`) covering both visual/sculpt/appearance perfection AND their domain `unit (human)` CI failures (ZERO file overlap, ZERO local Vitest, serialized captures owned exclusively by `human-shape`; `skin-and-hair` `dcb814da` stays parked so it never collides). See [user-orders/real-human-5-domain-subagents.md](user-orders/real-human-5-domain-subagents.md).
- **PR #7530 Charter & Follow-Up Mission (user order 2026-12-25 19:45 KST):** Conquer ALL non-evidence CI checks & unit suites (`build`, `test-build`, `website`, `e2e`, `unit (rest)`, `unit (motions)`, `unit (archetypes)`, `unit (human)`) plus Real Human perfection inside PR #7530. Defer visual debugging & gallery buildout across all `archetypes` and `motions` to the follow-up mission after PR #7530 merges.
- **Realistic Human Stage 6 + Stage 7 inside PR #7530 (user order 2026-12-25 17:26 KST; overrides earlier decoupling):** Complete Stage 6 + Stage 7 ("Every person": men, other builds, other ages — closed, natural bodies across admitted parameter sets) sculpt/form inside PR #7530. Zero tolerance: never break package/module borders, never whack-a-mole, never monkey-patch, never hard-code — universal standard laws only, published anthropometric references only (zero copyleft), clothed captures serialized via `phase-4/f1-drawing.lock`.
- **CI-driven first-implementation optimization (user order 2026-12-25 15:44–15:49 KST):** Completed Wave 1 across all 19/19 packages (`cf646f0c6c`), followed by `562eb3927a` (37 additional stabilization/lint/unit commits pushed to `origin/fix/stabilization-phase-6`; 79/95 open issues closed, 16 open; `test-build` `51760274383` PASSED on CI).
- **Abolish E2E tests (user order 2026-12-25 16:18 KST; refined 16:23 KST):** Completely abolish `test/src/e2e/`, `test/src/fixtures/e2e-template-sdk/`, all `test_e2e_*`/`test_sdk_*` scenarios, `packages/human/vitest.e2e.config.ts`, and all `.agents/skills/**` / `AGENTS.md` instructions pointing to `test/src/features` or E2E suites; keep a slim `.github/workflows/e2e.yml` solely for pack -> scaffold install -> build verification (zero Playwright/Chromium/FFmpeg/renders/test_e2e/test_sdk), keep `test/tsconfig.json`, `test-build.yml`, `scripts/sdk.ts`, and `tsc --watch` 100% intact.
- **Fast-push & Full Wave 2 Optimization (user order 2026-12-25 18:49 KST; its push rule is replaced by the order of about 01:52 KST on 27 December 2026 above):** Execute [wave-2-performance-plan.md](wave-2-performance-plan.md) systematically across all slow packages. Major high-confidence optimization/fix batches may be pushed immediately once `M/type-watch.log` shows `Found 0 errors` after the last commit and `pushcheck.py` passes cleanly (`BROKEN 0 / RISK 0 / LOOK 0 / WAITS 0`), without waiting for older slow CI runs (`562eb39` `test-run`) to finish.
- **Strictly 2 Vitest tokens under `workflow.md` ONLY (user order 2026-12-25 18:34 KST + addendum; the number is replaced by four, one per package, by the order of about 10:07 KST on 27 December 2026, see [takeover.md](takeover.md)):** At most **2 lanes** simultaneously hold a local Vitest permit (1 worker/lane; **individual `-t "..."` test functions ONLY — NEVER whole files/suites**; **hard 30–60 s cutoff** — abort/kill immediately on slow tests and record timeout; keep existing `test/` `tsc --watch` PID `19820` untouched — NEVER start a second one). Mandatory `workflow.md` discipline (ZERO whack-a-mole): 1 whole diagnostic round -> group ALL failures by proven cause -> 1 cause-grouped batch repair -> 1 whole verification round. Active tokens: **0 / 2 active (paused while `D:` holds `0.52 GB` free)**. ALL OTHER LANES: **ZERO local Vitest** (code reading + CI + `M/type-watch.log` + `phase-4/f1-drawing.lock` captures for Realistic Human only). Types come from the one shared watch, lint from CI.
- Never write to the archived threads of older sessions: a message revives old work.

## State

- **Checkpoint `37e0e3d9be` (FAST-PUSH #15 — 12 commits to `origin/fix/stabilization-phase-6`, 2026-12-26 05:03 KST):** `pushcheck.py` **`BROKEN 0 / RISK 0 / LOOK 0 / WAITS 0`**, `0` clean-committed TS errors in `M/type-watch.log`, **`0` new upgraded static lint hits** (including `TS10321 [no-unsafe-finally]`, `TS12028`, `TS12909`, `TS13456`, `TS16345`, host `Math.*`). Includes:
  - **`unit (rest)` 100% Green Fix:** `3e189e74eb` (`test-and-tools` `admitViewerClock.ts` preserves `/cannot advance/u` refusal prefix -> `19/19 PASS`).
  - **Massive Predicate Milestones Across Engine + Human:** `e28197a2bd` (`compiler-opt`: **`packages/compiler/predicate/` = `47/51 true`, `0` code-level false clauses**, `48/48 PASS`!), `f1ffbf62bd` (`physics`: Wave 5 **`249 true / 51 false`**, `C3 60/60`, `C2 57/60`, `23/23 PASS`, unblocked `readDampingRatio` & `findPass`), `2c5dbc15ba` + `a0122b35ca` + `ee127a759f` + `317b2cc6ce` (`kinematics-perf`: Waves 4 & 5 **`441 true / 91 false`**, `C1 0`, `C2 26`), `49f1ed46ba` + `e26a7698ce` + `37e0e3d9be` (`geometry`: Waves 5–7 **`1,224 true`**, 7 more files at 100%), `a89d772a9c` (`geometry-bend`: all 11 kinematics-cited tolerance files + 9 `@reference` files + render predicates, `19/19 PASS`), `2307162ddc` (`human-parameters`: all 6 `packages/human` evidence bugs + 3 WeakMaps, `27/27 PASS`).
  - **Live GitHub Actions on `37e0e3d9be`:** `build` `51840667253`, `test-build` `51840667262`, `e2e` `51840667335`, `website` `51840667259`, `test-run` `51840667279`, `evidence` `51840667412`.
- **Prior Checkpoint `49176d4d0a` (FAST-PUSH #14 — 8 commits, 2026-12-26 04:49 KST):** **5/5 non-rest checks GREEN:** `build` (`51839050167`), `test-build` (`51839050154`), `e2e` (`51839050136`), `website` (`51839050187`), and **`unit (archetypes)` (`160265416307`) ALL PASSED**; `unit (rest)` (`160265416804`) had ONLY 1 regex mismatch (`initializeViewerTransport.test.ts` -> fixed in `3e189e74eb`). Includes:
  - **All CI Blockers Cleared:** `989c794d5a` (`archetypes-forms` all 6 `TS10321 [no-unsafe-finally]` fixes in `packages/host/` -> clears sole `70348e9222` `test-build`/`build` blocker!), `4bbdbdc5b6` (`geometry-bend` `bendModel.ts` exact uniform link width -> fixes sole `unit (archetypes)` `stemBend2` 1-ULP failure, `natureModels.test.ts` `1/1 PASS`!), `9f85506af7` (`engine` `layApproaches.ts` chronological start order fix for `StagingTrial`!).
  - **5th 100%-Satisfied Package (`cli`) + Massive Evidence Bug Fixes:** `d0dc83e295` (`archetypes-doors` **`packages/cli` `88/88` `0` false**, joining `motions`, `archetypes`, `film`, `evidence`!), `ce71682941` (`test-and-tools` `packages/viewer` 7+4 contract bugs + 5 public suites `79/79 PASS`, `519/628 true`), `90ae8c161d` (`film-exchange` `packages/exchange` 7 contract bugs `117/117 PASS`), `6936cd60ba` (`geometry-bend` Partition B Wave 2 `28/28 PASS`, `+53` true), `49176d4d0a` (`geometry` Partition A Wave 4 `+89` true, 5 finite-input guards).
  - **Live GitHub Actions on `49176d4d0a`:** `build` `51839050167`, `test-build` `51839050154`, `e2e` `51839050136`, `website` `51839050187`, `test-run` `51839050138`, `evidence` `51839050157`.
- **Prior Checkpoint `70348e9222` (FAST-PUSH #13 — 12 commits, 403 files, 2026-12-26 04:38 KST):** `unit (rest)` (`160261267537`) PASSED; `test-build`/`build` had ONLY `TS10321` in 6 `packages/host/` files (all 6 fixed in `989c794d5a`). Includes:
  - **All 3 `97902ee439` `test-build`/`build` Lint Fixes:** `1c94e574ee` (`physics` `catenaryCurvatureBound.ts` `TS13456`), `9189d6c16c` (`compiler` `checkCompilation.ts` `TS12909`), `29b640087f` (`human` `placeHumanMouthTeeth.ts` `TS12028`).
  - **Engine CI Blockers Fixed:** `ca88a38749` (`engine` `placedUnknowns.ts` 6-DOF `meet: "surfaces"` -> clears sole `kinematics` `BaseChecking` failure `1,865/1,865` + `openForRaise.ts` -> clears `compiler/raiseFrames.test.ts`!).
  - **8/8 Runtime Evidence Graphs Complete + Massive Evidence/Bug Wave:** `6fd38bb8dd` (`predicate-human` — 8/8 runtime packages!), `fffe6b44b3` (`garments` **`packages/evidence` `68/68` 100% SATISFIED!**), `f702bffc84` (`archetypes-forms` all 7 real `packages/host/` data-loss/path-escape/leak bugs fixed!), `ec7b283b93` (`compiler-opt` all 6+ `packages/recovery/` `NaN`/domain-guard bugs fixed!), `70348e9222` (`render-surfaces` ALL 36 remaining `packages/render/` module-level `WeakMap`/`WeakSet`s eliminated via stateless symbol slots + `buildSceneConstruction` `maxPoints` draw-fault!), `904118e9b1` (`kinematics-perf` Wave 3 `-21` C3), `a81ff4b44e` (`physics` Wave 4 `223 true`), `d34330e666` (`geometry` Partition A Wave 3 +87 predicates).
  - **Live GitHub Actions on `70348e9222`:** `build` `51837755873`, `test-build` `51837755855`, `e2e` `51837755877`, `website` `51837755864`, `test-run` `51837756270`, `evidence` `51837755879`.
- **Prior Checkpoint `97902ee439` (FAST-PUSH #12 — 27 commits, 503 files, 2026-12-26 04:19 KST):** `unit (rest)` (`160253869962`) & `website` (`160253767937`) PASSED; `test-build`/`build` had ONLY 3 lint lines (all 3 fixed in Fast-Push #13); `unit (archetypes)` (`160253870143`, 8m 15s) had ONLY 1 single failure out of 6,950+ tests (`natureModels.test.ts:125` `stemBend2: 30.000000000000004` vs `30` -> routed to `geometry-bend`!). Includes:
  - **Review #1 (`geometry` + `physics`):** `d38e598a3b` + `ae094119de` (`geometry` B3 fold-pruning, B4 predicate underflow, scratch isolation, 3 conic transcendentals, Imp #1–#3, `anchoredPhases.test.ts` regex, 4 inherited `WeakMap`s), `e18b5fb00a` + `532c4e9319` (`geometry-bend` B2 circular/oval wrap closure), `050a3fa5c9` (`physics` B1, B5, B6, Imp #4/#5).
  - **Review #2 (`archetypes` + `motions` + `cli` + `config` + `.github`):** `b3651179b1` (`archetypes-forms` B2 `DoubleScull`, B3 `Tightrope`, predicate freshness, `56/56 PASS`), `687943a18a` (`garments` B4 `runStagedCasesBucket` all-case declaration check + witnesses), `16792dee0c` (`motions-acts` B6 host-Math removal in `runHelpers`/`walkHelpers` + Strike/Handling test tightenings), `ed678c5ecb` (`config` `.cjs`/`.mjs`), `25a0ef3b09` (`.github/{test-run,website}.yml`).
  - **Review #3 (`human` + `render` + `film` + `exchange` + `viewer` + `recovery`):** `8f9039304f` + `b2a394892c` + `05073017cf` (`human-parameters` B1–B4, B7, B9, Imp #2), `4b6030e49c` (`render` B7+B8 `WeakMap`/`WeakSet` removal), `cdc5f2506e` (`film` Imp #1/#4), `97902ee439` (`exchange` B5+B7), `9808c12c89` (`viewer` B6+B7), `167762221c` (`recovery` B7).
  - **Review #4 (`kinematics` + `compiler`):** `eee2e4af9e` (`engine` B1 `solveSecond.ts` carried shared clearance, B6 `checkSeams.ts` narrow zero-ramp exemption, `joinSpan`/`openForLift`), `e1418e0316` (`kinematics-perf` B2–B4 + Imp #4/#5), `7f0f68cd33` (`compiler-opt` B5 archive grammar, Imp #1–#3, `modelCords.test.ts` exact catenary sagitta).
  - **7/7 New Evidence Packages:** `f815c7a183` (`evidence`), `7adb70ad52` (`exchange`), `b9fb4fbdf1` (`viewer`), `8773a35da7` (`host`), `e76b88db57` (`recovery`), `e6241f2ad9` (`cli`), `e8a8c4b864` (`render`).
  - **Live GitHub Actions on `97902ee439`:** `build` `51835453152`, `test-build` `51835453115`, `e2e` `51835453150`, `website` `51835453104`, `test-run` `51835453079`.
- **Prior Checkpoint `42f3b7c527` / `f815c7a183` (FAST-PUSH #11 — 18 verified commits + `evidence` baseline, 2026-12-26 03:53 KST):** 6/9 checks GREEN (`test-build`, `build`, `e2e`, `website`, `unit (rest)` ~4m, `unit (archetypes)`). `unit (engine)` (`160243773022`, `M/ci-f815c7a183-engine/`): `physics` **933/933 GREEN**, `geometry` `6,529/6,530` (sole failure fixed in `d38e598a3b`), `kinematics` `1,864/1,865` (sole `BaseChecking` failure routed to `kinematics-perf`), `compiler` `modelCords.test.ts` fixed in `7f0f68cd33` + `raiseFrames.test.ts` & `StagingTrial` routed to `engine`. Includes:
  - **Predicate 100% Milestones:** `80fd7c8e32` (`test-and-tools`: **`packages/film/predicate/` = `216 / 216`, `0 FALSE`**, `53/53` PASS; joining `motions` 423/423 and `archetypes` 1,554/1,554!), `1d206b35d4` (`kinematics-perf` Wave 2 `-100` false clauses -> `392` true), `9faf84ff53` (`geometry` Partition A Wave 2 `+64` predicates, 3 `engineLoftContract` `NaN` bugs fixed), `15f6d0895b` (`physics` Wave 3 `170/300`), `f815c7a183` (`packages/evidence` baseline).
  - **Urgent `0c3c9c9833` CI & Closure Soundness Fixes:** `3f24eaa338` + `9e3c297866` (`kinematics-perf` Phase-I LP + Recession-Cone QP `17/17 PASS` + `2^-48` / `±65536` / `placeUnits`), `70e43381cc` (`engine` `MotionAddition.raise` `3/3 PASS` + `Contact.handOver` `cut` `PASS` + `checkSeams`/`placeOfHold`/`reachHeights`), `02154913bc` (`motions-acts` `Workout.squats` 3/3 PASS), `24cf4edc45` (`physics` `d=1e-5` thin cut + `CordMechanics` `1e200` + `partBody` PSD `6/6 PASS`), `55b59cdd82` (`geometry` subnormal normal + permutation-invariant `modelFills`), `40734b6c48` (`geometry-bend` `wrapAngles` `1e-20` guard `13/13 PASS`), `977f342ad4` (`compiler-opt` `ArrayBuffer` own-property traversal `11/11 PASS`), `b495156222` (`garments` `createBelt` exact oval perimeter + Steiner thickness `17/17 PASS`), `f65cf938c2` (`garments` U2 review tightenings), `11e3c8ac4c` (`human-parameters` U3 review tightenings, default `120_000` timeouts restored), `42f3b7c527` (`film-exchange` `cli` Blocking #5 + `CLI_EXAMPLE_FULL` `3/3 PASS`), `e4b2223fe2` (`archetypes-doors` `$scaffold-prompting` polish), `e339f86dbe` (`human-shape` Review #3 B7 + Imp #3).
  - **Live GitHub Actions on `f815c7a183`:** `build` `51832293315`, `test-build` `51832293321`, `e2e` `51832293363`, `website` `51832293398`, `test-run` `51832293337`, `evidence` `51832293352`.
- **Prior Checkpoint `0c3c9c9833` (FAST-PUSH #10 — 21 commits, 626 files, 2026-12-26 03:31 KST):** **6 / 9 CI checks 100% GREEN!** `test-build` (`51829696202`), `build` (`51829696197`), `e2e` (`51829696225`), `website` (`51829696207`), **`unit (rest)` (`160235514070`, ~5 min down from `55m 43s`!)**, and **`unit (archetypes)` (`160235514806`, ~11 min, ALL `6,938+` tests GREEN!)** ALL PASSED. `unit (engine)` (`160235514776`, `M/ci-0c3c9c9833-engine/`): `physics` **1,088/1,088 GREEN**, `geometry` `6,509/6,510` (`anchoredPhases.test.ts` regex routed to `geometry`), `kinematics` all 9 fixed in `3f24eaa338`+`70e43381cc`, `compiler` `modelCords.test.ts` routed to `compiler-opt` + `StagingTrial` routed to `engine`. Includes:
  - **U1 (`8f01a077fe`, `film-exchange`):** `packages/cli` shipped examples `54m 38s -> 33.08 s` seq / `~9 s` parallel (`29/29 PASS` across all 6 files).
  - **U2 (`ba5c848757`, `garments`):** `packages/motions` `variationCases >960 s -> 1.42 s` (`5/5 PASS`), `runStagedCasesBucket` `~2,800 -> ~195` plays across all 177 families + 9 cross-proportion cases (`423/423` intact).
  - **U3 (`af265736a4` + `1efa8e5d9c`, `human-parameters`):** `packages/human` top-5 slow test suites refactored (`prepareHumanLidTargets` `150.3 s -> 454 ms`) + `installModelSkin.test.ts:178-203` identity-before-mutation fix.
  - **`archetypes-forms` (`39a38d8cee`):** All 52 `8a34a38290` `unit (archetypes)` + 4 `website` smoke failures fixed & verified 100% PASS + all 9/9 passing Bucket A predicates flipped -> **`packages/archetypes/predicate/` = `0 FALSE` (`100% SATISFIED`)!**
  - **`archetypes-doors` (`0c3c9c9833`):** Full `$scaffold-prompting` + audio/GIF audit across 44 files (`13/13 PASS` in `3.50 s`).
  - **Engine & Predicate Wave Commits:** `a246118b65` (`engine` 5-group kinematics + `Exchange.handshake`/`Travel.follow`/`Shooting.charge` PASS), `786632983d` + `db394f68e8` (`motions-acts` `Travel`/`Aquatic`/`Shooting`/`HeldTool`/`Handling`/`Juggling` PASS), `400ddce242` + `ea92911feb` (`compiler-opt` `90/90` PASS, `43/51 true`), `cedcaea054` + `7de27ae599` (`physics` `21/21` PASS, `169/300 true`, C3 purity `60/60`), `e143c2a0d6` + `8663a5dddc` (`geometry` + `geometry-bend` `47/47` + `36/36` PASS, `ViolationCollector` bugs fixed), `046921c55c` (`test-and-tools` `film` Wave 1 `10/10` PASS, `72/72` `no-subject-knowledge`), `5e611ecd93` (`kinematics-perf` `133/133` `no-subject-knowledge = 0 FALSE`), `human-shape` Round 4 (`fc19345693`, `eb6dbd0781`, `90ffd77411`, `89e1166bbc`), plus `predicate-geometry` (`e881906e5f`+`15a2f921f9`) & `predicate-kinematics` (`196659a9eb`, **5/5 predicate agents complete!**).
  - **Live GitHub Actions on `0c3c9c9833`:** `test-build` `51829696202`, `build` `51829696197`, `e2e` `51829696225`, `website` `51829696207`, `test-run` `51829696203`, `evidence` `51829696205`.
- **Prior Checkpoint `8a34a38290` (FAST-PUSH #9 — 67 commits, 1,030 files, 2026-12-26 03:00 KST):** `test-build` (`51825766114`), `build` (`51825766297`), `e2e` (`51825766253`) PASSED; `website` (`51825766145`) had 4 archetype smoke regressions (all fixed in `39a38d8cee`); `unit (archetypes)` (`160222891413`) `6,886/6,938` (9/9 Bucket A PASSED, all 52 fixed in `39a38d8cee`); `unit (engine)` (`160222891068`) `geometry` 100% GREEN, `physics` 100% GREEN, `kinematics` 6 failures (4 `c86188fa38` `MassSupport` routed to `kinematics-perf`, 2 `MotionAddition.raise` routed to `engine`). Includes:
  - **7 / 7 Phase-9 Blocking Soundness Fixes** (`b1dce949c7` `engine`, `38f28babba` `physics`, `40bdeff283` `geometry`, `c86188fa38` `kinematics-perf`, `7be88ee87a` `human-parameters`), archived in [phase-4/phase9-astra-audit.md](../phase-4/phase9-astra-audit.md).
  - **100% of Over-Computation Phase 1 + Phase 2** (`b72d1f4c48`, `c6b84d9244`, `b1c11584e4`, `ade1ff098d`, `00d06925ff`, `7eaa0562fc`, `ee62b78dea`, `742b5daf4d`, `7fb469818a`), including `storedMotion/person-glass` `46.4 s` PASS (`8.87×`) and `excavator-pipe` `12.3 s` PASS.
  - **100% of Issue `#7531` Pure Net-Gain (6/6)** (`0b9593e21c` + `7be88ee87a` `98 KB` relief ring buffers & master clone, `846a4102de` + `40bdeff283` `geometry`, `98e9d46030` `relaxHumanSkinShift`), archived in [phase-4/issue-7531-astra-review.md](../phase-4/issue-7531-astra-review.md).
  - **Physics Underwear 5.7× Breakthrough** (`0446251886` + `38f28babba`, `-118.68 mm -> 0.00000 mm` penetration), **Human CI fixes** (`7c6a6fe962`, `1f40410e0c`, `c0060ccd13`, `c69db95778` hair-inside-head cleared, `4699e1b8f0`, `26c3b877c0` shoulder/bust), **Archetypes 100% CI Ready** (`f170d1106e` `createBoatArchetype`), and **Motions contact-release overlap fixes** (`8a34a38290`).
  - **Evidence/Predicate Closure & Engine Primitives:** `packages/motions/predicate/` = **`423 TRUE / 0 FALSE`** (E1 `37a1215980` + `110d86810f` + `cfdfaade04`); `packages/archetypes/predicate/` = **`0` boundary / `0` hidden-calculation `false`** (only 9 Bucket A CI-reverify left — E2a `2e51c0912e` + `342c540084`, E2b `903a51c3ee` + `aefcf3db63` + `64c8b1aace`, E3a `e4f11c2fe6`, E3b `bff27db592`, E3c `26e0509ecd`); plus `predicate-{compiler,physics,film}` (`a483a18f19`, `00b6466300`, `c8b4204fd1`) archived in `.wiki/phase-4/predicate-{compiler,physics,film}-summary.md` and dispatched to `compiler-opt`, `physics`, and `test-and-tools`.
  - **Live GitHub Actions on `8a34a38290`:** `test-build` `51825766114`, `build` `51825766297`, `e2e` `51825766253`, `website` `51825766145`, `test-run` `51825766338`, `evidence` `51825766252`.
- **Prior Checkpoint `d7d2963f66` (FAST-PUSH #8 — 22 commits, 152 files, 2026-12-26 01:15 KST):** `test-build` (`51812950182`), `build` (`51812950196`), `e2e` (`51812950404`), `website` (`51812950185`) **ALL 4 PASSED**; `unit (archetypes)` `6,844/6,846` (sole 2 fixed `f170d1106e`); `unit (engine)` `geometry` `6,465/6,465`, `physics` `901/901`, `kinematics` `1,801/1,802` (sole 1 fixed `c6b84d9244`), `compiler` `storedMotion` `411.45s -> 101.12s`, `StagingTrial/hands a glass` `271s -> 26.94s` (`10.06×`); `unit (rest)` 8/9 packages `6,129/6,129` GREEN (ZERO OOM, only `cli` examples); `unit (human)` `323/332` (`prepareHumanSkinSurface` `-43.5%`, `buildHumanCaptureSurvey` `-45.7%`); `unit (motions)` `Fight` `>960s -> 34.5s` (`>28×`), `Reach` `300.4s -> 47.4s`, `Posture` 5/5 PASS.
- **Prior Checkpoint `5800ea4073` (FAST-PUSH #7, 2026-12-26 00:18 KST):** 33 commits, 243 files: `website` `51805852118` **PASSED** (`9m 55s`); `test-build`/`build`/`e2e` had 1 sole `TS17113` line (`modelState.ts:144`, fixed `8bc4249425`); `unit (archetypes)` `160159361028` (`13m 40s`) **`6,840/6,846`**, `0` timeouts; `unit (engine)` `160159361327` (`17m 09s`) `physics` **`901/901`**, `geometry` `6,457/6,458`, `kinematics` `1,795/1,796`, `person-glass` `411.45s -> 78.15s` (`5.3×`), `StagingTrial` `403.3s` (`hands a glass` `5.75×`, `lifts a box` `5.43×`); `unit (rest)` `160159361360` (`14m 24s`) 8/9 packages GREEN (only `cli` OOM -> fixed `457f735b16`); `unit (human)` `160159361397` (`40m 08s`) `321/332` files (`2,237 passed / 15 failed / 4 unfinished / 34 skipped`).
- **Prior Checkpoint `7bb2856fdb` (FAST-PUSH #6 — `website` 100% Ready + `test-build`/`build`/`e2e` 100% Lint-Clean + `physics` 894/894 + `geometry` 100% + `kinematics` 100% + 150s `human` & 45m `motions` Speedups + 54-File `archetypes` Wave 2 to `origin/fix/stabilization-phase-6`, 2026-12-25 22:50 KST):** **28 commits** since `805e76e342` (233 files; `pushcheck.py`: `BROKEN 0 / RISK 0 / LOOK 0 / WAITS 0`, `0 edited and uncommitted`; `10:50:09 PM - Found 0 errors` overall; `0` `TS12028`/`TS13456`/`TS16345`/`TS16744`/host-`Math`/boundary violations):
  - `website`/`cli` (`444d2273cc`, `d0be24b898`), `physics` (`b197b67eff`, `6af7ce28e6`), `geometry` (`bc9c85dc3b`, `e619831990`, `2d0a7ae81a`), `geometry-hulls` (`e65f853c79`, `57b518ee88`), `engine` (`b0cf2c6d87`, `9c31e420c3`, `dcffa72b03`), `kinematics-perf` (`e1b9aeddee`), `compiler-opt` (`52947a7be7`, `4f5c815627`), `motions-acts` (`46bde391c7`, `0e28b57280`), `human-shape` (`d937bc69ed`, `b8bc5ec7ba`, `830237acd7`, `2d5fa09fcd`, `192f349199`, `b18cc36e36`, `b2d7736dd2`), `human-parameters` (`70ada9e016`, `01cb0ed616`, `7bb2856fdb`), `archetypes-forms` (`14cb8af900`).
  - Live GitHub Actions on `7bb2856fdb` (`7bb2856fdb1049cafabd7ee8e129e33523fefdbf`):
    - `test-build`: `51795111040` (`queued`)
    - `build`: `51795110956` (`queued`)
    - `e2e`: `51795111108` (`queued`)
    - `website`: `51795111143` (`queued`)
    - `test-run` (5 suites `[human, archetypes, motions, engine, rest]`): `51795110947` (`pending`)
    - `evidence`: `51795111008` (`queued`, expected until `#7292`)
  - Active main slots: **3/16** (`geometry`, `geometry-hulls`, `render-surfaces`). Archived perf & audit summaries consolidated into [phase-4/README.md#reading-the-ci-profiles](../phase-4/README.md#reading-the-ci-profiles), [phase9-astra-audit.md](../phase-4/phase9-astra-audit.md), and [predicate-campaign-summary.md](../phase-4/predicate-campaign-summary.md).
- **Prior Checkpoint `805e76e342` (FAST-PUSH #5, 2026-12-25 22:21 KST):** **29 commits** since `0099d6ad0d` (354 files): `website` (`51791578558`) passed `Checked every archetype and every replaced producer`, photo checks, and 31/31 unit tests (only 6 CSS contrast lines remained, fixed in `444d2273cc`); `unit (engine)` (`160114045304`, `17m 15s`, `M/ci-805e76e342-engine/`) hit `physics` `893/894` (sole failure fixed in `6af7ce28e6`), `geometry` `6,427/6,436` (all fixed in `2d0a7ae81a`+`57b518ee88`+`e619831990`), `kinematics` `1,775/1,777` (fixed in `b0cf2c6d87`+`9c31e420c3`), `compiler` Round 1+2 100% green except `stage.test.ts:272` (fixed in `4f5c815627`); `unit (archetypes)` (`160114045798`, `22m 29s`, `M/ci-805e76e342-archetypes/`) dropped `247 -> 95` (-62%, `Headphones` 100% PASSED, `MovingWalkway` `240.3s -> 157.7s`).
- **Prior Checkpoint `0099d6ad0d` (FAST-PUSH #4, 2026-12-25 21:31 KST):** **29 commits** since `4ac7b31d60` (419 files): `unit (engine)` (`160096587948`, `16m 44s`, `M/ci-0099d6ad0d-engine/`) passed `LoftAssembly:190`, `BaseChecking:649`, `SurfaceRolling`, `dressingRig` 9/9, `rigids:1262`, all 62 physics Batch 1+2 tests (`kinematics` `2,015/2,016`, `physics` `863/865`, `geometry` `8,070/8,080`); `unit (archetypes)` (`160096588390`, `21m 32s`, **ZERO OOM**, `5,937 passed`, `M/ci-0099d6ad0d-archetypes/`); `unit (rest)` (`160096588254`, `33m`, **9/10 packages 100% GREEN**, only `cli` 5 human-staging examples); `website` (`51785517111`) passed all 19 earlier producers and exposed final 20 producers (all 20 fixed in `e6ff61afbf` + `3e9639ad11`).
- **Prior Checkpoint `4ac7b31d60` (FAST-PUSH #3, 2026-12-25 20:36 KST):** **19 commits** since `c0b1155200` (127 files): `test-build` (`51778937374`), `build` (`51778937331`), `e2e` (`51778937341`) PASSED; `website` (`51778937335`) passed all 15 `1cce43a628` equipment producers and failed only on remaining catalogue `Smoke test` rows (fixed in `9ca6215811`..`a0e65e3ce5` + `5581f5dc0c`); `unit (engine)` (`160073662234`, `20m 18s`) `geometry` `6,362/6,362` (1 timeout fixed in `b95f371bb7`), `physics` `805/806` (1 failure fixed in `8f6634db3f`), `kinematics` `1,738` passed (`BaseChecking`/`SurfaceRolling` fixed in `2d13b6d148`); `unit (human)` (`160073662214`, `40m 30s`, ZERO 960s watchdogs) improved `105/50 -> 70/34` (`2,166` passed, traces in `M/ci-4ac7b31d60-human/fail-extract.txt`).
- **Prior Checkpoint `c0b1155200` (2026-12-25 19:44 KST):** 79 commits since `562eb3927a`; `test-build` (`51772505031`), `build` (`51772505107`), `e2e` (`51772505123`) PASSED; `website` (`51772505164`) passed all steps except 15 equipment producers in Smoke test (fixed in `1cce43a628`); `unit (rest)` (`160053123907`, **16m 47s** — >2x faster!) passed 7/13 packages 100% green (`config`, `evidence`, `exchange`, `film`, `kinematics`, `recovery`, `viewer`) and saved full ledger/log to `M/ci-c0b1155200-rest/`; `unit (human)` (`160053124337`, **50m 06s**, 2,116 passed / 105 failed across 50 files / 10 unfinished — predating `a67a43cce9`..`4ac7b31d60`) saved ledger/log (`17846017026`) to `M/ci-c0b1155200-human/`.
- **Prior Checkpoint `562eb3927a` (2026-12-25 18:07 KST):** 37 commits (`cf646f0c6c..562eb3927a`, 259 files); 79/95 open issues closed (16 open); `build` (`51760274382`), `test-build` (`51760274383`), `e2e` (`51760274400`) PASSED; `unit (rest)` 7/13 packages 100% green (CI profiles consolidated in [phase-4/README.md#reading-the-ci-profiles](../phase-4/README.md#reading-the-ci-profiles) and [wave-2-performance-plan.md](wave-2-performance-plan.md)). Wave 2 PASS (10/11): `geometry-hulls` (`507c28404b`), `human-parameters` (`84ca4fe688`), `motions-acts` (`13111314cb`), `film-exchange` (`0b64fb74a9`), `render-surfaces` (`c0b1155200`), `geometry` (`a6eb8b0ec7`), `compiler-opt` (`a0bc0ce33e`), `skin-and-hair` (`f2e8a292cd` — PARKED), `physics` (`8c996a404a`), `engine` (`04c94dccd5`).
- #7528 was merged as `fb12690ff6` on 2026-12-25 at its head `75ab52e71e`. The new branch starts from it with a clean tree and one empty commit.
- **CI on `75ab52e71e` (`fix/stabilization-phase-5`):**
  - `build` (`51717448488`): PASSED.
  - `test-build` (`51717448536`): type check passed; `scripts/sdk.ts` failed on `packages/recovery/photo/runtime/structures/PHOTO_DETECTOR_FAILURE_REASONS.ts exports PHOTO_DETECTOR_FAILURE_REASONS outside the root`.
  - `website` (`51717448492`): compiled and exported 25/25 pages; `pnpm run bundles` failed because `/(docs)/layout` and `/(docs)/[[...mdxPath]]/page` carry `@automovie/recovery` and `@automovie/recovery/photo` on first load.
  - `e2e` (`51717448473`): `pnpm run lint` in the generated production failed with 11 errors in 6 files: `no-duplicate-imports` (TS16345) in `packages/cli/scaffold/production/src/examples/{dialogueShot,livingBeat,mugBeat,socialDuet,walks}.ts` (10 errors) and `TS1294` (`export namespace sdkCommand` under `erasableSyntaxOnly`) in `test/src/fixtures/e2e-template-sdk/internal/sdkCommand.ts:43`.
  - `evidence` (`51717448560`): FAILED (expected until #7292 in the later PR).
  - `test-run` (`51717448485`): `unit (archetypes)` failed; `unit (human)`, `unit (rest)`, `unit (motions)` in progress at startup.
- **CI on `fb12690ff6` (`master`):** `website` (`51718045738`) passed Type check, Prepare export and Unit tests, then failed at `Provision photo models` with a transient HTTP 503 from `raw.githubusercontent.com` fetching `body-v1.json.gz` (`downloadPhotoModel` in `packages/recovery` has no retry on 503; even after passing that step, `bundles` would fail for the same reason as `51717448492`).
- **Hard-coding:** the search passed every package but `human`, before much of the code changed again.
- **Issues:** 95 are open since the bulk closing after the merge of #7528; `publisher/open-now.md` lists each with what is left.
- **Pictures of F1:** `M/pictures/f1-skin-hair-e99acd9503/`. The repairs after round 11 were never drawn together.
- The edits of four files of the former walk (`kinematics/src/internal/human-{support,travel}`) are never committed or deleted. Copies: `open-walk-edits.patch` and `open-walk-edits-2.patch`.
- The local branch `backup/performance-local-0436` and the entries of `git stash` hold unfinished work of earlier campaigns. Only the user decides on them.

## Order

1. The coordinator starts the watch and reads the state. Then all lanes but `human-names` begin at once.
2. Each lane closes its items. `engine` settles the two frame words first. `geometry` ends before `physics` touches its trigonometry.
3. The renames: `sites` item 5, when both motions lanes, `archetypes-forms`, `archetypes-doors` and `garments` have ended. `human-names`, when the three other human lanes have ended.
4. `auditor` gives its verdict on every package, on the closed items and on `recovery-whole.md`.
5. Types 0, the pre-push check read whole, push, CI. `build`, `test-build` and the types of `website` have no error. Pushes before that go the same way.
6. Merge on the user's word. `issue-closer` closes what is left. The later PR opens.

## Lanes

| Lane | Work | Waits for |
| --- | --- | --- |
| motions-travel | **CI-opt Wave 1 PASS** (`ff3bc1b1b7` — `recheck-opt-motions` PASS) | |
| motions-acts | **Active — `423/423` predicates (`0` false), `786632983d` + `db394f68e8` committed (`Travel`/`Aquatic`/`Shooting`/`HeldTool`/`Handling`/`Juggling` PASS)** | |
| engine | **Active — `a246118b65` committed; diagnosing 5 isolated `motions`/`StagingTrial` items + `MotionAddition.raise`** | |
| kinematics-perf | **Active — `5e611ecd93` (`C1=0`); fixing urgent `c86188fa38` `MassSupport` regression + 20 Wave 2 C4 files** | |
| compiler-opt | **DONE — `400ddce242` + `ea92911feb` (`90/90` PASS, `43/51 true`, `0` TS errors; IDLE)** | |
| physics | **Active — `cedcaea054` + `7de27ae599` (`169/300`, C3 `60/60`); verifying Wave 3 on Token #1** | |
| geometry | **Active — `e143c2a0d6` (Partition A Wave 1 `47/47` PASS); queued for Partition A Wave 2** | |
| geometry-bend | **DONE — `8663a5dddc` (Partition B `36/36` PASS + 3 cross-lane `@reference` citations; IDLE)** | |
| sites | **ALL 5 ITEMS + `motions` staged follow-up DONE** (`05e00b9b11`..`f918fd6cbd`, `537c602d30`) | |
| archetypes-doors | **DONE — `.wiki/phase-5/motion-showcase-catalog.md` + `0c3c9c9833` (44 `$scaffold-prompting` files, `13/13` PASS; IDLE)** | |
| archetypes-forms | **DONE — `39a38d8cee` (all 52 CI failures fixed + 9/9 Bucket A flipped -> `0 FALSE` in `packages/archetypes/predicate/`; IDLE)** | |
| garments | **DONE — U2 `ba5c848757` (`variationCases >960 s -> 1.42 s`, `~2,800 -> ~195` plays; IDLE)** | |
| render-surfaces | **WAVE 2 PASS (`ff10401f27`)** | |
| render-media | **CI-opt Wave 1 PASS** (`265f8c7526`, `46b6d74b53`, `be3931904d`) | |
| film-exchange | **DONE — U1 `8f01a077fe` (`packages/cli` `54m 38s -> 33.08 s` seq / `~9 s` parallel, `29/29` PASS; IDLE)** | |
| human-shape | **Active — Round 4 commits landed (`fc19345693`, `eb6dbd0781`, `90ffd77411`, `89e1166bbc`); running Round 4 showcase captures** | |
| skin-and-hair | **PARKED (avoid collision with `human-shape`)** (`f2e8a292cd`) | |
| human-parameters | **DONE — U3 `af265736a4` + `1efa8e5d9c` (`prepareHumanLidTargets` `150.3 s -> 454 ms` + identity-before-mutation fix; IDLE)** | |
| human-names | **DONE** (`48b5ed2418`) | |
| test-and-tools | **Active — `046921c55c` (`film` Wave 1); verifying `film` Wave 2 (`216/216`) on Token #2** | |
| coordinator | division, pushes, CI, Vitest token arbitration | |
| auditor | **Pass 1 DONE** (`phase-4/pass-1-audit.md`) | |
| issue-closer | issues on GitHub | pushes |

### Per-package reviewers (19 workspace members, user order 2026-12-25, non-slot)

| Package | Reviewer | Status |
| --- | --- | --- |
| `kinematics` | `review-pkg-kinematics` / `recheck-pkg-kinematics-2` | **PASS** (`e6bb685350`) |
| `website` | `review-pkg-website` / `recheck-pkg-website` | **PASS** (`c4974fec06`) |
| `test` | `review-pkg-test` / `recheck-pkg-test` | **PASS** (`f53d2f07af`, `53cd6697e2`) |
| `config` | `review-pkg-config` / `recheck-pkg-config-final` | **PASS** (`52f1f5a5f9`, `0b895da9b6`) |
| `evidence` | `review-pkg-evidence` / `recheck-pkg-evidence-2` | **PASS** (`98374865ec`) |
| `cli` | `review-pkg-cli` / `recheck-pkg-cli` | **PASS** (`cfc9936d13`) |
| `viewer` | `review-pkg-viewer` / `recheck-pkg-viewer` | **PASS** (`92f4ce5f15`) |
| `render` | `review-pkg-render` / `recheck-pkg-render-3` | **PASS** (`05f926a6e3`) |
| `film` | `review-pkg-film` / `recheck-pkg-film-2` | **PASS** (`cfce148af3`) |
| `exchange` | `review-pkg-exchange` / `recheck-pkg-exchange-2` | **PASS** (`10f6d404ce`) |
| `host` | `review-pkg-host` / `recheck-pkg-host` | **PASS** (`e43b03b6ca`) |
| `recovery` | `review-pkg-recovery` / `recheck-pkg-recovery-3` | **PASS** (`1025740785`) |
| `geometry` | `review-pkg-geometry` / `recheck-pkg-geometry` + `stagec` | **PASS** (`9ab72fc5c9`, `328a81542e`, `5ba9ad8595`) |
| `physics` | `review-pkg-physics` / `recheck-pkg-physics-3` | **PASS** (`65c1c4d988`, `86fa8ab6d7`, `9d5f8b0ea8`) |
| `compiler` | `review-pkg-compiler` / `recheck-pkg-compiler` | **PASS** (`d3c7d04c35`, `13a001f735`) |
| `interface` | `review-pkg-interface` / `recheck-pkg-interface` | **PASS** (`7048eca58a`, `328a81542e`) |
| `motions` | `review-pkg-motions` / `recheck-pkg-motions-2` | **PASS** (`5fba24b51e`, `e750e6ff2d`, `f918fd6cbd`, `0b895da9b6`, `537c602d30`) |
| `archetypes` | `review-pkg-archetypes` / `recheck-pkg-archetypes-2` | **PASS** (`232db14cc1`, `ea029451b6`, `d073bcaef4`, `4ad9a0dd6b`, `82d58fa689`, `09ec98149a`, `1c05bdff41`) |
| `human` | `review-pkg-human` / `recheck-pkg-human-2` | **PASS (100% coverage, 0 skipped files)** (`e13afed10e`, `48b5ed2418`, `6f890b2d45`..`e4a60dafc8`, `3c56670573`..`796ab1c8b1`) |

## Tools

- **Type watch:** in `test/`, `pnpm tsc --watch --preserveWatchOutput`, output to `M/type-watch.log`, as a process of its own (`handover/coordinator/startwatch.ps1`). Exactly one runs. It reads the disk and not the commits, and does not cover `website`.
- **Pre-push check:** `handover/coordinator/pushcheck.py`.
- Only `.git/index.lock` blocks a commit.

## Where to find what

| Place | Content |
| --- | --- |
| `phase-4/clearing.md` | log of the clearing: decisions, what was read, open lines. The lane pages cite its lines |
| `phase-4/plan-deviations.md` | where the code differs from the plan, by package |
| `phase-4/missing-laws.md`, `least-calculation.md`, `group-1.md` to `group-5.md` | the laws, their costs, their agreed design |
| `phase-4/missing-parts.md`, `cases-for-the-tests.md` | decisions on single issues; cases still to be written |
| `phase-4/next-draft.md`, `next-draft-body.md` | notes for the later PR |
| `phase-4/nothing-to-draw.md` | an open question to the user |
| `phase-4/studies/` | reviews and studies, one for each field |
| `engine/`, `oss/`, `human/`, `hardcoding/` | design of the engine, research, lists of hard-coding |
| `handover/<name>.md` and `handover/<name>/` | notes of earlier owners: traps, tools, saved scripts. History where a lane page says otherwise |
| `handover/user-orders/` | standing orders of the user, with their words |

</details>
