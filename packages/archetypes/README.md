# `@automovie/archetypes`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/archetypes.svg)](https://www.npmjs.com/package/@automovie/archetypes) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/archetypes.svg)](https://www.npmjs.com/package/@automovie/archetypes) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://automovie.dev/docs/)

Makes the objects a scene uses, from props and furniture to buildings, vehicles, animals and the garments people wear. Each object names the places a person touches, such as a seat, a grip or a surface, so an action reaches the same geometry the picture draws.

A production made by `npx automovie create` already depends on this package. Install it yourself to place these objects in your own three.js scene or program.

## Example

Make a dining chair and read where its seat is.

```ts
import { AutoMovieArchetypeSeat } from "@automovie/archetypes";

const chair = AutoMovieArchetypeSeat.create({ kind: "dining" }, 31);
if (chair.success) {
  const seat = chair.value.affordance("seat").frame;
}
```

The seed draws the dimensions the parameters leave free, so the same parameters and seed make the same chair.

## Garments

Keep a cut independent of its wearer. Work in metres with +Y up. On the neutral individual, +X points to the wearer's left and +Z to the front.

1. Call `AutoMovieHumanGarmentWearer.prepare(skin)` from `@automovie/human`. Use the binding's `section(center)` at waist and hip height. Each cut must give one closed loop around the supplied centre. The four arcs exclude ease.
2. Pass those sections and a style to `AutoMovieArchetypeSkirt.fromSections`. Retain the resulting cut for every placement. Call `fit` with a prescribed waist for a hanger, or add the selected wearer surface to settle on a prescribed envelope around it. That fit can leave the skin unloaded or unresolved. Call `wear` to admit the fit only when frictionless normal loads at the actual skin triangles balance every free particle. It needs a clearance of at least half the cloth thickness, and spring cloth must give a positive `thickness`, `compliance` and `bendCompliance`. Both results keep the waistband prescribed and describe one static pose. Request `measurePressure` to recover discrete pressure from resolved skin loads on free particles. To follow an elastic cut, pass the accepted fit, current support, velocities and next band displacement to `advance`. Supply the next wearer on the same topology. The step checks the straight path between delivered poses. Sliding friction requires a sourced coefficient and transition speed. The prescribed band cannot establish frictional retention. A refusal carries the original findings. Changing the style or sections requires a new cut.
3. For custom panels, check the stitch loops with `AutoMovieArchetypePattern.validate`. Join reversed spans with `AutoMovieCoreGarmentSeams.compile` from `@automovie/core`. Each free run needs an opening name. The generic compiler retains folded material flat. The skirt recipe builds the folds. Inspect strain with `AutoMovieCoreGarmentFabric` and check swept trial gaps with `AutoMovieCoreGarmentContact`.
4. For articulated cuts, use `AutoMovieArchetypeShirt.prepare` or `AutoMovieArchetypeTrousers.prepare`. Draft them from the wearer's four quarter arcs at each level, as `AutoMovieHumanGarmentWearer.section` from `@automovie/human` measures them, with signed ease per arc. Include the levels between the named sections. Trouser waist darts take their intake between their legs. Place trousers on a standing wearer with the prepared `wear`, which lays each sewn row on the wearer's own section, keeps its girth and reports the worst principal stretch, shear and compression against the flat charts. Then check contact and coverage with `AutoMovieCoreGarmentContact` and `AutoMovieCoreGarmentCoverage`. Supply performed arm directions or leg bends. Use `AutoMovieMotionGarmentDressing` and `AutoMovieMotionGarmentClosures` from `@automovie/motions` to check transfers and fasteners. `AutoMovieCoreGarmentLayers` handles declared local contacts. Check the complete surface separately.
5. Preflight concurrent tracks with `AutoMovieCoreGarmentBudget.check`. Record each instance with `AutoMovieMotionGarmentPose.prepare`. Evaluate the displayed pose in `fit` and admit each entire linear interval in `check`. A failed interval ends the accepted prefix. Reprepare when its pose, support, material, cut or clock changes.
6. Pair each accepted history with its opaque finish. Bind `AutoMovieRenderGarment.prepare(layers)` from `@automovie/render` to the film's `softPropsAt`. For a static snapshot, pass the same layers to `AutoMovieExport.garment(request, layers, t)` from `@automovie/exchange` as described under "Snapshot fitted garments" in its `docs/export.md`.

For a fitted sports set, use `AutoMovieArchetypeUnderwear.preparePose` with the neutral wearer. Update both Float32 layers from the displayed skin after deformation. Reveal them only when coverage succeeds. For a single public pose, `verifyPresentation` supplies sports layers when the selection is absent and refuses explicit omissions. The check covers the measured pose and samples. Elastic retention, full-body collisions and motion between poses require separate evidence.

## Learn more

[Archetypes](https://automovie.dev/archetypes/) draws every object. The [API documents](https://automovie.dev/api/modules/_automovie_archetypes.html) list each producer and its parameters.
