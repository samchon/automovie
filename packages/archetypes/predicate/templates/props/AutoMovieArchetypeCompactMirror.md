# src/templates/props/AutoMovieArchetypeCompactMirror.ts#AutoMovieArchetypeCompactMirror.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` dispatches `clamshellCompact` and `handMirror` to `src/internal/templates/compactmirror/declareCompactMirrorPart.ts#declareCompactMirrorPart`. For a clamshell compact, the helper composes base floor/rim, powder pan, optional powder decal coat with `worn` look channel, three-knuckle hinge leaves and a lid carrying rim, cover, glass mirror and lifting tab through public `AutoMovieArchetypeFrame.part` and `AutoMovieArchetypeLeaves.part` (`lidHinge` over `[0, opening]`), publishing `baseGrip`, `pan`, `face`, `lidTab` and optional `worn`. For a hand mirror, it composes bevelled frame, back, glass mirror and oval-section handle (`AutoMovieArchetypeTaper.oval`), publishing `face` and `grip`. Every dimension, offset and mass rule uses public `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeMatter` and primitives with zero legacy or private helper imports. The compiler and engine evaluate solids, hinge, look channel, matter and sites.

- satisfied: true
