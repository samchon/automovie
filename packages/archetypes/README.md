# `@automovie/archetypes`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/archetypes.svg)](https://www.npmjs.com/package/@automovie/archetypes) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/archetypes.svg)](https://www.npmjs.com/package/@automovie/archetypes) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://automovie.dev/docs/)

Makes the objects a scene uses, from props and furniture to buildings, vehicles, animals and the garments people wear. Each object names the places a person touches, such as a seat, a grip or a surface, so an action reaches the same geometry the picture draws.

A production made by `npx automovie create` already depends on this package. Install it yourself to place these objects in your own three.js scene or program.

## Example

Make a dining chair and read where its seat is.

```ts
import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";

const chair = AutoMovieArchetypeSeat.create(
  {
    kind: "dining",
    mass: 5, // kilograms
  },
  31,
);

const compiler = new AutoMovieCompiler();
const built = compiler.model.compile(chair);
if (built.success) {
  const seat = built.value.model.affordances.find(({ id }) => id === "seat");
  console.log(seat);
} else {
  for (const error of built.errors) console.error(error.path, error.fix);
}
compiler.close();
```

A producer returns a declaration, and the compiler builds the chair from it. The seed draws the dimensions the parameters leave free, so the same parameters and seed make the same chair.

## Garments

Garments are drafted from a wearer's measured arcs. `AutoMovieArchetypeSkirt.fromSections` takes waist and hip sections and a style. `AutoMovieArchetypeTrousers.draft` and `AutoMovieArchetypeShirt.draft` take the arcs of each level, with `closed: true` for a closed T-shirt and `sleeveless: true` for a sleeveless vest. `AutoMovieArchetypeDress.draft` sews a shirt torso to a skirt at the waist. `AutoMovieArchetypeCoat.draft` and `AutoMovieArchetypeHoodie.draft` take those of a shirt, and `AutoMovieArchetypeSock.draft` takes the finished girths of a sock. `AutoMovieArchetypePattern.draft` drafts an individual block. `AutoMovieArchetypeUnderwear.draft` declares a sports set from the wearer's measures and knitted cloth in the garments you choose.

These functions return garment declarations. The compiler cuts, places and fits them on the wearer and checks coverage. A skirt and trousers hang from the waist centre. A shirt hangs from the midpoint between the shoulder tips.

## Learn more

[Archetypes](https://automovie.dev/archetypes/) draws every object. The [API documents](https://automovie.dev/api/modules/_automovie_archetypes.html) list each producer and its parameters.
