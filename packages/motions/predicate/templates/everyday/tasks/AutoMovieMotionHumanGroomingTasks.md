# src/templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks.ts#AutoMovieMotionHumanGroomingTasks.brushTeeth

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The brush is carried by the hand, one `Reach` of that arm takes its bristles from one end of a quadrant to the other and back as goal stages, and a face opens the jaw. The rinse is a lean of the trunk and the head that brings the mouth over the bowl. The compiler refuses a held tool in a stroke between two places that move with the body, which the `@todo` in `toolRounds.ts` names.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The ends of the strokes in the frame of the mouth, their count and seconds, the jaw and the height over the bowl are parameters. `BRUSHING` holds authored values, whose quadrants are metres of one mouth. Without a rinse that part is absent. The seconds of a quadrant are shared out evenly over its ways.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grooming-brush-teeth` asks for the order of the quadrants, the end of the brushing and the spit, for the bristles within 35 mm of the middle of the mouth at each quadrant, for one way of at least 8 mm across the front teeth and back a stroke, and for a mouth 12 to 18 cm over the bowl at `spat`.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks.ts#AutoMovieMotionHumanGroomingTasks.washFaceAndHands

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A lean of the trunk toward the bowl, and one `Reach` for each arm that visits the tap, the water and the lather in turn. One palm rubs along the other wherever that is held, or both palms rub the cheeks, with touch.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The places of the palms in the water, the lean, the strokes, the tap and all seconds are parameters. `WASH_LEANS` holds authored values. The strokes run along the fingers, or up the cheek.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grooming-wash-hands` asks for the order, for one palm on the other as the lather begins, for one way of at least 3 cm along it a stroke, and for the palm near the spout at the rinse. `grooming-wash-face` asks for the order and for both palms on their cheeks at the lather and the splash.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks.ts#AutoMovieMotionHumanGroomingTasks.towelDry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two grips on particles of the towel, one for each hand, that draw it from one end to the other and lay it back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The particles, both ends, the number of draws and all seconds are parameters. The template alternates between the two ends.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grooming-towel-hair` asks for `drying` before `relax`, for both palms within 32 cm of the crown and at least 25 cm apart through the drying, for two ways to and fro of at least 6 cm, and for both hands on the towel.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks.ts#AutoMovieMotionHumanGroomingTasks.combOrBrushHair

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The comb is carried, and one `Reach` takes its teeth over the regions of the head in order and back off the hair, as goal stages. The other palm may steady the temple and the eyes may watch a mirror.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The path is a choice among the regions of `COMB_PATHS`, and the strokes, the steadying hand and the mirror are parameters. The compiler reads the regions from the body. The way back is 3 cm off the head, which `TOOL_LIFT` names as authored.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grooming-comb` asks for the teeth on the forehead, the crown and the back of the head in turn, for four ways of at least 10 cm from the front to the back, and for the other palm on the temple all the while.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks.ts#AutoMovieMotionHumanGroomingTasks.shaveFace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The razor is carried, and one `Reach` draws its blade down each zone, lifts it off for the way up, and dips it into the bowl between two zones. The eyes watch the mirror.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The zones, the strokes with their length, the rinse and all seconds are parameters. `SHAVE_ZONES` names the region of each zone, and `TOOL_LIFT` the authored 3 cm off the skin.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grooming-shave` asks for the zones and the first rinse in order, for the blade on the cheek, the chin and the lip as each begins, for three ways of at least 3 cm down the first, and for the blade in the bowl at the rinse.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks.ts#AutoMovieMotionHumanGroomingTasks.applyMakeup

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The applicator is carried and taken up the skin and back by goal stages of one `Reach`, while the other arm holds the compact in the view and the eyes look into its mirror.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tool, the view, the side, the strokes and their length are parameters. Powder goes to the cheek and mascara to the lashes, 12 mm before the middle of the eye. Broken: that is a length of one face. Repair: a named place on the lash line, which the `@todo` in `eyelid.ts` waits for.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grooming-makeup` asks for the tip of a powder brush on the cheek at `applying` and for five ways of at least 2 cm up it. `grooming-mascara` asks for the tip of the wand within 25 mm of the middle of the eye all the while and for four ways of at least 1 cm up.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks.ts#AutoMovieMotionHumanGroomingTasks.checkCompactMirror

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The compact is carried, one `Reach` holds its mirror in the view and the eyes look into it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The compact, the view, the hand and the three lengths are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grooming-compact-mirror` asks for `applying` before `relax`, for a mirror 15 to 45 cm from the bridge of the nose and turned back to the face within 5 degrees, and for both eyes on it within 5 degrees.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks.ts#AutoMovieMotionHumanGroomingTasks.showerWash

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One stage at a time: a hand on the control, both palms stroked from the temples to the ears, a carried sponge laid on the regions in turn, or both palms wiping the cheeks under a head tipped back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stage, the regions, the strokes, the tip of the head and all seconds are parameters. `WASH_REGIONS` holds an authored list.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `grooming-shower-*` cases ask for the grip on the control as long as it works, for both palms on the temples and four ways of at least 3 cm back to the ears, for the sponge on each named region in turn, and for both palms within 6 cm of the cheeks with the head bent back at least 10 degrees.

Unproven: the cases are written, not run. Repair: run them when the engine is finished.

- satisfied: false
