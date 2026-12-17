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
2. Cut the garment from those arcs and its signed ease, and include the levels between the named sections. `AutoMovieArchetypeSkirt.fromSections` takes the two sections and a style. `AutoMovieArchetypeTrousers.draft` and `AutoMovieArchetypeShirt.draft` take the arcs of each level. Keep the cut for every wearer and pose. New measures need a new cut.
3. Put the cut on with `AutoMovieCoreGarmentCompiler.wear` from `@automovie/core`. Give it the wearer's surface, the point that places the garment, the measured fabric and the least clearance. A skirt and trousers are placed by the centre of the waist they hang from, a shirt by the point midway between the shoulder tips. A ring or a bar serves as a hanger. The result is the cloth at rest, or the reasons why it does not fit.
4. Cut single blocks of your own with `AutoMovieArchetypePattern.draft`, or declare a whole garment and cut it with `AutoMovieCoreGarmentCompiler.cut`.

Each fit holds for one wearer pose. Declare cloth that follows a moving body in [`@automovie/motions`](../motions/README.md#hang-cloth-from-a-moving-body).

For a fitted sports set, use `AutoMovieArchetypeUnderwear.preparePose` with the neutral wearer, the wearer's measures and the knitted cloth. Without a choice it cuts and fits a bra and boxer briefs. Update the Float32 layers from the displayed skin after deformation, and show them only when the coverage report succeeds. The report covers the measured pose. Elastic retention, full-body collisions and motion between poses require separate evidence.

## Learn more

[Archetypes](https://automovie.dev/archetypes/) draws every object. The [API documents](https://automovie.dev/api/modules/_automovie_archetypes.html) list each producer and its parameters.
