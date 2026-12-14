# Motion preparation and refusals for #5132

## Comparisons before development

The [original profile](https://github.com/samchon/automovie/actions/runs/49195899926) records revision `93c8cd2354` in artifact `16711285797`. It has 1,076 rows and 340 refusals. The [later profile](https://github.com/samchon/automovie/actions/runs/49297456263) records `91bb942cdd` in artifact `16757488433`. Its 1,077 rows comprise 825 measured, 98 slow, 135 refused and 19 timed out. Counts include authored trials, individual SDK fixtures and composite scenes. The jobs ran on different runners and some compositions changed.

Of the original 340 refusals, 156 now measure, 39 complete slowly, 127 still refuse, 17 time out and one changed inventory group from `fixture:rideMotorcycle` to `human:rideMotorcycle`. These comparisons match identifiers only. The eight other refusals are sword-drill 0–3, knife-drill 2–3, farewell 1 and mounted-archery 2. Kitchen-and-yard 0 and 3 already timed out in the original profile.

Preparation in milliseconds for completed rows in the later profile, using the lower empirical quantile at index floor(p × (n − 1)).

| Inventory | Completed | Below 100 ms | Median | 90th percentile | Maximum | Slowest |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Scene | 535 | 46 | 3,133 | 18,000 | 99,845 | cavalry-charge 2 |
| Trial | 142 | 49 | 217 | 802 | 8,874 | blowNose |
| Fixture | 121 | 50 | 140 | 1,969 | 10,936 | cry |
| Human | 81 | 34 | 166 | 2,256 | 7,411 | sweep |
| Entity | 44 | 40 | 1 | 25 | 461 | AutoMovieMotionProp.goals |

## Plan

1. Move fixed powers of two out of vector normalization, rotation, inverse kinematics and collision queries. The crawl trace on `7324fdd3e1` showed 388 of 1,213 inspector samples in `powBinary64`, including constant normalization thresholds on the shoulder chart path. Retain the same binary64 operation for each bound and every numerical comparison.
2. Evaluate the shoulder region directly from the direction and prepared joint basis. The existing chart constructs a quaternion for the shortest swing, then rotates the rest direction back to the known vector and computes unused twist. Keep the original ray grid, bracket and output placement. Verify both shoulders and authored limits against the existing chart contract.
3. Trace the actual hand-local target through the reach and grip readers. Both fall-and-rise bodies miss the hip by 9.18 and 8.25 mm. All four park-a-cart takes fail the left handle axis check. Check the original gallery readers without altering their bounds.
4. Separate the failed grips on wardrobe-change and the coupled actions in kitchen-and-yard from slow successful takes. On the first kitchen take the wipe begins in hip collision, the stir misses its region and the second case placement misses its target. Check the complete scene after fixing the owners.
5. Compare all affected cases in the next profile. Check limb limits, contacts and prior successful takes before claiming an improvement.

## Follow-up profile

The [next run](https://github.com/samchon/automovie/actions/runs/49312119996) reports head `5aabffdf334a`. The 1,092 records in artifact `16766925651` identify revision `f9790e3465ad`. They contain 891 measured rows, 53 slow completions, 148 refusals and zero timeouts. The first refusal in each row names reach 131 times, participant 7, parameter 5, base 3 and affordance 2.

Match each of the 340 original refusal IDs to the new inventory. Separate unchanged composition digests because staging and the authoring inventory also changed.

| Composition | Measured | Slow | Refused | Absent |
| --- | ---: | ---: | ---: | ---: |
| Same digest | 61 | 10 | 119 | 0 |
| Changed digest | 118 | 13 | 18 | 0 |
| No matching ID | 0 | 0 | 0 | 1 |

The other 11 refusals cover sword-drill 0–3 and knife-drill 2–3 (cut targets), kitchen-and-yard 0 and 3 (wipe region after earlier timeouts), farewell 1 (comfort duration), mounted-archery 2 (rider rotation), and seatedHold (standing entry). Against the preceding 1,077-row run, 134 refusals remained, one completed, 13 timeouts became refusals and the new seatedHold trial refused. The target of fewer than 100 refusals remains open.

The two-action trial preparation times were 53.3 ms for gestureClap, 72.2 for plank, 121.2 for crawl, 178.6 for sidePlank and 180.3 for pushUp. A trial includes the setup action and cannot establish a one-action SDK result. The floor fit currently prepares a velocity reader for each variable and mass segment, even when the variable leaves the segment still. Restrict the columns to affected segments in mass order and keep the same point velocity calculation.

Kitchen-and-yard first refused on the wipe in three takes and on a carried arm's vanished swivel arc in the other. The stirrer approaches the far edge of the circular stroke. Time the wrist translation and the arc of the working point about the wrist. Position the pan in line with the working shoulder, leave room behind the counter and put the carried cases down with their original hands. Keep the apple and the one-hand reception. The apple's stalk is a second collider. The existing one-hand flight contract requires one rigid sphere, a matching spherical launch, and contact with the receiving hand. Removing the stalk from collision checks or substituting a ball would change the case.

Wardrobe-change reported a grip miss in three takes and a hand collision in the other. The original first take releases the shoe at 2.300 s. At 2.689 s the free hand misses its withdrawal waypoint by 16.9 mm. The other body's probe 369 belongs to the held shoe. Its sweep enters the left thigh by 6.3 mm in the interval starting at 0 s. The arm alone has 9.3 and 13.9 mm of room on the two entered poses.

Moving the withdrawal ahead of the shoulder exposed a 31.1 mm sweep into the thigh on the first body. Picking up the shoe after sitting left a 42.3 mm sweep on that body and put the grip 0.6 mm beyond the other body's reach. Turning the shoe outward on the desk left a 24.5 mm sweep on one body and a 9.88° hand orientation error on the other. None of those experiments passed. Retain the original scene and the 10 mm path tolerance. A route must clear the entire attached shoe before crossing the thigh and return the free wrist within reach after release.

## Combined profile before the reach changes

The [combined run](https://github.com/samchon/automovie/actions/runs/49350451597)
at `546d5aa0c1` produced artifact `16789362985`, whose rows identify revision
`83fbbb1132`. All 16 shards ran. The report job failed. Of 1,093 rows, 934
measured, 56 completed slowly and 103 refused. None timed out. The first
refusals comprise 89 reach, seven participant, five parameter and two
affordance errors. The fewer-than-100 target remains open.

| Original refusal inventory | Measured | Slow | Refused | Absent |
| --- | ---: | ---: | ---: | ---: |
| Same composition digest | 64 | 8 | 85 | 0 |
| Changed composition digest | 145 | 20 | 17 | 0 |
| No matching ID | 0 | 0 | 0 | 1 |

The remaining refusal outside that inventory is `scene:farewell:1`.
Compared with [49342522051](https://github.com/samchon/automovie/actions/runs/49342522051),
the only four changes in refusal status were all four `kitchen-and-yard`
takes completing. Their composition digests changed when the receiving hand
declared its catch. They retain the original apple, right hand and 0.5 s
intercept. The four `wardrobe-change` takes still refuse at the same
withdrawal and shoe clearance checks.

Preparation in milliseconds for completed rows, with the same quantile rule
as above. The separate archive walk is outside these five inventories.

| Inventory | Completed | Below 100 ms | Median | 90th percentile | Maximum | Slowest |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Scene | 596 | 48 | 2,487 | 11,545 | 82,917 | rowing 3 |
| Trial | 147 | 56 | 175 | 639 | 2,912 | blowNose |
| Fixture | 121 | 59 | 101 | 1,084 | 3,554 | cry |
| Human | 81 | 36 | 154 | 1,181 | 4,651 | sweep |
| Entity | 44 | 41 | 1 | 15 | 279 | AutoMovieMotionProp.goals |

The trials for gestureClap, sidePlank, pushUp, plank and crawl took 77,
91, 158, 182 and 228 ms respectively. The push fixture took 298 ms including
approachCart. These rows include setup. They cannot establish the isolated
action target. This run predates `53f21e7085` (aimed wrist roll, displayed
grasp basis and kneeling reach) and `e9260c2b60` (fixed joint projections).

## Original refusals

Each row groups only takes with the same first reported action and field and the same later outcome. The owner column is a triage hypothesis. Input marks a documented base mismatch. Staging covers authored positions, prop states and synchronization. Motion covers the fit, path or contact implementation. Mixed means the first reported error varies across takes or includes downstream failures. A dependency error can mask the initiating refusal. A timeout provides no admission result.

| Case | Takes | Owner | First action | Field | Later outcome |
| --- | --- | --- | --- | --- | --- |
| `fixture:carry` | – | Motion | carry | holders[0].keys[1].contact | measured |
| `fixture:carryBox` | – | Motion | carryBox | holders[0].keys[1].contact | measured |
| `fixture:carryTray` | – | Motion | carryTray | holders[0].keys[1].contact | measured |
| `fixture:crescentKick` | – | Motion | crescentKick | keys[1].goal | measured |
| `fixture:crossAnkleOverKnee` | – | Motion | crossAnkleOverKnee | target | measured |
| `fixture:hurdlerStretch` | – | Motion | hurdlerStretch | contacts[0].target | measured |
| `fixture:meiaLuaDeFrente` | – | Motion | meiaLuaDeFrente | keys[1].goal | measured |
| `fixture:rideMotorcycle` | – | Motion | everydaySit | region | renamed |
| `fixture:turn` | – | Motion | turn | props.load.track | measured |
| `human:swing` | – | Motion | swing | holds | measured |
| `scene:a-bicycle-ride` | 0 | Motion | bikeTransfer | region | measured |
| `scene:a-bicycle-ride` | 1, 3 | Motion | bikeTransfer | region | slow |
| `scene:a-motorcycle-ride` | 0, 1, 2, 3 | Motion | everydaySit | region | refused |
| `scene:arm-wrestle` | 0, 1, 3 | Motion | armWrestle | clasp | refused |
| `scene:arm-wrestle` | 2 | Motion | armWrestleRole | clasp | refused |
| `scene:at-bat` | 0, 1, 2, 3 | Staging | fieldGrounder | of | refused |
| `scene:ball-yard` | 0, 1 | Mixed | catchObject | region | refused |
| `scene:ball-yard` | 2 | Mixed | throwObject | prop | refused |
| `scene:ball-yard` | 3 | Mixed | catchObject | partner | refused |
| `scene:bar-fight` | 0, 3 | Motion | grab | region | timeout |
| `scene:bar-fight` | 1, 2 | Motion | grab | region | refused |
| `scene:bar-work` | 0, 1, 2, 3 | Motion | barSwing | holds | measured |
| `scene:barbell-platform` | 0, 1, 3 | Motion | benchPress | keys[2].goal | measured |
| `scene:barbell-platform` | 2 | Motion | benchPress | hand | measured |
| `scene:boxing-class` | 0, 1 | Staging | jab | target | measured |
| `scene:boxing-class` | 2, 3 | Staging | jab | target | refused |
| `scene:boxing-counters` | 0, 1, 2, 3 | Staging | defend | against | refused |
| `scene:car-trip` | 0, 1, 3 | Staging |  | of | measured |
| `scene:car-trip` | 2 | Staging | rideSeated | region | refused |
| `scene:carried-off` | 0, 2 | Motion | comfort | region | slow |
| `scene:carried-off` | 1, 3 | Motion | comfort | region | refused |
| `scene:cavalry-charge` | 0, 1, 3 | Staging | sitCarried | footrests.left | timeout |
| `scene:cavalry-charge` | 2 | Staging | sitCarried | footrests.left | slow |
| `scene:chokehold` | 0, 1, 3 | Motion | poke | region | timeout |
| `scene:chokehold` | 2 | Motion | poke | region | refused |
| `scene:cloth-and-rope` | 0, 1, 2, 3 | Motion | pullRope | particle | slow |
| `scene:collect-and-shoot` | 0, 1, 2, 3 | Staging | setShot | keys[2].goal | refused |
| `scene:cool-down` | 0, 1, 3 | Motion | kneel | region | measured |
| `scene:cool-down` | 2 | Motion | stretch | selfContacts[0].on | measured |
| `scene:core-class` | 0, 1, 2, 3 | Motion | sidePlank | stances | measured |
| `scene:court-drills` | 0, 1, 3 | Motion | splitStep | contacts[0].target | measured |
| `scene:court-drills` | 2 | Motion | splitStep | contacts[0].target | slow |
| `scene:dinner` | 0, 1, 3 | Mixed | pickUp | of | refused |
| `scene:dinner` | 2 | Mixed | pickUp | keys[2].goal | refused |
| `scene:diving` | 0, 1, 3 | Staging | dive | base | measured |
| `scene:diving` | 2 | Staging | salto | velocity.y | measured |
| `scene:dog-and-ox` | 0, 1, 2, 3 | Staging | leadAnimal | stages[0].goal.target | measured |
| `scene:doorway` | 0, 1, 3 | Staging |  | sync | slow |
| `scene:doorway` | 2 | Staging | shoulderPat | region | measured |
| `scene:drop-test` | 0, 1, 2, 3 | Motion | victorySign | region | measured |
| `scene:farewell` | 0, 3 | Motion | comfort | region | refused |
| `scene:farewell` | 2 | Motion | shoulderPat | region | slow |
| `scene:fingers` | 0, 1, 3 | Mixed | pickUp | keys[2].goal | refused |
| `scene:fingers` | 2 | Mixed | play | keys[1].goal | refused |
| `scene:firing-range` | 0, 1, 2, 3 | Motion | fire | leans[0].goal.target | measured |
| `scene:five-a-side` | 0, 1, 3 | Staging | pickUp | keys[2].goal | refused |
| `scene:five-a-side` | 2 | Staging | pickUp | leans[0].goal.target | refused |
| `scene:golf` | 0, 1, 3 | Staging | golfDrive | base | measured |
| `scene:golf` | 2 | Staging | racket | keys[1].goal | slow |
| `scene:goodnight` | 0 | Motion | flickOff | region | slow |
| `scene:goodnight` | 2 | Motion | flickOff | region | measured |
| `scene:gymnastics-floor` | 0, 1, 2, 3 | Motion | tumble | contacts[2].target | measured |
| `scene:gymnastics-hall` | 0, 1, 2, 3 | Motion | tumble | contacts[2].target | measured |
| `scene:heavy-push` | 0, 1, 3 | Staging | pushPull | handles[0] | refused |
| `scene:heavy-push` | 2 | Staging | approachCart | leftHandle | refused |
| `scene:high-jump` | 0, 1, 2, 3 | Staging | workout | base | measured |
| `scene:into-a-car` | 0, 1 | Motion | openDoor | keys[1].goal | measured |
| `scene:into-a-car` | 2, 3 | Motion | getIn | stances | measured |
| `scene:kickboxing-round` | 0, 2, 3 | Staging | jab | target | refused |
| `scene:kickboxing-round` | 1 | Staging | jab | keys[1].goal | refused |
| `scene:kitchen-and-yard` | 1 | Mixed | wipe | region | timeout |
| `scene:kitchen-and-yard` | 2 | Mixed | walk | rotation | timeout |
| `scene:kitchen-prep-and-clear` | 0, 1, 3 | Motion | useTool | duration | refused |
| `scene:kitchen-prep-and-clear` | 2 | Motion | useTool | region | refused |
| `scene:knife-drill` | 0, 1 | Motion | fencingCut | target | refused |
| `scene:knights` | 0, 1, 3 | Motion | lunge | target | slow |
| `scene:knights` | 2 | Motion | parry | region | slow |
| `scene:left-luggage` | 0, 1, 3 | Mixed | wipe | region | measured |
| `scene:left-luggage` | 2 | Mixed | pickUp | leans[0].goal.target | measured |
| `scene:leg-day` | 0, 1, 2, 3 | Staging | exercise | stances | measured |
| `scene:lifts-and-carries` | 2 | Motion | borne | region | refused |
| `scene:lifts-and-carries` | 3 | Motion | supportingWalk | holds[0] | refused |
| `scene:load-the-washer` | 1 | Mixed | operate | region | refused |
| `scene:load-the-washer` | 2 | Mixed | loadLaundry | attitude | refused |
| `scene:longsword-duel` | 2 | Motion | fencingCut | region | slow |
| `scene:low-table-scramble` | 0, 1, 2, 3 | Motion | gesture | region | measured |
| `scene:mob` | 0, 1, 3 | Staging | look | to | measured |
| `scene:mop-the-floor` | 0, 1, 3 | Staging | mop | path[0].pose | refused |
| `scene:mop-the-floor` | 2 | Staging | mop | holders[0].site | refused |
| `scene:parkour` | 2 | Motion | parkourVault | obstacle | measured |
| `scene:partner-dance` | 0, 1, 3 | Motion | gesture | region | measured |
| `scene:partner-dance` | 2 | Motion | gesture | region | slow |
| `scene:partner-stretch` | 0, 1, 3 | Staging | touch | leans[0].goal.target | slow |
| `scene:partner-stretch` | 2 | Staging | touch | leans[0].goal.target | measured |
| `scene:penalty` | 0, 1, 2, 3 | Staging | dance | base | measured |
| `scene:pursuit` | 0, 1, 3 | Staging | touch | region | slow |
| `scene:pursuit` | 2 | Staging | touch | leans[0].goal.target | slow |
| `scene:push-up-ladder` | 0, 1, 3 | Motion | stretch | contacts[1].target | measured |
| `scene:range-counter` | 0, 1, 3 | Staging | fire | leans[0].goal.target | measured |
| `scene:range-counter` | 2 | Staging | fire | leans[0].goal.target | refused |
| `scene:relay` | 0, 1, 2, 3 | Motion | relayIncoming | stages[0].goal.target | measured |
| `scene:reload-drill` | 0, 1, 2, 3 | Motion | touch | keys[1].goal | measured |
| `scene:ride-out` | 2 | Staging | sitCarried | footrests.left | measured |
| `scene:rowing` | 0, 1, 3 | Staging | sitCarried | seat | timeout |
| `scene:rowing` | 2 | Staging | sitCarried | seat | slow |
| `scene:sabre-bout` | 0, 1 | Motion | parry | cut | slow |
| `scene:scuffle` | 0 | Mixed | grab | region | refused |
| `scene:scuffle` | 1, 3 | Mixed | grabbed | of | timeout |
| `scene:scuffle` | 2 | Mixed | grab | region | timeout |
| `scene:shoot-around` | 0 | Mixed | stageCatch | duration | refused |
| `scene:shoot-around` | 1, 2, 3 | Mixed | stageCatch | partner | refused |
| `scene:shoulder-greeting` | 0, 1, 2, 3 | Motion | touch | region | refused |
| `scene:sled-and-carry` | 0, 1, 2, 3 | Staging | pushPull | handles[0] | refused |
| `scene:snapshot` | 0, 1, 2, 3 | Motion | photograph | target | refused |
| `scene:sparring` | 0, 1, 2 | Staging | defend | against | refused |
| `scene:sparring` | 3 | Staging | defend | against | measured |
| `scene:stage-brawl` | 0 | Mixed | touch | keys[5].goal | refused |
| `scene:stage-brawl` | 1, 2 | Mixed | touch | region | refused |
| `scene:stage-brawl` | 3 | Mixed | touch | to | refused |
| `scene:stage-slap` | 0 | Mixed | stageSlap | keys[1].goal | timeout |
| `scene:stage-slap` | 1, 3 | Mixed | stageSlap | keys[1].goal | refused |
| `scene:stage-slap` | 2 | Mixed | slapped | of | refused |
| `scene:stairs-and-ladder` | 0, 1, 2, 3 | Staging | stepOver | to | measured |
| `scene:stretching-circle` | 0, 1, 3 | Motion | workout | base | measured |
| `scene:stretching-circle` | 2 | Motion | stretch | selfContacts[0].on | measured |
| `scene:stuck-sled` | 0, 1, 2, 3 | Staging | pushPull | stages[0].goal.target | refused |
| `scene:tennis-rally` | 0, 1, 3 | Staging | pickUp | keys[1].goal | slow |
| `scene:tennis-rally` | 2 | Staging | pickUp | keys[1].goal | refused |
| `scene:throwing-circle` | 0, 1, 2, 3 | Motion | hammerTurn | contacts[0].target | measured |
| `scene:tourists` | 0, 1, 2, 3 | Motion | photograph | target | refused |
| `scene:trailing-sled` | 0, 1, 2, 3 | Staging | pushPull | handles[0] | refused |
| `scene:tug-of-war` | 0, 1, 3 | Motion | pullRope | keys[1].goal | measured |
| `scene:tug-of-war` | 2 | Motion | pullRope | particle | measured |
| `scene:upper-bench-break` | 2 | Motion | wipe | duration | measured |
| `scene:upper-hammer` | 0, 1, 2 | Motion | useTool | region | measured |
| `scene:van-and-pickup` | 0, 1, 2, 3 | Motion | operate | target | measured |
| `scene:vault-hall` | 0, 1, 2, 3 | Motion | tumble | contacts[2].target | measured |
| `scene:victory-lap` | 0, 2, 3 | Motion | thumbsUp | region | measured |
| `scene:victory-lap` | 1 | Motion | firmPress | region | measured |
| `scene:victory-lap-low-five` | 0, 1, 2, 3 | Motion | firmPress | region | refused |
| `scene:volleyball` | 0, 1, 2, 3 | Motion | aerialJump | entry.velocity.linear | slow |
| `scene:walking-with-cane` | 0, 1, 2 | Staging | aidWalk | grip | measured |
| `scene:walking-with-crutch` | 0, 1, 2 | Staging | aidWalk | grip | measured |
| `scene:wardrobe-change` | 0, 1, 2, 3 | Motion | thread | region | refused |
| `scene:warm-up` | 2 | Motion | stretch | selfContacts[0].on | measured |
| `scene:wheel-service` | 0, 1, 3 | Mixed | putDown | prop | refused |
| `scene:wheel-service` | 2 | Mixed | turnFastener | keys[2].goal | refused |
| `scene:workshop` | 0, 1, 3 | Staging | useTool | region | refused |
| `scene:workshop` | 2 | Staging | pushCart | handles[0] | refused |
| `trial:hammerTurn` | – | Motion | hammerTurn | contacts[0].target | measured |
| `trial:hurdlerStretch` | – | Motion | hurdlerStretch | contacts[0].target | measured |
| `trial:rise` | – | Input | rise | base | refused |
| `trial:shift` | – | Input | shift | base | refused |
| `trial:slidingTackle` | – | Motion | slidingTackle | support | measured |
| `trial:splitStep` | – | Motion | splitStep | contacts[1].target | measured |
| `trial:stretch` | – | Motion | stretch | selfContacts[0].on | measured |
| `trial:tumble` | – | Motion | tumble | contacts[2].target | measured |
