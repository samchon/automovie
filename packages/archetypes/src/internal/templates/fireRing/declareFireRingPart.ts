import { FIRE_RING_BANDS } from "./FIRE_RING_BANDS";
import { FIRE_RING_COLORS } from "./FIRE_RING_COLORS";
import { FIRE_RING_UNITS } from "./FIRE_RING_UNITS";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeFireRing } from "../../../templates/nature/AutoMovieArchetypeFireRing";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A steel band round a fire, one wall whether round or made of flat plates. */
export function declareFireRingPart(
  input: AutoMovieArchetypeFireRing.IPartParams = {},
): IAutoMoviePartAssembly {
  const sizeBands: typeof AutoMovieArchetypeFireRing.BANDS = FIRE_RING_BANDS;
  const defaultColors: typeof AutoMovieArchetypeFireRing.COLORS = FIRE_RING_COLORS;
  const units: typeof AutoMovieArchetypeFireRing.UNITS = FIRE_RING_UNITS;
  const published = sizeBands[input.kind ?? "campground"];
  const diameter: M = input.diameter ?? published.diameter.value;
  const height: M = input.height ?? published.height.value;
  const wall: M = input.wall ?? published.wall.value;
  const outer = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const inner = AutoMovieArchetypeMeasure.difference(outer, wall);
  const plates = input.plates;
  const half = plates === undefined ? undefined : AutoMovieArchetypeMeasure.ratio(180, plates);
  const shape: IAutoMoviePartLeaf["element"]["shape"] = {
    type: "tube",
    stations: [
      { y: 0, outer, inner },
      { y: height, outer, inner },
    ],
    ...(plates === undefined || half === undefined
      ? {}
      : {
          segments: plates,
          arc: {
            from: AutoMovieArchetypeMeasure.difference(90, half),
            to: AutoMovieArchetypeMeasure.difference(450, half),
          },
          radii: "face" as const,
        }),
  };
  const edgeY = height;
  const edgeZ = AutoMovieArchetypeMeasure.difference(outer, AutoMovieArchetypeMeasure.product([0.5, wall]));
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const sites: Record<string, AutoMovieArchetypeContact.Site> = {
    edge: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, edgeY, edgeZ], []),
    }),
    fire: AutoMovieArchetypeContact.round({
      frame: identity,
      radius: inner,
    }),
  };
  const body = AutoMovieArchetypePart.leaf({
    element: {
      material: input.material ?? "steel",
      color: input.color ?? defaultColors.wall,
      weight: { type: "allocated" },
      shape,
    },
    ports: {
      base: { frame: identity, accepts: "both" },
      edge: { frame: AutoMovieArchetypeLocalFrame.turns([0, edgeY, edgeZ], []), accepts: "both" },
    },
    sites,
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
  const massKg: M = input.massKg ?? published.mass.value;
  const fixed: Partial<Record<"diameter" | "height" | "wall" | "mass", number>> = {};
  if (typeof diameter === "number") fixed.diameter = diameter;
  if (typeof height === "number") fixed.height = height;
  if (typeof wall === "number") fixed.wall = wall;
  if (typeof massKg === "number") fixed.mass = massKg;
  return AutoMovieArchetypePart.assemble({
    base: "ring",
    uses: { ring: AutoMovieArchetypePart.use(body) },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("ring", "base"),
      edge: AutoMovieArchetypePart.ref("ring", "edge"),
    },
    sites: {
      edge: AutoMovieArchetypePart.ref("ring", "edge"),
      fire: AutoMovieArchetypePart.ref("ring", "fire"),
    },
    totalKg: massKg,
    draw: AutoMovieArchetypeDraw.draw({
      family: "fireRing",
      units,
      fixed,
      limits: {
        diameter: AutoMovieArchetypeDraw.limitPositive<"diameter">("m", "Fire ring diameter must be positive."),
        height: AutoMovieArchetypeDraw.limitPositive<"height">("m", "Fire ring height must be positive."),
        wall: AutoMovieArchetypeDraw.limitPositive<"wall">("m", "Fire ring wall thickness must be positive."),
        mass: AutoMovieArchetypeDraw.limitPositive<"mass">("kg", "Fire ring mass must be positive."),
      },
      constraints: [
        AutoMovieArchetypeDraw.constraint<"diameter" | "wall">({
          terms: { diameter: 0.5, wall: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The wall leaves room for the fire.",
        }),
      ],
    }),
  });
}
