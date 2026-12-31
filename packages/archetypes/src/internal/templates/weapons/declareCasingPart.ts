import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a spent cartridge casing with shoulder transition, rim lip, grip and mouth places. */
export function declareCasingPart(input: {
  readonly length?: Measure;
  readonly diameter?: Measure;
  readonly base?: Measure;
  readonly shoulder?: Measure;
  readonly neck?: Measure;
  readonly neckLength?: Measure;
  readonly shoulderLength?: Measure;
  readonly lip?: Measure;
  readonly wall?: Measure;
  readonly kg?: Measure;
  readonly colors?: Readonly<Partial<Record<"rim" | "body", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 0.0633;
  const diameter = input.diameter ?? 0.01204;
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const wall = input.wall ?? 0.0004;
  const inner = AutoMovieArchetypeMeasure.difference(radius, wall);
  const bodyStart = input.base ?? 0.0012;
  const neck = input.neck ?? 0.0112;
  const neckRadius = AutoMovieArchetypeMeasure.product([0.5, neck]);
  const shoulder = input.shoulder ?? diameter;
  const shoulderRadius = AutoMovieArchetypeMeasure.product([0.5, shoulder]);
  const lip = input.lip ?? 0;
  const rimOuter = AutoMovieArchetypeMeasure.sum([radius, lip]);
  const shoulderLength = input.shoulderLength ?? 0.0045;
  const neckLength = input.neckLength ?? 0.0095;
  const shoulderY = AutoMovieArchetypeMeasure.difference(length, AutoMovieArchetypeMeasure.sum([neckLength, shoulderLength]));
  return buildAssembly({
    parts: {
      body: {
        shape: {
          type: "tube",
          stations: [
            { y: bodyStart, outer: radius, inner },
            { y: shoulderY, outer: shoulderRadius, inner: AutoMovieArchetypeMeasure.difference(shoulderRadius, wall) },
            { y: AutoMovieArchetypeMeasure.sum([shoulderY, shoulderLength]), outer: neckRadius, inner: AutoMovieArchetypeMeasure.difference(neckRadius, wall) },
            { y: length, outer: neckRadius, inner: AutoMovieArchetypeMeasure.difference(neckRadius, wall) },
          ],
        },
        frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
        material: "brass", color: input.colors?.body ?? "#c9a24a", weight: { type: "allocated" },
      },
      rim: {
        shape: {
          type: "tube",
          stations: [{ y: 0, outer: rimOuter, inner }, { y: bodyStart, outer: rimOuter, inner }],
        },
        material: "brass", color: input.colors?.rim ?? "#b8913a", weight: { type: "allocated" },
      },
    },
    sites: {
      grip: AutoMovieArchetypeContact.grip({
        frame: AutoMovieArchetypeLocalFrame.facing(
          [0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([bodyStart, shoulderY])]), 0],
          [0, 0, -1],
          [0, 1, 0],
        ),
        length: AutoMovieArchetypeMeasure.difference(shoulderY, bodyStart),
        radius,
      }),
      mouth: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.facing([0, length, 0], [0, 1, 0], [1, 0, 0]),
      }),
    },
    totalKg: input.kg ?? 0.013,
  });
}
