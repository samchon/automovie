# Kickboxing and Dinner staging

The [website run at `70e51b568f`](https://github.com/samchon/automovie/actions/runs/49431912191/job/152158947944) refused both scenes on all four takes. Each failure preceded at least one missing action cue. Preserve the authored cues and repair their producers.

## Ring positions

Ren's jab exceeded arm reach by 54, 500, 254 and 171 mm across the default, other seed, exchanged bodies and novice takes. On the other seed Kai's opening jab also missed its reach by 87 mm. Each fighter took half their own stance span per step. The foot lead also changes the direction of the line through the ankles.

The [round](../../gallery/src/scenes/data/SCENES_BOUTS.ts) now opens at the 1.25 m spacing of the gallery's boxing exchanges. A shared 0.12 m shuffle gives each fighter 0.24 m of lateral travel and Ren 0.36 m of approach before his combination. These are staging choices. The steps still follow the actual stance line, so their world displacements vary. Keep the original counts, guards, feints, intentional miss, targets and synchronizations. The tradeoff is less room for the subsequent kicks.

## Dinner service

Ade's left wrist missed the requested orientation by 8.76° with the regular cast. With the exchanged cast the miss reached 51.11° and 27.1 mm. Ben could not start without the release. Cam's right arm also intersected his body on three takes.

The [dinner scene](../../gallery/src/scenes/data/SCENES_PLANNED.ts) moves both diners and their seats 50 mm toward the table. The 270 by 150 mm platter starts and ends at opposite 35° headings. Each near rim sits approximately 0.21 m from the table centre along X and 0.312 m toward the diners along Z. The outer corner extends to about 0.374 m, inside the 0.4 m table half-depth. At the shared placement the platter lies square to the table with its ends 0.135 m either side of centre. The shorter lateral transfer requires a wrist turn at each placement.

Cam faces negative Z. Moving the handle toward positive X leaves room for his right arm. Turn the spoon 45° toward the centre of his body, keep its bowl face up and advance 30 mm along its shaft. Centre the side plate under the bowl at loading so that the 20 mm bowl radius and the whole stroke fit inside the 100 mm plate radius.

The [ozz-animation two-bone example at `744eb9d`](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/samples/two_bone_ik/sample_two_bone_ik.cc#L60-L87) expresses the target in the chain's frame and reports reach separately. Here the existing motion owners handle reach and fixed wrist orientation. Only the gallery supplies the world marks.

## Batch verification

Run all four takes of each scene with the existing seeds. The [round check](../../gallery/src/checks/checkKickboxingRound.ts) reads displayed hip separation, the counter and the final reaction. The [dinner check](../../gallery/src/checks/checkEverydayScenes.ts) follows both lifts, custody at each placement and the spoon from loading to the mouth. Inspect the foot supports and wrist poses in the full round. Successful reach, hinge selection, contact clearance, timings and runtime cost remain unverified.
