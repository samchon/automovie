# src/templates/everyday/tasks/AutoMovieMotionHumanMedical.ts#AutoMovieMotionHumanMedical.checkVitals

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One goal of a hand, or of a carried thermometer, on a region of the patient, and a look at that region or at the examiner's own watch.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The check, the patient, the hand and the lengths are parameters. `VITAL_SITES` names the region and the surface of each check by hand.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `medical-vitals-*` cases ask for `contact` before `relax`. The fingers on the pulse, the back of the hand on the brow and the look are not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanMedical.ts#AutoMovieMotionHumanMedical.auscultateStethoscope

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The instrument is carried, one `Reach` lays its chest piece on each site in turn, and both hands may go to the ears before and after.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The sites, the dwell on each, the ways between them and the visits to the ears are parameters. `AUSCULTATION_SITES` names the region of each site.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `medical-stethoscope` asks for the visits in order. The chest piece on the skin is not asked, and the tubes are not moved to the ears by the template.

# src/templates/everyday/tasks/AutoMovieMotionHumanMedical.ts#AutoMovieMotionHumanMedical.administerInjection

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The syringe is carried and its tip held on the limb by one `Reach`. The other arm may stroke a swab over the place first.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tip, the region, the swab with its strokes and all seconds are parameters. `INJECTION_REGIONS` names the region of each choice.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `medical-injection` asks for the swab, its end, the injection and the release in order. The tip on the skin is not asked, and the plunger is not driven.

# src/templates/everyday/tasks/AutoMovieMotionHumanMedical.ts#AutoMovieMotionHumanMedical.faintAndCollapse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.lieDown` that passes through the seat, and ends there or on the back, with a roll of the head before it and a face.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The kind, the lengths, the look and the support are parameters. The way to the seat is free of balance, which is stated in the template because a faint falls. `LOOKS` and `PRE_SWAY_SECONDS` hold authored values.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `medical-faint-drop` and `medical-wall-slump` ask for the sway, the drop and the seat in order. The seat on the floor, the back on it and the speed of the fall are not asked, and the second one has no wall.

# src/templates/everyday/tasks/AutoMovieMotionHumanMedical.ts#AutoMovieMotionHumanMedical.chairSlump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A lean of the trunk forward that stays, a pose of the head and a face, over the entered seat.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The degrees of the trunk and of the head, the look and the lengths are parameters. The trunk does not come back, which is stated in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `medical-chair-slump` asks for the sway, the slump and the stillness in order. The angle of the trunk is not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanMedical.ts#AutoMovieMotionHumanMedical.regainConsciousness

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.getUp` along the authored route after a time of lying still, with a face.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The postures of the route with their seconds, the leading side, the time of waking and the face are parameters. The template names each instant by its stage.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `medical-regain-consciousness` starts from a faint and asks for the waking, the rise, the seat and the squat in order. It does not ask that the performer stands at the end.
