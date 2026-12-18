# src/templates/everyday/dressing/AutoMovieMotionHumanDressing.ts#AutoMovieMotionHumanDressing.fasten

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared fastening action from src/internal/fastening/prepareFastenAction.ts#prepareFastenAction for a fixed rigid button or zip prop, composing authored phases, leads, contacts and custody declarations; the Motion compiler solves reach, clearance and fastener motion.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanDressing.fasten delegates to prepareFastenAction, whose phase, contact, reach and drive declarations are built from the occurrence parameters and cited fastener guidance; no solver, fit or retargeting runs in the template.
