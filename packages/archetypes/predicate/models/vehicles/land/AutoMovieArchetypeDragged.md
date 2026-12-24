# src/models/vehicles/land/AutoMovieArchetypeDragged.ts#AutoMovieArchetypeDragged.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Plough, harrow, log and sledge are each one rigid body with a hitch hook at the front. The plough also offers two handles and its share's point, and the sledge a bed. Soil resistance and draught force are left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Spans and mass come from the author, and the parts' sections are dimensions with authored references. The harrow declares one bar with its tines and repeats it, and its author states how many bars and tines there are.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Cases measure the plough's hitch and handles, the log's hook, the sledge's bed and runners, and a harrow of three bars whose last tine reaches the ground. A harrow without width and a bed lower than its runners are reported for their own reasons. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
