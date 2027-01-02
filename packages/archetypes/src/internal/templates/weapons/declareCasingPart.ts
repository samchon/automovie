import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

const CASING_REFERENCE = {
  shoulder: 0.0112,
  neckLength: 0.0095,
  shoulderLength: 0.0045,
  lip: 0.0012,
  groove: 0.0104,
  grooveLength: 0.0009,
  head: 0.005,
  wall: 0.0004,
  mass: 0.013,
  length: 0.0633,
  diameter: 0.01204,
} as const;

/** Declare a spent cartridge casing with shoulder transition, extractor groove, solid head, rim lip, grip and mouth places. */
export function declareCasingPart(input: {
  readonly length?: Measure;
  readonly diameter?: Measure;
  readonly base?: Measure;
  readonly shoulder?: Measure;
  readonly neck?: Measure;
  readonly neckLength?: Measure;
  readonly shoulderLength?: Measure;
  readonly lip?: Measure;
  readonly groove?: Measure;
  readonly grooveLength?: Measure;
  readonly head?: Measure;
  readonly wall?: Measure;
  readonly kg?: Measure;
  readonly colors?: Readonly<Partial<Record<"rim" | "body", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? CASING_REFERENCE.length;
  const diameter = input.diameter ?? CASING_REFERENCE.diameter;
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const wall = input.wall ?? CASING_REFERENCE.wall;
  const inner = AutoMovieArchetypeMeasure.difference(radius, wall);
  const bodyStart = input.base ?? CASING_REFERENCE.lip;
  const grooveRadius = AutoMovieArchetypeMeasure.product([0.5, input.groove ?? CASING_REFERENCE.groove]);
  const grooveLength = input.grooveLength ?? CASING_REFERENCE.grooveLength;
  const headHeight = input.head ?? CASING_REFERENCE.head;
  const grooveEnd = AutoMovieArchetypeMeasure.sum([bodyStart, grooveLength]);
  const neck = input.neck ?? CASING_REFERENCE.shoulder;
  const neckRadius = AutoMovieArchetypeMeasure.product([0.5, neck]);
  const shoulder = input.shoulder ?? diameter;
  const shoulderRadius = AutoMovieArchetypeMeasure.product([0.5, shoulder]);
  const lip = input.lip ?? 0;
  const rimOuter = AutoMovieArchetypeMeasure.sum([radius, lip]);
  const shoulderLength = input.shoulderLength ?? CASING_REFERENCE.shoulderLength;
  const neckLength = input.neckLength ?? CASING_REFERENCE.neckLength;
  const shoulderY = AutoMovieArchetypeMeasure.difference(length, AutoMovieArchetypeMeasure.sum([neckLength, shoulderLength]));
  const bodyColor = input.colors?.body ?? "#c9a24a";
  const rimColor = input.colors?.rim ?? "#b8913a";
  return buildAssembly({
    parts: {
      body: {
        shape: {
          type: "tube",
          stations: [
            { y: grooveEnd, outer: radius, inner },
            { y: shoulderY, outer: shoulderRadius, inner: AutoMovieArchetypeMeasure.difference(shoulderRadius, wall) },
            { y: AutoMovieArchetypeMeasure.sum([shoulderY, shoulderLength]), outer: neckRadius, inner: AutoMovieArchetypeMeasure.difference(neckRadius, wall) },
            { y: length, outer: neckRadius, inner: AutoMovieArchetypeMeasure.difference(neckRadius, wall) },
          ],
        },
        frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
        material: "brass", color: bodyColor, weight: { type: "allocated" },
      },
      extractorGroove: {
        shape: {
          type: "tube",
          stations: [
            { y: bodyStart, outer: grooveRadius },
            { y: grooveEnd, outer: grooveRadius },
          ],
        },
        material: "brass", color: rimColor, weight: { type: "drawing" },
      },
      head: {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: inner },
            { y: headHeight, outer: inner },
          ],
        },
        material: "brass", color: rimColor, weight: { type: "drawing" },
      },
      rim: {
        shape: {
          type: "tube",
          stations: [{ y: 0, outer: rimOuter, inner }, { y: bodyStart, outer: rimOuter, inner }],
        },
        material: "brass", color: rimColor, weight: { type: "allocated" },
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
    totalKg: input.kg ?? CASING_REFERENCE.mass,
  });
}
