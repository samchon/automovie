# src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.loose

## @evidence ../../../../src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.loose

Motion template that lets go of a drawn string. Paths are under `packages/motions/src/`. It declares aim, release and follow-through phases, the same side-on turn, look and bow arm along `internal/aimed-line/sightLine.ts#sightLine`, a follow-through hand place, the bow's carry, the arrow's `loose` along its own nock-to-tip line at the caller's speed, a drive of the bow string back to rest and a flat hand. It runs `internal/layered-action/performLayered.ts#performLayered`; the release and the arrow's departure are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`. The arm declares no body assistance on a carrier. The compiler selects the applicable ladder from the live carrier in `internal/reach/recourse.ts#recourse`.
