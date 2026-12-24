# src/models/props/instrument/AutoMovieArchetypeDesktopKeyboard.ts#AutoMovieArchetypeDesktopKeyboard.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A keyboard is a framed board over a bottom plate, with the sixty-one caps of the main ANSI block in the frame's opening. Every cap is carried by a button joint and its contact place goes down with it. The compiler refuses a block that runs through an edge of the board and caps that a thick floor and a long stroke leave no height. The function row, the arrow keys and a numeric keypad are not modelled, and the function's documentation says so.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Size and weight come together from one of two catalogued keyboards, or all four from the author. The margin round the keys is required. Floor, stroke, the caps' stand over the board and the gap between them are inputs of the build with authored defaults, the first three as shares of the height. A cap leaves half a stroke of room under its stroke. Each key lies where the widths of the keys to its left end, in key pitches of a cited layout. Two rows hold the block within the margin.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeDesktopKeyboard.test.ts` holds the maker's size and weight for any seed, finds five rows behind an even margin with the home row third, and counts one pressing cap for every key. The keyboard cases measure the pitch, the stagger of the rows and the space bar on a maker's keyboard and on one of an author's own sizes, press one key beside a still one and refuse five misfits. The count, the own sizes, the pressed key and the refusals are written and not run.

- satisfied: false
