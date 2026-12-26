# `@automovie/archetypes`

Declare a model, garment or environment in TypeScript. Just as [motions](../motions/README.md) let you compose new actions from simpler movements, archetypes let you describe new objects and garments by combining parts, dimensions, connections and contact sites.

A chair can start with a furniture preset. For a different chair, supply its form and measurements. Both declarations can expose a site named `seat`, so the action of sitting can refer to the chair without copying a coordinate from its geometry.

## Compile a chair

```ts
import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";

const chair = AutoMovieArchetypeSeat.create({ kind: "dining", mass: 5 });
const compiler = new AutoMovieCompiler();
try {
  const result = compiler.model.compile(chair);
  for (const warning of result.warnings ?? []) console.warn(warning);
  if (result.success) {
    console.log(result.value.model.affordances.find(site => site.id === "seat"));
  } else {
    console.error(result.errors);
  }
} finally {
  compiler.close();
}
```

The mass is in kilograms. The [seat declaration](src/models/furniture/AutoMovieArchetypeSeat.ts) places the model origin on the floor and the seat frame at the top of the front edge. The example leaves wood roughness unspecified. The compiler reports the drawing default as a warning and still returns the seat.

## Choose a declaration

- [Models](src/models/index.ts) include furniture, props, architecture, vehicles, animals and plants. The [mug scene](../cli/scaffold/production/src/examples/mugBeat.ts) shows how a motion uses the sites on a prop.
- [Garments](src/models/garment/index.ts) describe pieces, seams and closures. `AutoMovieArchetypeShirt.draft` takes the wearer's measurements and the allowance for fit. `AutoMovieArchetypeSkirt.fromSections` starts from waist and hip sections.
- [Environments](src/environments/index.ts) combine buildings, passages, terrain and placed models. `AutoMovieArchetypeEnvironment` provides builders for those elements.

Import builders from the package root. The published package also exposes the category entry points `./props`, `./furniture`, `./architecture`, `./vehicles`, `./animals`, `./weapons`, `./garment`, `./gym`, `./sport`, `./music`, `./nature` and `./environments`.

The [compiler](../compiler/README.md) resolves these declarations. [Geometry](../geometry/README.md) constructs the shapes and garment cuts. [Physics](../physics/README.md) determines how cloth rests on a wearer.
