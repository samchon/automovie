# Machine-use protocol

One shared machine. At most one machine-heavy run at a time: workspace or package builds,
capture sweeps, benchmark/timing runs, multi-package vitest runs, `pnpm test` in `test/`.

Before starting a heavy run, read this file. If another worker holds an active slot, do other
work first — never idle-wait. To take a slot, append a line and close it when done:

```
[<start ISO time>] worker=<name> op=<what> state=active eta=<minutes>
```

Close by editing your line's `state=active` to `state=done` with the end time. Query the lock
only over lines that start with a real date (`grep '^\[2'`): the example above never matches.

Type-error checks are exempt: everyone reads `/type.watch.log` freely. Nobody runs `ttsc`.
Single-file vitest cases and `gh`/`git` calls are light and need no slot.
[2026-12-09T22:10+09:00] worker=motion-visual op=capture-batch-1 state=done end=22:22 (start logged at 22:10 as an estimate; the line was first written with a wrong future end, corrected)
[2026-12-09T22:22+09:00] worker=motion-visual op=capture-batch-2(walk,run m-average; crouch; everyday-seat; floor; striking-kicks) state=done end=22:47 (stopped unfinished; folded into the next round's single batch)
[2026-12-09T22:47+09:00] worker=motion-core op=cpu-profile-batch(motions: sprint, collider-placement, brace, mount, face, handling) state=done end=23:07
[2026-12-09T23:09+09:00] worker=tests-ci op=repro-5017(knights, talking-hands, shoulder-greeting; one process each, 300 s cap) state=done end=23:23 (shoulder-greeting profile printed nothing: the worker log waited on the blocked main thread; rerun re-queued after motion-core) (audit round 7: appended before motion-core verify-batch-1, which started second at the same minute; repros done 23:15; one in-process profile of shoulder-greeting runs to 23:25 at the latest, a hotspot diagnosis that sharing the machine does not invalidate; closing then)
[2026-12-09T23:09+09:00] worker=motion-core op=verify-batch-1(motions: arm-trajectory units, body-fit, walk pace, custody, scene, flight/base/grip/style cases, mount, face with in-process profile) state=aborted end=23:18 (yielded to tests-ci repro-5017, started second; re-queued)
[2026-12-09T23:23+09:00] worker=motion-core op=verify-batch-2(motions: arm-trajectory units, body-fit, walk pace, custody, scene, mount, face profiled; flight/base/grip/style/gesture/guard cases) state=done end=23:34
[2026-12-09T23:33+09:00] worker=motion-everyday op=verify-batch-1(motions: Mat, standing kinds, Workout, StandingTransitions, Exchange, Tasks work craft, restGoal, touch act) state=done end=23:42
[2026-12-09T23:42+09:00] worker=motion-core op=verify-batch-2a(motions: arm-trajectory units, body-fit, walk pace, custody, scene, mount, face profiled; rerun after a config import failure; then gesture and style cases) state=aborted end=23:47 (aborted by the supervisor: stacked on an active watch pass, free RAM 0.26 GB; re-queued after the pass completes)
[2026-12-09T23:54+09:00] worker=motion-combat op=verify-capture-batch(vitest: StageFight, Melee, Grappling, Reaction, StrikeKick, Fencing, Firearm, Strike, Sport, athleticsClock; capture: stage-fight, athletics --verdicts --views) state=done end=00:30 (three vitest passes, then capture --verdicts, then a draw of the four playable cases with CHROME_PATH at the local chromium-1234)
[2026-12-09T23:44+09:00] worker=tests-ci op=vitest gallery src/checks/sceneChecks.test.ts (single file; written after the fact, audit round 11) state=done end=00:00 (1 passed in 912 s, transform 86%: slow under the active watch pass, not hung; from now on vitest runs only outside a watch pass and with a slot line)
[2026-12-10T00:32+09:00] worker=motion-combat op=vitest(StageFight, Melee, Fencing, Firearm, StrikeKick: skip edits) state=done end=00:32
[2026-12-10T00:34+09:00] worker=motion-visual op=capture(motions: mat, dance --verdicts) state=done end=00:39 (dance 4/4 pass; mat: every set a 46-60 mm foot slip, decline replanned at -1 m; reported to motion-everyday)
[2026-12-10T00:52+09:00] worker=tests-ci op=vitest gallery src/archetypes/ArchetypeRegistry.test.ts (single file; watch pool idle since 23:58) state=done end=00:55
[2026-12-10T00:54+09:00] worker=motion-combat op=vitest(StageFight, Grappling: dominant-hand rows; written after the fact at 00:56) state=done end=00:56 (4 passed, 2 skipped; watch pool idle since 23:58)
[2026-12-10T01:04+09:00] worker=motion-visual op=capture(archetypes: bird, snake, fish, aircraft, helicopter, insect, flower, grass, shrub) state=done end=01:12 (process killed by generation stop, capture incomplete; zero output under media/capture; batch to be re-run under a new slot once the type-watch pass completes and the watch is down)
[2026-12-10T01:31+09:00] worker=motion-core op=vitest(verify-batch-3 inherited + queued edits) + bake(scene talking-hands) state=aborted end=01:45 (opened during an active watch pass, ordered aborted; worker then cancelled in the campaign downsizing; closed by the supervisor)
[2026-12-10T01:54+09:00] worker=research-rebaseline op=vitest-rebaseline(motions: sprint-start, body-fit, fitAuthoredHumanPose, everydayBrace, everydayGesture, arm-trajectory-quadratic) state=done end=01:58 (6 files, 28 passed, 222.63 s total, tests 64% / transform 27% / import 10%)
[2026-12-10T01:59+09:00] worker=motion-core op=vitest-closeout(humanStrokeArm, prepareHumanTimedInfluence, repeatHumanPhases, prepareHumanPostureRawTranslated, readHumanArmFrameGrid, body-fit exterior, base footwork) state=done end=02:02 (7 unit files 21/21 passed; base footwork 2/3 passed, unfinished #5003 heel-roll test failed -> reverted unfinished #5003 half-piece)
