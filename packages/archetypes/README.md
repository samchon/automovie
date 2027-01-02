# `@automovie/archetypes`

Declare objects, garments and other coverings in TypeScript through two layers: reusable **primitives** and parameterized **templates**. A production composes concrete instances from public builders, or composes its own parts from the same primitives.

Import every public builder from the package root (`@automovie/archetypes`). The root exports only `./primitives` and `./templates`.

## Compile a chair

```ts
import {
  AutoMovieArchetypePart,
  AutoMovieArchetypeSeat,
} from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";

const chair = AutoMovieArchetypePart.model(
  "chair",
  AutoMovieArchetypePart.use(
    AutoMovieArchetypeSeat.part({ kind: "dining", mass: 5 }),
  ),
);
const compiler = new AutoMovieCompiler();
try {
  const result = compiler.model.product(chair, { type: "affordances" });
  for (const warning of result.warnings ?? []) console.warn(warning);
  if (result.success) {
    console.log(result.value.find(site => site.id === "seat"));
  } else {
    console.error(result.errors);
  }
} finally {
  compiler.close();
}
```

The mass is in kilograms per place. The [seat declaration](src/templates/furniture/AutoMovieArchetypeSeat.ts) places the model origin on the floor and the seat frame at the top of the front edge. Read the warnings even when compilation succeeds.

## Choose model detail

Pass `detail: "high"` on `AutoMovieArchetypePart.use(...)` to select a family's high-detail surfaces; omitting `detail` selects `"low"`. For example, `AutoMovieArchetypePart.use(AutoMovieArchetypeCat.part(), { detail: "high" })` selects the family's high-detail drawings while keeping the same mass, joints, contact sites and colliders.

For your own rigid parts, attach a declarative `drawing` (such as a revolved profile, lofted sections, or eased form) to an `AutoMovieArchetypePart.leaf({ element, ports, drawing })` or supply a `drawings` map on a family's `.part(...)` call. Only the visible surfaces change. The low-detail physical elements still determine contact and mass.

## Sew pieces into one cut

This scarf uses the same strip twice. Each block gives the strip a distinct name, so the seam can refer to both copies. The dimensions and seam allowance are in metres.

```ts
import {
  AutoMovieArchetypeGarmentDraft,
  AutoMovieArchetypeGarmentFabric,
  AutoMovieArchetypeGarmentPiece,
  AutoMovieArchetypeGarmentSeam,
} from "@automovie/archetypes";

const cloth = AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock" });
const half = AutoMovieArchetypeGarmentPiece.strip({
  id: "panel", width: 0.15, length: 1.5, allowance: 0.005,
  free: { top: "end", bottom: "end", left: "edge" },
});
const a = AutoMovieArchetypeGarmentPiece.block({ id: "a", part: half });
const b = AutoMovieArchetypeGarmentPiece.block({ id: "b", part: half });
const seam = AutoMovieArchetypeGarmentSeam.join({
  id: "centre", a: a.ports.right!, b: b.ports.right!,
});
const scarf = AutoMovieArchetypeGarmentDraft.draft(undefined, {
  id: "scarf", density: cloth.density, fabric: cloth, parts: [a, b, seam],
});
```

The panels become `a.panel` and `b.panel`. Each port names a directed stitch run. The join reverses the second port for sewing. Request `compiler.model.product(scarf, { type: "cut" })` in an open compiler session to inspect the cut and its findings.

## Dress a wearer

For items worn independently, such as a shirt and a sling, give each cut its own `AutoMovieArchetypeDressing.layer` with a unique id, placement, fabric, clearance and stretch limit. Reuse a cut with different placements without changing its pattern.

Pass the wearer and layers to `AutoMovieArchetypeDressing.draft` in order from the skin outward. For a coverage check, specify `coverage` on the dressing. Each region's `by` lists the layer ids that may cover it together. Request `compiler.model.product(dressing, { type: "fit" })` to check the layers together.

## Choose a declaration

- [Primitives](src/primitives/index.ts) are reusable building blocks for assembly, shapes, deformables, physical inputs and garments.
- [Templates](src/templates/index.ts) include the general composition mechanisms and the domain subject templates for props, furniture, architecture, vehicles, animals, weapons, gym, sport, music, nature and garments. The [mug scene](https://github.com/samchon/automovie/blob/master/packages/cli/scaffold/production/src/examples/mugBeat.ts) shows how a motion uses the sites on a prop.
- For garments, `AutoMovieArchetypeShirt.draft` takes the wearer's measurements and the allowance for fit. `AutoMovieArchetypeSkirt.fromSections` starts from waist and hip sections.

Import builders from the package root. The published package exposes only the root entry and package metadata; the legacy `./garment` and domain subpaths are retired.

The [compiler](https://github.com/samchon/automovie/blob/master/packages/compiler/README.md) resolves these declarations. [Geometry](https://github.com/samchon/automovie/blob/master/packages/geometry/README.md) constructs the shapes and garment cuts. [Physics](https://github.com/samchon/automovie/blob/master/packages/physics/README.md) determines how cloth rests on a wearer.
