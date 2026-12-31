# src/templates/AutoMovieArchetypeTensionMechanism.ts#AutoMovieArchetypeTensionMechanism.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeTensionMechanism.part` delegates once to `src/internal/templates/tension-mechanism/declareTensionMechanism.ts#declareTensionMechanism`. The helper composes elastic limbs through the public `AutoMovieArchetypeFlex.from` template, then adds routed lines, mounted catches, triggers and cranks with public `AutoMovieArchetypePart` joints, follows couplings through `AutoMovieArchetypeCoupling.follow` or `.stroke`, and merges caller channels and couplings into the flex rig. Published names and conflicts follow the same ref and variant rules as the other templates; it imports no legacy model or private cross-builder helper.

No bend angle, line length, tension, sag, trigger travel, ratchet tooth or coupling relation is solved here. Geometry, compiler and physics own bend fitting, line routing, joint travel, couplings and findings; `src/templates/tensionMechanism.test.ts` checks limbs, a routed line, catches, triggers, cranks, channels, couplings, controls and a faulty linkage mount. Those cases are written and not run in this revision.
