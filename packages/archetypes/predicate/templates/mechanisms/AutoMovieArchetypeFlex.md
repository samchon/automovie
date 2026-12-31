# src/templates/mechanisms/AutoMovieArchetypeFlex.ts#AutoMovieArchetypeFlex.between

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`between` delegates once to `src/internal/templates/declareFlexBetween.ts#declareFlexBetween`, which declares a center frame with a mount port per authored member and carry, fixes each member and carry to its own port, emits the authored span slide control, forwards optional `publish.draw` and `publish.ground` unchanged, and declares the bend form on each member. Authored placements, sag travel, member demands, publications and faults pass unchanged; the helper computes no sag curve, length, clearance or mass. The compiler and geometry owners evaluate the spans, bends and findings. Empty publication maps and absent carries, `draw` and `ground` are omitted.

- satisfied: true

# src/templates/mechanisms/AutoMovieArchetypeFlex.ts#AutoMovieArchetypeFlex.from

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`from` delegates once to `src/internal/templates/declareFlexFrom.ts#declareFlexFrom`, which attaches each authored free bend to its member, adds the named drive channel only when authored, maps member publications and optional drive bindings to rig channels, forwards optional `publish.draw` and `publish.ground` unchanged, and emits one `AutoMovieArchetypePart.assemble` declaration. Authored bend specifications, drive definitions, placements, publications and faults pass unchanged; no bend angle, curve, chord, clearance or mass is calculated. The compiler and geometry owners evaluate bends, channels, couplings and findings. Only authored members, channels, `draw` and `ground` are emitted.

- satisfied: true
