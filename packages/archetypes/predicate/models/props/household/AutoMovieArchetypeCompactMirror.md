# src/models/props/household/AutoMovieArchetypeCompactMirror.ts#AutoMovieArchetypeCompactMirror.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The pocket compact comes from the clamshell declaration it shares with the powder compact: base, lid, inner mirror and one hinge behind the case. The hand mirror is a round frame with a glass in it and a rigid oval handle.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A compact states its diameter, thickness and mass. Its chamfer, knuckles, tab and the lid's opening, and a hand mirror's bevel and back, are inputs of the build with authored defaults. Two constraints in `declareClamshell.ts` leave room for the hinge, and three in `createHandMirror.ts` keep glass, frame and handle. They are particular to these models and leave when a general check reports the same sizes. The reflection belongs to the renderer.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The compact-mirror cases check the shut and the opened compact and the resting hand mirror, and a small compact and a large mirror of other sizes and builds, which have not run yet. Five more report a case too thin for its hinge or as tall as it is wide, a frame that covers the glass or is narrower than its bevel, and a handle shorter than a hand.

- satisfied: false
