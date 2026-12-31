# src/templates/animals/AutoMovieArchetypeJellyfish.ts#AutoMovieArchetypeJellyfish.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/aquatic/animal-parts/declareJellyfishPart.ts#declareJellyfishPart`. When `build` is provided it delegates to `src/internal/templates/aquatic/animal-parts/declareJellyfishBuildPart.ts#declareJellyfishBuildPart`, composing a pulsing domed `bell`, `draw.constraints` (`"The bell is hollow under its top."` and `"The bell is hollow inside its margin."`), radial `margin{n}` follower sliders coupled to `contraction`, `thread{n}`/`thread{n}Link{k}` tentacle chains (with `thread{n}` aligned to `margin{n}_from` so limbs stay in world axes trailing along `-Z`, `side` matching `declareRadialLimbs`'s `(sin, -cos, 0)` outward-flexion sign, and preserving `root` mouth-arm port offsets) and `mouthArm{n}` chains. Otherwise it composes the standard chain declaration honoring `pulse`, counts and colors. No placement, count repair, fit or mass solving runs locally; Compiler, Geometry and Kinematics evaluate the pulsing form, chain placement, mass and findings.

Unresolved path: `src/internal/templates/aquatic/animal-parts/declareJellyfishBuildPart.ts:32,85-86,100-101,179-180,250` computes radial placement, vector normalization and mass share with host `Math` methods; owner: Archetypes templates; repair: replace with symbolic declarations or public primitives and re-review.

- satisfied: false
