# src/models/nature/AutoMovieArchetypeTent.ts#AutoMovieArchetypeTent.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The relief tent declares every sheet of cloth by its corners: side walls, two roof halves, a hip and two flanks over each vestibule, the vestibules' walls and the jambs beside the outer doors, and an inner tent whose end walls are outlines with the doorway cut from the sill. Both tents are hollow, so a performer passes from an outer door through an inner one onto the groundsheet. Four doors are apertures of the sizes the openings are cut to. Sizes are drawn from the specification or, for a specimen, stated by the author. The poles, guy lines, door flaps and windows are not declared, and the cloth does not move. The compiler finds slopes, normals, volumes and weight.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Corners are halves of the named sizes, a sheet's upper face lies one `canvas` above its lower face, and a jamb is half of what the end's width leaves beside the door, less the wall it meets. A relation keeps the inner tent clear of every sheet of the outer one, read from the built cloth. Rows of the draw state that the inner tent is the smaller of the two, which distances alone do not tell, and keep a drawn one under the ridge. A doorway that would cut the slope of its roof has an outline that crosses itself, and geometry reports it. The specification's drawings give each size with its tolerance of 3 %, and `canvas` is an authored thickness, since the specification gives weights of cloth and no thickness.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The structure tests draw fifty seeds and compare every size with the drawing and with the built sheets, find the jambs at the doors' edges, the lintels at their heights and the inner tent hollow, and report an inner tent wider than the outer one. The outdoor and plant cases stand the tent on the ground, find its ridge and set its outer doors at the vestibules' ends. They also build a tent of own sizes, and report one that reaches into the vestibules' cloth and one whose doorway cuts the roof. The new cases have not run in CI.

- satisfied: false
