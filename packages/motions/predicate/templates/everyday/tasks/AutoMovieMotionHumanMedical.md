# src/templates/everyday/tasks/AutoMovieMotionHumanMedical.ts#AutoMovieMotionHumanMedical.checkVitals

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One goal of a hand, or of a carried thermometer, on a region of the patient, and a look at that region or at the examiner's own watch.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The check, the patient, the patient's side, the hand and the lengths are parameters. `VITAL_SITES` names the region and the surface of each check by hand and is exported. The left side is examined when none is named, as the parameter says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `medical-vitals-radialpulse`, `medical-vitals-carotidpulse`, `medical-vitals-foreheadhand`, `medical-vitals-right-pulse` and `medical-vitals-thermometer` ask for the finger pad, the back of the hand or the probe on its region of the patient from `contact` to `relax`. The first three ask for an eye within 10 degrees of what it watches, the examiner's own watch or the region.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanMedical.ts#AutoMovieMotionHumanMedical.auscultateStethoscope

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The instrument is carried, one `Reach` lays its chest piece on each site in turn, and both hands may go to the ears before and after.

Broken: the ear ends of the instrument stay where they are when the hands go to the ears. Repair: a soft thing that a hand carries by one of its places and leaves on the body, which the engine lacks.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The sites, the dwell on each, the ways between them and the visits to the ears are parameters. `AUSCULTATION_SITES` names the region of each site and is exported.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `medical-stethoscope` asks for the visits in order and for the chest piece on the patient's skin at each of the three sites.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanMedical.ts#AutoMovieMotionHumanMedical.administerInjection

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The syringe is carried and its tip held on the limb by one `Reach`. A `Mechanism.drive` pushes the plunger home while a contact of `Hand.sequence` keeps the thumb on its pad. The other arm may stroke a swab over the place first.

Broken: the needle stays on the skin and does not go in. Repair: a held tool that passes into a body behind its place of contact, which the engine lacks. The place that waits is tagged in the source.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tip, the region, the joint, the pad and the travel of the plunger, the swab with its strokes and all seconds are parameters. `INJECTION_REGIONS` names the region of each choice and is exported.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `medical-injection` asks for the swab, its end, the injection and the release in order, for the tip on the upper arm and the thumb on the plunger from `inject` to `relax`, and for a plunger that goes 4 cm in between them. The strokes of the swab are not asked.

Broken: no case asks for the wipes. Repair: a promise that counts them.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanMedical.ts#AutoMovieMotionHumanMedical.faintAndCollapse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.lieDown` that passes through the seat, and ends there or on the back, with a roll of the head before it and a face.

Broken: a slump at a wall goes down without the wall. Repair: a contact that slides along its surface while it bears, which the engine lacks. The place that waits is tagged in the source.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The kind, the lengths, the look and the support are parameters. The way to the seat is free of balance, which is what a faint is. `LOOKS` and `PRE_SWAY_SECONDS` are exported and stated as authored.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `medical-faint-drop` asks for the sway, the drop, the seat and the back on the floor in order, for a breastbone at least half a metre lower on the seat than at the drop, for shut lids and for a lying end. `medical-wall-slump` asks for the same down to the seat and for a seated end.

Broken: the speed of the fall is not asked, and the second case has no wall. Repair: a promise on the fastest moment of the hips, and the wall when the contact exists.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanMedical.ts#AutoMovieMotionHumanMedical.chairSlump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A lean of the trunk forward that stays, a pose of the head and a face, over the entered seat.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The degrees of the trunk and of the head, the look and the lengths are parameters. The trunk does not come back, which is the end of the act.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `medical-chair-slump` asks for the sway, the slump and the stillness in order, for the seat on the chair all the while, for a breastbone that goes at least 10 cm ahead and then stays within 1 cm, and for shut lids.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanMedical.ts#AutoMovieMotionHumanMedical.regainConsciousness

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Base.getUp` along the authored route after a time of lying still, with a face.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The postures of the route with their seconds, the leading side, the time of waking and the face are parameters. The template names each instant by its stage.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `medical-regain-consciousness` starts from a faint. It asks for the back on the floor at first, for the waking, the rise, the seat and the squat in order, for a breastbone that rises at least 30 cm to the seat and again from the squat, and for a standing end.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
