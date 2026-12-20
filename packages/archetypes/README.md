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

Use measured arcs before ease. Declare ease separately for each quarter and include the levels between the named sections. `AutoMovieArchetypeSkirt.fromSections` takes waist and hip sections and a style. `AutoMovieArchetypeTrousers.draft` and `AutoMovieArchetypeShirt.draft` take the arcs of each level. Use `AutoMovieArchetypePattern.draft` for individual blocks.

These functions return garment declarations. The compiler owns the cut, placement, fit and coverage checks. A skirt and trousers hang from the waist centre. A shirt hangs from the midpoint between the shoulder tips.

Use `AutoMovieArchetypeUnderwear.draft` with the wearer's measures and knitted cloth to declare a sports set. The default choice is a bra and boxer briefs. Show fitted layers only when coverage succeeds for the displayed pose. Elastic retention, full-body collisions and motion between poses require separate evidence.

## Learn more

[Archetypes](https://automovie.dev/archetypes/) draws every object. The [API documents](https://automovie.dev/api/modules/_automovie_archetypes.html) list each producer and its parameters.
