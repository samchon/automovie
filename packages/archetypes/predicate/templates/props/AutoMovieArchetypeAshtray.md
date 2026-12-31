# src/templates/props/AutoMovieArchetypeAshtray.ts#AutoMovieArchetypeAshtray.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` forwards authored model, diameter, height, wall, notch selection, matter, mass and colour to `src/internal/templates/ashtray/declareAshtrayPart.ts#declareAshtrayPart`. The helper composes a public `AutoMovieArchetypeTurned.vessel` body and, when notches are requested, one public `AutoMovieArchetypeTurned.solid` arc repeated around `+Y` via a circle `course` (`least: 0`) so repeated notch geometry and `rest-` sites (`each: "copy"`) are declared once. Radii, wall, bore, cut height, arc limits and notch rest frames pass symbolically through `AutoMovieArchetypeMeasure`, matter comes from `AutoMovieArchetypeMatter`, and `rest`, `body`, `inside`, `mouth` and `edge` are exported explicitly on the frame rig. No legacy model or private helper is imported; the compiler and engine evaluate geometry, repetition, mass, placement and site projection.

- satisfied: true
