# src/templates/AutoMovieArchetypeFlex.ts#AutoMovieArchetypeFlex.between

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`between` delegates once to `src/internal/templates/declareFlexBetween.ts#declareFlexBetween`, which declares a center frame with a mount port per authored member and carry, fixes each member and carry to its own port, emits the authored span slide control and declares the bend form on each member. Authored placements, sag travel, member demands, publications and faults pass unchanged; the helper computes no sag curve, length, clearance or mass. The compiler and geometry owners evaluate the spans, bends and findings. Empty publication maps and absent carries are omitted. `src/templates/flex.test.ts` covers span bending, controls and missing mounts; execution and independent review remain unverified here.

- satisfied: true

# src/templates/AutoMovieArchetypeFlex.ts#AutoMovieArchetypeFlex.from

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`from` delegates once to `src/internal/templates/declareFlexFrom.ts#declareFlexFrom`, which attaches each authored free bend to its member, adds the named drive channel only when authored, maps member publications and optional drive bindings to rig channels, and emits one `AutoMovieArchetypePart.assemble` declaration. Authored bend specifications, drive definitions, placements, publications and faults pass unchanged; no bend angle, curve, chord, clearance or mass is calculated. The compiler and geometry owners evaluate bends, channels, couplings and findings. Only authored members and channels are emitted. `src/templates/flex.test.ts` covers driven and free bends, channels, mirrored uses and faulty slots; execution and independent review remain unverified here.

- satisfied: true
