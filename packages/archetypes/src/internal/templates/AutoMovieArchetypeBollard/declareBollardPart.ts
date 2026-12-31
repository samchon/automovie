import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeBollard } from "../../../templates/architecture/AutoMovieArchetypeBollard";
import { BOLLARD_CONSTANTS } from "./BOLLARD_CONSTANTS";
const { BOLLARD_BANDS, BOLLARD_COLORS, BOLLARD_MODELS, BOLLARD_UNITS } = BOLLARD_CONSTANTS;

type Dimension = AutoMovieArchetypeBollard.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;

const mul = AutoMovieArchetypeMeasure.product;
const SHAFT_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[1, 0], [1, 0.94], [0.92, 0.98], [0.7, 1], [0, 1]],
});

/** Declare a ground-standing steel bollard as a reusable part. */
export function declareBollardPart(params: AutoMovieArchetypeBollard.IPartParams = {}): IAutoMoviePartAssembly {
  const source = params.source ?? "published";
  const published: Readonly<Partial<Record<AutoMovieArchetypeBollard.Dimension, number>>> = source === "specimen"
    ? {}
    : BOLLARD_MODELS[params.model ?? "R-1007-06"].figures;
  const diameter: M = params.diameter ?? published.diameter ?? BOLLARD_MODELS["R-1007-06"].figures.diameter;
  const height: M = params.height ?? BOLLARD_BANDS.height!.value;
  const mass: M = params.mass ?? published.mass ?? BOLLARD_MODELS["R-1007-06"].figures.mass;
  const color = params.colors?.shaft ?? BOLLARD_COLORS.shaft;
  const radius: M = mul([0.5, diameter]);
  const postSite = AutoMovieArchetypeContact.grip({
    length: height,
    radius,
    frame: AutoMovieArchetypeLocalFrame.facing([0, mul([0.5, height]), 0], [0, 0, 1], [0, 1, 0]),
  });
  const topSite = AutoMovieArchetypeContact.round({
    radius,
    frame: AutoMovieArchetypeLocalFrame.facing([0, height, 0], [0, 1, 0], [1, 0, 0]),
  });
  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ diameter, height, mass })) {
    if (typeof v === "number") numeric[k] = v;
  }
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "bollard",
      units: BOLLARD_UNITS,
      bands: source === "specimen" ? {} : BOLLARD_BANDS,
      fixed: numeric,
      limits: {
        diameter: AutoMovieArchetypeDraw.limitPositive("m", "The bollard pipe has a diameter."),
        height: AutoMovieArchetypeDraw.limitPositive("m", "The bollard stands above the ground."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Weigh the bollard in kilograms."),
      },
    }),
    uses: {
      frame: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "both" },
            shaft: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "support" },
            post: { frame: postSite.frame, accepts: "support" },
            top: { frame: topSite.frame, accepts: "support" },
          },
          { post: postSite, top: topSite },
        ),
      ),
      shaft: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: {
            shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: height, outer: radius }] },
            material: "steel",
            color,
            weight: { type: "allocated", share: 1 },
          },
          ports: { origin: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "base" } },
          drawing: SHAFT_DRAWING,
        }),
      ),
    },
    joins: {
      shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shaft"), AutoMovieArchetypePart.ref("shaft", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      post: AutoMovieArchetypePart.ref("frame", "post"),
      top: AutoMovieArchetypePart.ref("frame", "top"),
    },
    sites: {
      post: AutoMovieArchetypePart.ref("frame", "post"),
      top: AutoMovieArchetypePart.ref("frame", "top"),
    },
    totalKg: mass,
  });
}
