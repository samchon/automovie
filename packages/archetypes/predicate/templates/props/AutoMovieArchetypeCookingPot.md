# src/templates/props/AutoMovieArchetypeCookingPot.ts#AutoMovieArchetypeCookingPot.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCookingPot.part` delegates to `src/internal/templates/cooking-vessel/declareCookingPotPart.ts#declareCookingPotPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. All `COOKING_POT_BUILDS` entries (`wall`, `floor`, `foot`, `roughness`, `grip`, `handle`, `sides`, `lid.lip`, `lid.lift`, `lid.plate`) flow symbolically into the emitted pot and lid declaration with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared controls; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true

# src/templates/props/AutoMovieArchetypeCookingPot.ts#AutoMovieArchetypeCookingPot.lid

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCookingPot.lid` delegates to `src/internal/templates/cookingpot/declarePotLidPart.ts#declarePotLidPart`. Its recursive relative closure imports only `@automovie/interface` and relative declaration modules without cycles. All `COOKING_POT_LID_BUILD` fields including `build.plate`, `build.lip`, `build.slack`, `build.knob` and `build.lift` flow symbolically into the emitted lid declaration with no local solving or simulation. `@automovie/compiler` evaluates symbolic expressions and assemblies; `@automovie/geometry` evaluates shapes and frames; `@automovie/kinematics` evaluates declared controls; `@automovie/physics` evaluates matter, contact and mass; Motions retains animation timing and paths.

- satisfied: true
