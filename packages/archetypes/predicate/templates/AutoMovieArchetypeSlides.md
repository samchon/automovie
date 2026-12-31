# src/templates/AutoMovieArchetypeSlides.ts#AutoMovieArchetypeSlides.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/declareSlidesPart.ts#declareSlidesPart`, which maps each authored slide travel, home, stops and optional guide into a slide slot and delegates assembly to `src/internal/templates/mountParts.ts#mountParts`. One carrier/member guide pair is emitted per declared copy only when a guide is authored. Authored parts, slots, joint ranges, followers, locks and faulty values pass unchanged; no travel, stop, fit, clearance, mass or placement is calculated locally. The compiler and geometry owners evaluate slide travel, guide gaps, couplings and findings. The declaration emits one slot per slide and omits empty guide and optional fields. `src/templates/slides.test.ts` covers travel, guides, copies and missing mounts; execution and independent review remain unverified here.

- satisfied: true
