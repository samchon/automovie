# src/templates/AutoMovieArchetypeLeaves.ts#AutoMovieArchetypeLeaves.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/declareLeavesPart.ts#declareLeavesPart`, which maps each authored leaf swing, home, stops and optional guide into a hinge slot and delegates the mounting assembly to `src/internal/templates/mountParts.ts#mountParts`. Every guide contributes one carrier/member ref pair per declared copy and is appended only when guides exist. Authored parts, slots, joint limits, followers, locks and faulty values pass unchanged; the helper performs no angular solving, collision checking, mass or clearance calculation. The compiler and geometry owners evaluate hinge travel, follower couplings, guide clearance and findings. The declaration emits one slot per leaf and omits empty guide and add-on fields. `src/templates/leaves.test.ts` covers unrelated fillings, followers, locks, guides and missing mounts; execution and independent review remain unverified here.

- satisfied: true
