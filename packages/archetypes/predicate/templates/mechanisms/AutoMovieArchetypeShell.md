# src/templates/mechanisms/AutoMovieArchetypeShell.ts#AutoMovieArchetypeShell.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/declareShellPart.ts#declareShellPart`, which forwards the authored body, panels, publications and faults to `src/internal/templates/mountParts.ts#mountParts` and copies authored seams only when present. No panel placement, seam welding, clearance, mass or contact is solved locally. The compiler and geometry owners evaluate panels, seams, mounted parts, masses and findings. Empty seams and absent optional fields are omitted.

- satisfied: true
