# src/templates/performance/play/AutoMovieMotionHumanCraft.ts#AutoMovieMotionHumanCraft.workSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.arm` brings the tool or the hand to a goal at each place of each pass, and off the surface after it. The other hand lies at places or holds a prop by a second `Reach.arm`, or holds a handle over a driven joint through `heldDrive`. A resting digit is a contact of `Hand.sequence`, the steps are `Base.footwork`, the eyes and the tilt are `Look.at` and `Look.tilt`, and the rest of the body comes from `besides`. A pass comes to rest at every place it goes through, because no operation draws a tool along a curve in the frame of a surface or presses it on. `IThrough` in the source carries the tag with that path, which replaces the row of goals.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Surfaces, places, attitudes, counts, steps, seconds, instants and what the other hand does are the author's, and nothing has a default but being absent. The function adds the step of a stroke once per stroke and the clearance to the last height, and names the instants. The way between two places is the compiler's. A palm may turn on what it lies on, and a prop that is held level may turn about the vertical.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`craft-paint-at-easel` asks for a brush that goes round once in the paint, three dabs counted on the canvas, a sweep and a fine line in its plane, the little fingertip on it, a palette level within a degree, both eyes' targets, a head tilted to the left and both soles back and home again. `craft-smear-clay-by-thumb` and `craft-carve-clay-with-loop` ask for both ends and the middle of each curved mark and for a stand that turns between them or is held. `craft-saw-plank` asks for the length and the depth of the strokes, the plane of the cut, the leaning trunk and the thumb far from the teeth, and `craft-sand-plank` for each stroke on the wood and the palm that sweeps it. The tests beside the file compare the instants, places and hands of each option.

- satisfied: true

# src/templates/performance/play/AutoMovieMotionHumanCraft.ts#AutoMovieMotionHumanCraft.throwClay

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Reach.arm` for each hand holds its place about the axis through a pass, or goes from one place to the next, and follows the rim live. The elbows are the `brace` of those arms on the inner thighs, over a seat that `Base.requireStationarySeatAndFeet` asks for. The joints of the wheel and of the clay move by `Mechanism.drive`. The speed of the wheel has to be written as a travel, and the clay keeps its profile under the hands. The member `drives` carries a tag for the joint that turns at a stated speed and one for the material that changes its shape.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each pass has its name, places and seconds from the author, and so have the joints and their travels. The function writes the instant at which a pass ends and no more. Where the clay is, the author states.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`craft-throw-on-wheel` asks for the palms one radius from the axis while they centre and shape the clay, for thumbs that open it from the middle to its wall, for a wall and fingers that rise by 7 cm together, for the leaning trunk and for elbows on the thighs through all passes. The spin of the wheel is asked in the test beside the file alone: no site of `AutoMovieArchetypePotteryWheel` turns with its head. A site off the axis on that head and a promise about its way would show the spin.

- satisfied: false

# src/templates/performance/play/AutoMovieMotionHumanCraft.ts#AutoMovieMotionHumanCraft.measureByTape

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Mechanism.drive` moves the blade out and in, a live goal of `Reach.arm` keeps the hook on the end, `Hand.driveHeld` presses the lock with the thumb, and a second `Reach.arm` holds the hook on.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The end, the place and the finger on the hook, the length and all seconds come from the author. The blade's travel is that length. The case goes where the held hook and the blade leave it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`craft-measure-plank` asks for the hook on the end from the first catch to the recoil, for the case 40 cm away and back, for a case that stands while the tape is read, for the thumb on the lock and the leaning trunk meanwhile, and for the index finger on the hook. The test beside the file compares the travel of the blade and the instants of the thumb.

- satisfied: true
