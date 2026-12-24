# src/models/vehicles/land/AutoMovieArchetypeSeatbeltTongue.ts#AutoMovieArchetypeSeatbeltTongue.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

One steel plate in a moulded grip has a blade for the buckle, a window in the blade for the buckle's catch and an open slot for the belt. Three sites give the shoulder, the slot and the grip. The webbing is another object, left to a movement line through the slot. Mass, colliders and the open slot and window are the compiler's to work out from the outline.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Each edge of the outline is a sum of named sizes. The author states nine of them. The steel round the slot and the window's three sizes are dimensions with authored defaults, and `REFERENCE` says that no tongue was measured. The weights of plate and grip are the tabled densities of steel and ABS under the stated mass of the whole. Five linear rows keep the slot in the plate, the window in the blade and the grip round the plate.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A case looks through the slot and the blade's window, finds steel below that window, puts the shoulder on the origin and weighs the whole. Others are reported for a slot wider than the plate and for a window wider or longer than its blade. The cases of three cars pass the four edges of the reference blade into each buckle as deep as its shoulder. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
