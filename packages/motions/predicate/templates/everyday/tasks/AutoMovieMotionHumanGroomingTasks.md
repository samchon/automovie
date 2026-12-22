# src/templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks.ts#AutoMovieMotionHumanGroomingTasks.brushTeeth

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The brush is carried by the hand, one `Reach` of that arm strokes its bristles through the quadrants, and a face opens the jaw. The rinse is a lean of the trunk and the head that brings the mouth over the bowl.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The ends of the strokes in the frame of the mouth, their count and seconds, the jaw and the height over the bowl are parameters. `BRUSHING` holds authored values. Without a rinse that part is absent.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grooming-brush-teeth` asks for the order of the first and last quadrant, the end of the brushing and the spit. It asks neither for the bristles at the teeth nor for the mouth over the bowl.

# src/templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks.ts#AutoMovieMotionHumanGroomingTasks.washFaceAndHands

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A lean of the trunk toward the bowl, and one `Reach` for each arm that visits the tap, the water and the lather in turn. Hands rub each other, or both palms rub the cheeks.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The places of the palms in the water, the lean, the strokes, the tap and all seconds are parameters. `WASH_LEANS` holds authored values. The strokes run along the fingers, or up the cheek.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `grooming-wash-hands` and `grooming-wash-face` ask for the order of the tap, the lather and the rinse. The hands under the spout and the palms on the cheeks are not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks.ts#AutoMovieMotionHumanGroomingTasks.towelDry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Two grips on particles of the towel, one for each hand, that draw it from one end to the other and lay it back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The particles, both ends, the number of draws and all seconds are parameters. The template alternates between the two ends.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grooming-towel-hair` asks for `drying` before `relax`. That the towel lies on the hair is not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks.ts#AutoMovieMotionHumanGroomingTasks.combOrBrushHair

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The comb is carried, one `Reach` strokes its teeth between two regions of the head, the other palm may steady the temple and the eyes may watch a mirror.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The path is a choice among the regions of `COMB_PATHS`, and the strokes, the steadying hand and the mirror are parameters. The compiler reads the regions from the body.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grooming-comb` asks for `combing` before `relax`. The teeth on the head and the steadying palm are not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks.ts#AutoMovieMotionHumanGroomingTasks.shaveFace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The razor is carried, one `Reach` strokes its blade down each zone and dips it into the bowl between them, and the eyes watch the mirror.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The zones, the strokes with their length, the rinse and all seconds are parameters. `SHAVE_ZONES` names the region of each zone.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grooming-shave` asks for the zones and the first rinse in order. The blade on the skin and in the bowl is not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks.ts#AutoMovieMotionHumanGroomingTasks.applyMakeup

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The applicator is carried and stroked over the skin by one `Reach`, while the other arm holds the compact in the view and the eyes look into its mirror.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The tool, the view, the side, the strokes and their length are parameters. Powder goes to the cheek and mascara to the temple, which is stated in the template. A region of the lashes does not exist to aim at.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grooming-makeup` asks for `applying` before `relax` with a powder brush. The tip on the cheek is not asked, and mascara is not played.

# src/templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks.ts#AutoMovieMotionHumanGroomingTasks.checkCompactMirror

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The compact is carried, one `Reach` holds its mirror in the view and the eyes look into it.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The compact, the view, the hand and the three lengths are parameters.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `grooming-compact-mirror` asks for `applying` before `relax`. Where the mirror and the eyes are is not asked.

# src/templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks.ts#AutoMovieMotionHumanGroomingTasks.showerWash

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One stage at a time: a hand on the control, both palms stroked from the temples to the ears, a carried sponge laid on the regions in turn, or both palms wiping the cheeks under a head tipped back.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The stage, the regions, the strokes, the tip of the head and all seconds are parameters. `WASH_REGIONS` holds an authored list.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The four `grooming-shower-*` cases ask for the work before the return. The contacts on the control, the hair, the regions and the cheeks are not asked.
