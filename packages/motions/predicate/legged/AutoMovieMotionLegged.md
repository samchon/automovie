# src/legged/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.plan

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc covers:

- what the plan decides: each stride's gait and lead, and every foot's landing and lift-off;
- how a gait is chosen: by a cue, else by the table's change points with hysteresis;
- how strides are timed: dynamic similarity across heights (Alexander and Jayes 1983) and Hildebrand phases and duty factors;
- how leads are chosen and changed, how a change of gait passes, and how departures and halts are square;
- what a formation's shared cues give;
- that skill and seed do not vary the plan;
- every refusal, with the field it names.

## @evidence contracts/development/implementation.md#principled-implementation

The law composes engine kernels over interface data; it does not plan motion itself.

- **Clocks.** Each gait's stride clock is `AutoMovieEngineMotionCycle.fromDistance` over the course's speed profile, with the table's stride-length rows scaled to the body. A stride runs on the clock of the gait it starts in, so the published clock is continuous across changes. A stride runs from the reference foot's touchdown, so a leaded gait's boundary falls in its suspension and a lead change swaps all four feet there.
- **Changes of gait.** Feet blend by `minimumJerkShare` over the cited number of strides: one between gaits of the same symmetry (Argue and Clayton 1993), two and a half between a symmetrical and a leaded gait (Nauwelaerts et al. 2013). The last old stride is lengthened or shortened by the one shift that keeps each foot's swing between the two gaits' steady swings (Hildebrand 1965). A cue's change instead fixes the shift that ends the old stride at the cue's start, within half a stride, so a formation changes at the command's second.
- **Departure, halts and lead.** A departure, from the plan's starting stand or after any pause, starts its stride afresh. It lifts a fore first in a symmetrical gait (Argue and Clayton 1993) and the trailing hind first in a leaded one (Bertram and Gutmann 2009). At a stop a foot in the air finishes its swing at the slowest cadence, so the halt is square. The lead is the inside one of the turn the entity is in or comes to.
- **Backing.** A backed leg takes the table's backward gait, the rein-back's diagonal two-beat without suspension (FEI Dressage Judging Manual 2024). A table without one refuses the leg.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each gait's clock is built once, on first use, and every stride boundary is one inverse read of it.

- Strides are enumerated once, in order, and the stances once per foot.
- The stride-shift search tries a fixed set of candidates: two bounds for each of three touchdown copies per foot. A cued change reads its shift from one inverse clock read and searches only the copies.
- The published clock finds a second's stride by binary search over the strides.
- The cost is linear in the number of strides, with no stepping in time.
