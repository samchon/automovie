# PR #5016 scope and dependencies

## Scope at the December 13 intake

The [PR](https://github.com/samchon/automovie/pull/5016) and the [dossier](dossier.md#accepted-issues-by-owner) name the same 189 inherited issues. Add [#5101](https://github.com/samchon/automovie/issues/5101), its 14 work items and [#5117](https://github.com/samchon/automovie/issues/5117). The regression table assigns each of these 205 issues once. GitHub listed 237 open issues on 2026-12-13 KST. The remaining 32 are the [27 Human exclusions](dossier.md#excluded-realistic-human) and #5118 through #5122 under #5084. #5056, #5098 and #5115 are pull requests. The seven Human closures by #5056 and superseded #3185 have already left the count.

| Record | What carries forward |
| --- | --- |
| [24 merged issues](dossier.md#merged-into-a-concrete-issue) | All are closed. Keep each row's scenario at its destination, including the two handoffs to #4951 and #4965. Check #4902 under #4973 and #4905 under #4895 even where a tracker shows the original child closed. |
| [24 other closures](dossier.md#closed) | All remain closed. The [later handoff](https://github.com/samchon/automovie/pull/5016#pullrequestreview-6296080832) and current #5101 supersede the dossier's three-film rerun. Keep #4850, #4983, #4985, #4988 and example publication outside the PR. Reproduce grip, armour, framing, overlap and preview failures on repository fixtures. |
| [Owner handovers](../README.md#handover) and [requests](dossier.md#cross-owner-requests) | The dossier retains 145 dated requests, 28 without a four-digit issue reference. Match by caller, case, body, time and revision, including support, entry, contact, render and bake reports. Recheck unresolved cases at their owners. File a distinct uncovered cause through the campaign's authorized issue process. |
| [Migration pause](https://github.com/samchon/automovie/pull/5016#pullrequestreview-6306066609) | Use the [consumer inventory](../result-refactor-handoff.md) for the earlier cut, not as a current checkout manifest. The duplicate `opened` declaration in [insertion](../../packages/motions/src/internal/object-affordances/operation/operateLongInsert.ts) is gone at `e98077fedb`. The Human syntax exception at `50baf16c39` grants no further Human work. |

## Issue DAG

Read each row from left to right. Every input supplies a specific capability or required check to each consumer. A consumer can exercise an existing implementation before its input issue closes. Issues without incoming edges have no identified in-scope prerequisite. GitHub's blocker fields were empty. The edges come from issue bodies and the linked consumers. The tracker table adds acceptance edges only.

| Inputs | Consumers | Required result |
| --- | --- | --- |
| #4861 | #4862 #4867 #4869 #4871 #4872 #4873 | The named captures and body sweeps need a working harness. This is a verification dependency. |
| #4862 | #4872 #4875 #4881 | Use the public template surface for the affected families. #4862's final vocabulary audit also checks replacements. |
| #4867 | #4872 | The extended key needs a valid swivel. |
| #4872 | #4878 | The shadow case needs an extension without target contact. |
| #4869 | #4886 | Hand-to-face needs own-body clearance. Dominance #4866 is closed. |
| #4865 #4875 | #4885 | Exercise and dance acceptance needs style, manner, seed and skill variation. |
| #4908 | #4942 | The [grapple cases](../../packages/motions/src/executable/cases/grappleCases.ts#L54) consume the clinch grip. |
| #4978 #4979 | #4970 #4971 #4973 #5012 | [#5013's order](https://github.com/samchon/automovie/issues/5013) requires the transport and timing contracts for these regressions and cleanup. [Arm placement](../../packages/motions/src/internal/arm-placement/trajectoryArmGoal.ts#L116) selects a transport before playback. #5011 and #4909 are closed. |
| #5026 | #5058 | Preserve single module identity across the new ES entries in the [installed SDK](../../test/src/fixtures/e2e-template-sdk/test_sdk_module_identity.ts). |
| #5028 | #5059 #5099 | The [flight reader](../../packages/motions/src/internal/nonhuman-transport/aircraft-motion/readPropeller.ts#L30) needs a bound joint. Gallery needs the stock entities for the seven laws named in #5099. |
| #5029 | #5045 | The [quadruped](../../packages/archetypes/src/animals/AutoMovieArchetypeQuadruped.ts#L278) needs head carriage for its facial joints. |
| #5099 | #5100 | The same [inventory test](../../gallery/src/scenes/data/SCENES_ENTITY.test.ts) covers entity and legged laws. Reconcile each [unstaged reason](../../gallery/src/scenes/data/UNSTAGED_ENTITY_LAWS.ts) with available rigs. |
| #4882 #5008 | #5017 | Restored records and the single scenes job are needed to count all bake failures and timeouts. |
| #5005 | #5017 #5018 | Both issues list green master. This is a release check. Diagnose the website and installed composition independently of master. |
| #5116 | #5102 #5106 | [Performance](../../packages/motions/src/perform/AutoMovieMotionHumanPerformance.ts) and [camera precheck](../../packages/render/src/internal/camera-inspection/precheckFilmCamera.ts) consume typed findings. |
| #5116 #5102 | #5117 | Finish the existing [result contract](../../packages/interface/src/errors/IAutoMovieResult.ts) through producers, readers and fixtures. Use `value` for the actual fallback or null. The earlier validation name and `data` spelling are superseded. |
| #5103 #5104 | #5107 | Check closed geometry and accepted units throughout [driven expressions](../../packages/render/src/scene/AutoMovieRenderHumanCartoon.ts#L113). |
| #5102 | #5108 #5113 #5114 | Preserve admitted intervals, support, contact and warnings through [gait cuts](../../packages/motions/src/internal/locomotion/walkCuts.ts), seated overlays and standing exits. |
| #5116 #5102 #5103 | #5109 | Separate motion findings, expected contacts and topology failures from [acting rhythm](../../packages/motions/src/internal/human-motion-verdict/readHumanActingRhythm.ts). |
| #5108 #5109 | #5110 | Verify spacing, transitions and [group cue timing](../../packages/motions/src/internal/group/prepareGroupReaction.ts) together. |
| #5102 #5108 | #5111 | [Walking](../../packages/motions/src/internal/walking-terrain/walkLocomote.ts#L106) consumes optional avoidance. Check arrival, infeasibility and unchanged travel without avoidance. |
| #5116 #5102 #5105 #5106 #5107 #5108 #5109 #5110 #5111 #5113 #5114 #5064 | #5112 | Wire the shipped APIs into the scaffold and check [installed symbols](../../test/src/integration/template-instructions/test_integration_template_instructions_cite_public_names.ts). Retain #5115's bounded review and 1× viewing rules. |

## Tracker acceptance

The first column supplies the child issues still open. A child can contribute to several trackers. #4948 and #5101 enumerate their work in their bodies. The other three have GitHub sub-issues.

| Inputs | Tracker | Remaining acceptance |
| --- | --- | --- |
| #4881 #4908 #4912 #4913 #4914 #4915 #4916 #4917 #4918 #4919 #4920 #4921 #4922 #4923 #4924 #4925 #4926 #4927 #4928 #4929 #4930 #4931 #4932 #4933 #4934 #4935 #4936 #4937 #4938 #4939 #4940 #4941 #4942 #4943 #4944 #4945 #4946 #4947 #4949 #4950 #4951 #4952 #4953 #4954 #4955 #4956 #4957 #4958 #4959 #4960 #4961 #4962 #4963 #4964 #4965 #4966 #4974 #4975 #4977 | #4948 | All 59 command items need plan tests, registration, restored scenes, bakes and still review. #4892 and #4862 are references. |
| #4994 #5005 #5008 #5009 | #5002 | Four of five remain. #5006 and #4847 are closed. Check master across all five workflows. |
| #4861 #4862 #4865 #4867 #4869 #4871 #4872 #4873 #4875 #4878 #4880 #4881 #4882 #4883 #4885 #4886 #4892 #4895 #4896 #4900 #4901 #4904 #4908 #4911 #4969 #4970 #4971 #4973 #4974 #4975 #4976 #4977 #4978 #4979 #4993 #5000 #5001 #5003 #5004 #5012 | #5013 | 40 of 68 remain. Check master across all five workflows. The body also identifies #4995 outside its children. |
| #5029 #5043 #5044 #5045 #5046 #5047 #5048 #5049 #5050 #5051 #5052 #5053 #5054 | #5055 | All 13 remain. Check units and captures on master, attachment and deformation across all archetypes and absence of per-sample rest rebuilds. |
| #5116 #5102 #5103 #5104 #5105 #5106 #5107 #5108 #5109 #5110 #5111 #5112 #5113 #5114 | #5101 | All 14 need their [SDK and scaffold acceptance](dossier.md#staging-campaign-5101). Track the later migration #5117 separately. |

## Independent work and rechecks

Paired scenes exercise both sides of #4936–#4938 with #4940, #4921 with #4965 and #4951 or #4953 with #4956. Isolated authoring does not require the other side. Likewise #5044 shares carriage with #5029, #5050 coordinates with #5043 and #5045, and #5051 can proceed independently of skinning. #5068 widens the scenario selection that once ran only #5064. Keep these relationships out of the prerequisite graph.

[Polygon Man #5031](https://github.com/samchon/automovie/issues/5031) declares no dependencies. The [collision solids](../../packages/human/src/internal/canonical-body/canonical-solids/humanCanonicalSolidsBuild.ts#L88) and [drawn parts](../../packages/render/src/internal/polygon-body/buildHumanPolygonParts.ts#L35) both call `resolveAutoMovieHumanoidRingModules`. A change to a section can move the collision surface without moving the pivot. A change confined to a material does not change that surface.

Review the [six form findings](../visual/polygon-man.md#form-findings). Commit `4f1d9289c1` changed shoulders and hinge ends. Check all six in gallery, bodies and walking captures and compare the canonical solids on the same revision. Revisit the toe separation at `walk-normal` t000.252. Keep this check independent of the downstream walking fix by replaying a fixed pose when isolating shape. A successful static capture alone cannot close #5031.

In parallel, use the same frozen inputs to check joint limits, support and arm clearance. When a contact changes, compare the old and new surfaces at the same pose before changing the planner. Recheck affected motions on the accepted shape, then compare performance at equal outcome, duration and contact times.

## Regression groups

These 24 rows retain the sampling plan from `a423216ec0`. The inputs identify changes that warrant another combined check. They impose no issue order.

| ID | Work | Inputs | Issues | Check |
| --- | --- | --- | --- | --- |
| R | Structured results and partial playback | - | #5102 #5116 #5117 | Preserve warnings, playable intervals and event boundaries. |
| P | Polygon Man sections | - | #5031 | Compare F1 through F6 and the collision solids on the same geometry. |
| K | Joint limits and reach | - | #3530 #4369 #4867 | Exercise extreme builds and straight limbs. |
| A | Entity rigs and moving supports | - | #5028 #5029 #5043 #5044 #5045 #5049 #5050 #5051 #5052 #5053 #5054 #5059 | Separate rest construction from pose updates. |
| E | Engine and package identity | - | #5026 #5040 #5058 #5063 #5069 | Compare source and installed entry points. |
| H | Host and command lifecycle | - | #5019 #5020 #5021 #5023 #5039 #5060 #5062 #5070 #5071 #5073 #5074 #5075 #5077 | Measure imports, startup and shutdown apart from drawing. |
| S | Scaffold and CLI contracts | - | #5022 #5024 #5025 #5032 #5035 #5036 #5037 #5038 #5041 #5061 #5065 #5066 #5072 #5076 #5082 | Exercise generated projects and command help. |
| U | Test quality and source hygiene | - | #4883 #4994 #5005 #5009 #5079 #5081 #5083 | Keep original assertions and separate transform time. |
| F | Audio, effects and media | - | #4956 #5027 #5034 #5042 #5078 #5097 | Check signal alignment and effect timing separately. |
| V | Variation, interruption and overlays | R | #4865 #4875 #5108 #5113 #5114 | Replay fixed seeds and check legal transition windows. |
| B | Support and walking | K | #4993 #4996 #4997 #5000 #5001 #5003 #5018 #5057 | Check footing, balance and start and stop times. |
| L | Arm planning and clearance | K | #4911 #4970 #4971 #4978 #5012 | Record solve counts for successes and refusals separately. |
| D | Displayed body and fitted clothing | P | #5046 #5047 #5048 #5103 #5104 #5107 | Inspect silhouettes, seams, placement and facial anchors. |
| C | Human contact regression | P B L R | #4873 #4892 #4896 #4904 #4987 #4998 | Use final surfaces for grasp, handshake, lean and seated reach. |
| W | Transfers and assisted movement | C | #4003 #4849 #4964 #4966 #4974 #4975 #4976 #4977 #4984 #4991 #4995 | Check foot, hand and prop ownership across transfers. |
| T | Exercise and locomotion | B V | #3985 #4885 #4895 #4914 #4920 #4923 #4924 #4925 #4926 #4927 #4928 #4929 #4930 #4962 #4969 #5004 #5080 | Count distinct support fits per repetition. |
| G | Everyday gestures and props | L V | #4869 #4886 #4901 #4912 #4913 #4916 #4917 #4918 #4944 #4957 #4959 #4963 | Check contact times and held objects. |
| M | Partner and group motion | C V | #3974 #4002 #4871 #4872 #4878 #4880 #4881 #4900 #4908 #4922 #4936 #4937 #4938 #4939 #4940 #4941 #4942 #4943 #4945 #4947 #4960 #4973 #4979 #5110 #5111 | Verify coupled intervals, reactions and released contacts. |
| J | Sports and staged action | B V | #4915 #4919 #4921 #4931 #4932 #4933 #4934 #4935 #4949 #4951 #4952 #4953 #4954 #4955 #4961 #4965 #4986 | Verify public compositions and timing. |
| N | Combined actor and entity scenes | A C | #4946 #4950 #4958 #5099 #5100 | Compare actor and moving support frames. |
| I | Inspection and capture | D H | #3534 #3542 #4861 #4981 #4982 #5030 #5067 #5105 #5106 #5109 | Separate placement, observation, draw and readback. |
| X | Installed SDK and scaffold checks | R E S H | #5064 #5068 #5112 | Confirm package identity and diagnostic propagation. |
| Y | Gallery coverage and bake | W T G M J N X | #4862 #4882 #4948 #5008 #5017 | Reconcile empty scenes, command coverage and playable takes. |
| Z | Tracker and cleanup review | U F I X Y | #5002 #5013 #5033 #5055 #5101 | Review each tracker against its own children before release. |

## Performance work

The 46 proposals in `a423216ec0` are experiments. Their numbering carries no issue or acceptance status. Use the [measurement protocol](../optimization/remaining.md#measurement-order). Measure body construction, action preparation, posture at a time, bone placement and drawing independently. Keep rejection latency separate from successful playback.

| Tasks | Start with | Recheck on |
| --- | --- | --- |
| 01, measurement | Fixed inputs and separate clocks | Every changed path |
| 02 to 10, solver iterations, derivatives and reuse | K, B and L in isolation | C, W, T and M |
| 11 to 16, body setup, posture, joint transforms, keys and allocation | Fixed rig and prepared tracks | P, D and C with sequential and shuffled reads |
| 17 to 20 and 26, locomotion and exercise | B | T and W |
| 21 to 25, 27 and 28, gestures and interaction | L and C | G, W, J and M |
| 29 and 30, animals and riders | A | N |
| 31 and 32, composition and crowds | R and V | M and Y |
| 33 to 35, face, skin and instances | D and A | I and N |
| 36 to 40, collision, physics and drawing | Fixed geometry and recorded motion | I, F and N |
| 41 to 43, startup and audio | H, E and F separately | X and I |
| 44 to 46, test execution | U | Matched CI runs |

## Campaign work beyond issue closure

| Scope | What still needs verification |
| --- | --- |
| Motion coverage | Reconcile the [capture inventory](../visual/inventory.md) against today's public vocabulary, primitives, templates and compositions. Inspect actual stills and sequences across bodies, props, seeds, personality, skill and moving targets. The [565 and 440 declaration counts](implementation-gaps.md#3-distinguish-implementation-from-verification) include helpers. No complete visual verdict follows from them. |
| Gallery | At `e98077fedb`, [seven planned scenes](../../gallery/src/scenes/data/SCENES_PLANNED.ts#L408) still lack compositions despite the empty [command list](../../gallery/src/motions/package/MISSING_COMMANDS.ts). The [50-name reconciliation](implementation-gaps.md#2-reconcile-the-50-previously-missing-command-names) leaves 37 literal names, 12 replacements and one unresolved #4946 rewrite. Verify the original scenarios, including carried requirements, through actual playback. |
| Result migration | Test all six boundaries, named records, typed narrowing, ordered warnings, independent errors, real partials, optional inputs, structural faults and unchanged success. Trace pose, reaction, settlement, clearance, warp, gait, climb, support, route, geometry, recovery, physics and delivery to their final readers. Never publish an unplayed event. Keep predicate files and Evidence statements out. |
| Test quality | Reproduce [P0 observations](test-gaps.md#p0-reproduce-failures-on-one-revision) by first failing operation. Keep overlapping and interrupted selections separate. Follow P1 and P2 through [assertions](test-gaps-assertions.md), [motion](test-gaps-motion.md), [body producers](test-gaps-bodies.md), [engine](test-gaps-engine.md) and [other packages](test-gaps-packages.md). Check skips, vacuous passes, duplicate contracts and whole takes across every suite. |
| Host coverage | The [test cleanup request](https://github.com/samchon/automovie/pull/5016#pullrequestreview-6296080832) includes removing E2E tests and wiring and moving real guards to owners. The [installed production job](../../.github/workflows/e2e.yml) and [four integration scenarios](../../.github/workflows/test-run.yml#L70) still exist. Preserve the installed checks of #5018, #5026 and #5069 and all four #5068 behaviors. Their literal workflow requirements remain unresolved if the runners are removed. |
| Scaffold and CLI | Repeat the [subject and routing audit](../scaffold/audit.md) for filmable subjects, missing capabilities, creation, reinstall, help, diagnostics and installed commands. Check #5105's three-second draft under 15 seconds, decoded slow frames and unchanged delivery files on the tested backend. |
| Runtime and GPU | Measure equivalent successful and failed cases across engine, primitives, templates, combinations, scaffold startup and delivery. Compare existing open-source implementations first, then published and closed-form methods before new algorithms. Preserve numerical outcomes, timing and random-access sampling. Use the [GPU inventory](../performance/render-gpu-inventory.md) to measure net benefit including transfers. #4982's PBO ring is conditional on material fence cost. Its named production MP4 and transparent MOV benchmarks remain unverified under the examples exclusion. |

## Verification and release

At 01:53 KST on December 13 the draft head was `ccb00a094a`. Local `e98077fedb` was five commits ahead, including solver, sampling, rider and arm changes. Hosted results cover only the pushed revision.

| Check | Result at intake |
| --- | --- |
| [Build](https://github.com/samchon/automovie/actions/runs/48994314752), [test-build](https://github.com/samchon/automovie/actions/runs/48994314776), [CLI startup](https://github.com/samchon/automovie/actions/runs/48994314833) | Passed. Both Socket checks passed. |
| [Test run](https://github.com/samchon/automovie/actions/runs/48994314767) | Pending. Unit and integration outcomes unknown. |
| [Installed production](https://github.com/samchon/automovie/actions/runs/48994314854/job/150695805391) | Failed the [handshake role and timing assertion](../../test/src/fixtures/e2e-template-sdk/test_sdk_motion_compose.ts#L177). Determine which condition failed before attributing this to #5018's historical foot slip. |
| [Website](https://github.com/samchon/automovie/actions/runs/48994314721/job/150695803901) | Export preparation and scene checks failed. Some takes exhausted the bake budget before dispatch. Their motion outcomes remain unknown. |
| [Master website](https://github.com/samchon/automovie/actions/runs/48968827180) | Failed at `1ee469e100`. Green master for #5005 remains unproven. The old branch named there was absent from remote heads. |

Reconcile the [closing lines](triage-wiki-handover.md#closing-lines) against the final integrated head. Commit messages in `1ee469e100..e98077fedb` name 39 distinct issues on closing lines. The PR's earlier 21 supported, ten failing and eight uncertain outcomes belong to `136c5bdf6f`. Inspect conditional references such as #4991 separately. Carry a verified closure once in the squash or PR body. Keep master-only conditions open until checked.

After the required campaign measurements and green checks, #5033 still covers [CLI startup](../../.github/workflows/campaign-cli-startup.yml) and the campaign concurrency exceptions in build, test-build, test-run, e2e and website. Capture-only CI was removed in `83f2a0d17b`. Retain website units and recheck the permanent workflows after cleanup. The [handover](https://github.com/samchon/automovie/pull/5016#pullrequestreview-6278450920) reserves wiki removal for the final commit. Destructive cleanup, external changes and merge require maintainer authorization.
