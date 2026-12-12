# PR #5016 dependency map

Use this graph to choose a regression sample when a shared input changes. Each row groups issues by the result to inspect together. The inputs order the combined checks only. Individual fixes, isolated tests and profiling can start independently. A tracker in Z does not depend on every other issue for its own closure.

At `bf53fc0a21` on 2026-12-13 KST the GitHub open list contained 237 issues. The rows cover the 189 [accepted issues](dossier.md#accepted-issues-by-owner), the 15 staging issues from #5101 through #5116 excluding PR #5115, and #5117. The 27 prior exclusions and #5118 through #5122 belong outside this scope. Open state alone says nothing about missing implementation. Use the [implementation gaps](implementation-gaps.md) and [test gaps](test-gaps.md) to distinguish the two.

## Where to start

[Polygon Man #5031](https://github.com/samchon/automovie/issues/5031) declares no dependencies. The [collision solids](../../packages/human/src/internal/canonical-body/canonical-solids/humanCanonicalSolidsBuild.ts#L88) and [drawn parts](../../packages/render/src/internal/polygon-body/buildHumanPolygonParts.ts#L35) both call `resolveAutoMovieHumanoidRingModules`. A change to a section can move the collision surface without moving the pivot. A change confined to a material does not change that surface.

Start with the [six form findings](../visual/polygon-man.md#form-findings). Commit `4f1d9289c1` changed shoulders and hinge ends. Check all six in gallery, bodies and walking captures and compare the canonical solids on the same revision. Keep this check independent of the downstream walking fix by replaying a fixed pose when isolating shape. A successful static capture alone cannot close #5031.

In parallel, use the same frozen inputs to check joint limits, support and arm clearance. When a contact changes, compare the old and new surfaces at the same pose before changing the planner. Recheck affected motions on the accepted shape, then compare performance at equal outcome, duration and contact times.

## Combined checks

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
| F | Audio and effects | - | #4956 #5027 #5034 #5042 #5078 #5097 | Check signal alignment and effect timing separately. |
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
| Z | Campaign closure | U F I X Y | #5002 #5013 #5033 #5055 #5101 | Review each tracker against its own children before release. |

## Performance work

The numbers below refer to the 46 optimization tasks proposed on 2026-12-13, separate from GitHub issue numbers. Use the [measurement protocol](../optimization/remaining.md#measurement-order). Measure body construction, action preparation, posture at a time, bone placement and drawing independently. Keep rejection latency separate from successful playback.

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

The graph is a planning inference from the dossier and package boundaries. Only explicit issue requirements and verified data flow establish hard dependencies. Revisit a row when its consumer or acceptance case changes.
