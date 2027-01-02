import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a spoked carriage wheel about its axle along +Y with counted spokes and iron tire band. */
export function declareStageWheelPart(input: {
  readonly radius: Measure;
  readonly boreRadius: Measure;
  readonly width: Measure;
  readonly naveRadius?: Measure;
  readonly naveLength?: Measure;
  readonly spokeRadius?: Measure;
  readonly spokes?: number;
  readonly kg: Measure;
  readonly colors?: Readonly<Partial<Record<"tire" | "wood" | "iron", string>>>;
}): IAutoMoviePartAssembly {
  const radius = input.radius;
  const bore = input.boreRadius;
  const width = input.width;
  const naveRadius = input.naveRadius ?? AutoMovieArchetypeMeasure.product([3, bore]);
  const naveLength = input.naveLength ?? AutoMovieArchetypeMeasure.product([3, width]);
  const spokeRadius = input.spokeRadius ?? AutoMovieArchetypeMeasure.product([0.25, width]);
  const spokes = input.spokes ?? 14;
  const wood = input.colors?.wood ?? "#6b5a3e";
  const tire = input.colors?.tire ?? "#3f4246";
  const iron = input.colors?.iron ?? "#3f4246";
  const froe = AutoMovieArchetypeMeasure.product([0.86, radius]);
  const rimReach = AutoMovieArchetypeMeasure.product([0.93, radius]);
  const rimRadius = AutoMovieArchetypeMeasure.product([0.07, radius]);
  const spokeLength = AutoMovieArchetypeMeasure.difference(froe, naveRadius);
  const spokeMiddle = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([froe, naveRadius])]);
  const ironInner = AutoMovieArchetypeMeasure.product([0.96, radius]);
  const spokeLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: AutoMovieArchetypeMeasure.product([-0.5, spokeLength]), outer: spokeRadius },
          { y: AutoMovieArchetypeMeasure.product([0.5, spokeLength]), outer: spokeRadius },
        ],
      },
      material: "wood",
      color: wood,
      weight: { type: "allocated" },
    },
    ports: {
      base: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "both" },
    },
  });
  const spokeAngle = AutoMovieArchetypeMeasure.ratio(
    AutoMovieArchetypeMeasure.product([360, { dimension: "{spoke}" }]),
    spokes,
  );
  const groups: NonNullable<IAutoMoviePartAssembly["groups"]> = [
    {
      index: "spoke",
      count: {
        name: "spokes",
        value: spokes,
        least: 3,
        most: 1024,
        reason: "Three spokes hold a rim round its hub.",
      },
      each: {
        uses: {
          "spoke-{spoke.number}": AutoMovieArchetypePart.use(spokeLeaf),
        },
        joins: {
          "spoke-{spoke.number}": AutoMovieArchetypePart.fixed(
            AutoMovieArchetypePart.ref("frame", "spokeMount-{spoke.number}"),
            AutoMovieArchetypePart.ref("spoke-{spoke.number}", "base"),
          ),
        },
        childPorts: {
          frame: {
            "spokeMount-{spoke.number}": {
              frame: AutoMovieArchetypeLocalFrame.turns(
                [
                  AutoMovieArchetypeMeasure.product([spokeMiddle, AutoMovieArchetypeMeasure.sin(spokeAngle)]),
                  0,
                  AutoMovieArchetypeMeasure.product([spokeMiddle, AutoMovieArchetypeMeasure.cos(spokeAngle)]),
                ],
                [
                  { axis: "y", degrees: spokeAngle },
                  { axis: "x", degrees: 90 },
                ],
              ),
              accepts: "support",
            },
          },
        },
      },
    },
  ];
  return buildAssembly({
    parts: {
      felloe: {
        shape: {
          type: "tube",
          stations: [{ y: 0, outer: ironInner, inner: froe }, { y: width, outer: ironInner, inner: froe }],
        },
        frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-0.5, width]), 0], []),
        material: "wood", color: tire, weight: { type: "allocated" },
      },
      tire: {
        shape: {
          type: "tube",
          stations: [{ y: 0, outer: radius, inner: ironInner }, { y: width, outer: radius, inner: ironInner }],
        },
        frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-0.5, width]), 0], []),
        material: "iron", color: iron, weight: { type: "allocated" },
      },
      nave: {
        shape: { type: "tube", stations: [{ y: 0, outer: naveRadius, inner: bore }, { y: naveLength, outer: naveRadius, inner: bore }] },
        frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-0.5, naveLength]), 0], []),
        material: "wood", color: wood, weight: { type: "allocated" },
      },
    },
    groups,
    sites: {
      rim: AutoMovieArchetypeContact.grip({
        frame: AutoMovieArchetypeLocalFrame.facing([0, 0, rimReach], [0, 0, 1], [1, 0, 0]),
        length: width,
        radius: rimRadius,
        material: "wood",
      }),
    },
    ports: { base: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "both" } },
    totalKg: input.kg,
  });
}
