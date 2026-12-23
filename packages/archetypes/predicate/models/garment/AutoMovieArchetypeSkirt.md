# src/models/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Cut lines, side seams, darts, the held waist and the places hands reach are declared for an unlined fitted skirt. Pockets are contact sites at their mouths; no bag is sewn behind them, and there is no zip or lining.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Points are written as formula nodes over the author's arcs and angles. For each quarter the compiler solves the waist corner until its waist, less the dart, is the stated arc.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Tests cut a plain skirt and list its hand sites with and without pockets. They refuse a hip narrower than the waist and a dart reaching below the hip, each by the field the author wrote.

- satisfied: true

# src/models/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.fromSections

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The same skirt is declared against waist and hip sections of a wearer instead of finished arcs. Measuring those sections and laying the cloth on the body stay with the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Each quarter is a section's arc plus the author's signed ease, left as a declared sum. When further stations are given, a declared maximum lets the widest one govern the hip.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

One test cuts a skirt from two literal sections. Two more give a section centre and a station's ease that are no numbers and find the finding under a public field, never under an internal figure.

- satisfied: false
