# src/models/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Cut lines, side seams, darts, the held waist and the places hands reach are declared for an unlined fitted skirt. By choice a zip that the dressing fastens opens the left side above the hip.

A pocket is a place on whole cloth, without a slit or a bag (`src/internal/garment-skirt/skirtPockets.ts`). It waits for the compiler to cut a slit inside a piece.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Points are written as formula nodes over the author's arcs and angles. For each quarter the compiler solves the waist corner until its waist, less the dart, is the stated arc.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/garment/AutoMovieArchetypeSkirt.test.ts` cuts a plain skirt, lists its hand sites with and without pockets, and opens a zip whose teeth climb both lips. It refuses a hip narrower than the waist and a dart reaching below the hip, each by the field the author wrote.

The zip is written and not run.

- satisfied: false

# src/models/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.fromSections

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The same skirt is declared against waist and hip sections of a wearer instead of finished arcs. Measuring those sections and laying the cloth on the body stay with the compiler.

Its pockets are places on whole cloth as in `draft`, and wait for the same slit.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Each quarter is a section's arc plus the author's signed ease, left as a declared sum. When further stations are given, a declared maximum lets the widest one govern the hip.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/garment/AutoMovieArchetypeSkirt.test.ts` cuts a skirt from two literal sections and measures its hip as a wider and as a narrower station is added. Two more tests give a section centre and a station's ease that are no numbers and find the finding under a public field, never under an internal figure.

The measured hip is written and not run.

- satisfied: false
