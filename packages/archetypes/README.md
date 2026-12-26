# `@automovie/archetypes`

Declare objects, garments, other coverings and environments in TypeScript. You can use a preset or compose a new family in your production. A door and a cabinet can share a hinge design and still have independent dimensions, joints and contact sites.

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

The mass is in kilograms per place. The [seat declaration](src/models/furniture/AutoMovieArchetypeSeat.ts) places the model origin on the floor and the seat frame at the top of the front edge. Read the warnings even when compilation succeeds.

## Choose model detail

For a family that offers `detail`, omitting it selects `"low"`. For example, `AutoMovieArchetypeCat.create({ detail: "high" })` selects the family's drawings. Keep the same dimensions and seed when switching views.

For your own rigid parts, sketch 2D outlines with `AutoMovieArchetypeSketch.section` and pass them to `AutoMovieArchetypeSketch.loft` in order of increasing station. By default each outline lies in the part's XZ plane at the given Y height in metres. Pair each form with the part or feature it replaces. Pass the complete list to `AutoMovieArchetypeDetail.apply(model, { detail: "high", drawings })`. Only the visible surfaces change. The original parts still determine contact and mass.

## Sew pieces into one cut

This scarf uses the same strip twice. Each block gives the strip a distinct name, so the seam can refer to both copies. The dimensions and seam allowance are in metres.

```ts
import {
  AutoMovieArchetypeGarment as Garment,
  AutoMovieArchetypeGarmentFabric,
} from "@automovie/archetypes";

const cloth = AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock" });
const half = Garment.strip({
  id: "panel", width: 0.15, length: 1.5, allowance: 0.005,
  free: { top: "end", bottom: "end", left: "edge" },
});
const a = Garment.block({ id: "a", part: half });
const b = Garment.block({ id: "b", part: half });
const seam = Garment.join({ id: "centre", a: a.ports.right!, b: b.ports.right! });
const scarf = Garment.draft(undefined, {
  id: "scarf", density: cloth.density, fabric: cloth, parts: [a, b, seam],
});
```

The panels become `a.panel` and `b.panel`. Each port names a directed stitch run. The join reverses the second port for sewing. Request `compiler.model.product(scarf, { type: "cut" })` in an open compiler session to inspect the cut and its findings.

## Dress a wearer

For items worn independently, such as a shirt and a sling, give each cut its own `AutoMovieArchetypeDressing.layer` with a unique id, placement, fabric, clearance and stretch limit. A covering such as `AutoMovieArchetypeDrape.draft` can share the wearer with clothing. Reuse a cut with different placements without changing its pattern.

Pass the wearer and layers to `AutoMovieArchetypeDressing.draft` in order from the skin outward. For a coverage check, specify `coverage` on the dressing. Each region's `by` lists the layer ids that may cover it together. Request `compiler.model.product(dressing, { type: "fit" })` to check the layers together.

## Choose a declaration

- [Models](src/models/index.ts) include furniture, props, architecture, vehicles, animals and plants. The [mug scene](https://github.com/samchon/automovie/blob/master/packages/cli/scaffold/production/src/examples/mugBeat.ts) shows how a motion uses the sites on a prop.
- [Garments](src/models/garment/index.ts) describe pieces, seams and closures. `AutoMovieArchetypeShirt.draft` takes the wearer's measurements and the allowance for fit. `AutoMovieArchetypeSkirt.fromSections` starts from waist and hip sections.
- [Environments](src/environments/index.ts) combine buildings, passages, terrain and placed models. `AutoMovieArchetypeEnvironment` provides builders for those elements.

Import builders from the package root. The published package also exposes the category entry points `./props`, `./furniture`, `./architecture`, `./vehicles`, `./animals`, `./weapons`, `./garment`, `./gym`, `./sport`, `./music`, `./nature` and `./environments`.

The [compiler](https://github.com/samchon/automovie/blob/master/packages/compiler/README.md) resolves these declarations. [Geometry](https://github.com/samchon/automovie/blob/master/packages/geometry/README.md) constructs the shapes and garment cuts. [Physics](https://github.com/samchon/automovie/blob/master/packages/physics/README.md) determines how cloth rests on a wearer.
