import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeNecktie } from "../../models/props/equipment/AutoMovieArchetypeNecktie";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { NECKTIE_LIMITS } from "./NECKTIE_LIMITS";
import { NECKTIE_UNITS } from "./NECKTIE_UNITS";

/**
 * Two wings about a centre knot with the band behind, front toward `+Z`.
 *
 * @todo Waits for a cloth of the engine that runs in a closed loop and opens.
 *   Then `band` parts at its hook and closes round a neck.
 */
export function createBowtie(
  params: AutoMovieArchetypeNecktie.IBowtieParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeNecktie.Affordance,
  AutoMovieArchetypeNecktie.Dimension
> {
  const { kind: _kind, location, id, sheet, ...fixed } = params;
  const limp = sheetOf(sheet, "x", ["knot"]);
  const wingSpan = quantity("wingSpan");
  const wingHeight = quantity("wingHeight");
  const knotSize = quantity("knotSize");
  const collarRadius = quantity("collarRadius");
  const thickness = quantity("thickness");
  const halfSpan = scaled(0.5, wingSpan);
  const halfHeight = scaled(0.5, wingHeight);
  const knot = scaled(0.5, knotSize);
  const knotHeight = quantity("knotHeight");
  const knotReach = scaled(0.5, knotHeight);
  const neckReach = scaled(0.5, quantity("wingNeck"));
  // The band passes through the back of the knot, behind the wings.
  const collar = {
    y: halfHeight,
    z: scaled(-1, sum(collarRadius, thickness)),
  };
  const wing = (side: "left" | "right", sign: 1 | -1) => {
    const inner = scaled(0.5 * sign, knotSize);
    const outer = scaled(sign, halfSpan);
    return {
      id: `${side}Wing`,
      shape: {
        type: "extrusion",
        outer: [
          { x: inner, y: difference(halfHeight, neckReach) },
          { x: outer, y: 0 },
          { x: outer, y: wingHeight },
          { x: inner, y: sum(halfHeight, neckReach) },
        ],
        depth: thickness,
      },
      color: "#16161a",
      surface: "fabric",
      ...limp,
    } as const;
  };
  const wingGrip = (id: "wingLeft" | "wingRight", sign: 1 | -1) =>
    ({
      id,
      kind: "handle",
      symmetry: "half",
      at: {
        part: null,
        offset: { x: scaled(sign, halfSpan), y: halfHeight },
        facing: { out: { x: sign, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      grip: "precision",
      aperture: thickness,
      length: halfHeight,
    }) as const;
  const section = (
    height: IAutoMovieModelDeclaration.IArithmetic<AutoMovieArchetypeNecktie.Dimension>,
  ) =>
    chamferedSection(
      "xz",
      height,
      knot,
      thickness,
      scaled(0.5, thickness),
    );
  return {
    type: "model",
    location,
    id: id ?? "bowtie",
    name: "bow tie",
    draw: {
      family: "necktie",
      units: NECKTIE_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "bowtie",
          options: {
            ...NECKTIE_LIMITS,
            bowtie: {
              limits: {
                ...NECKTIE_LIMITS.bowtie.limits,
                ...statedLimits<AutoMovieArchetypeNecktie.Dimension>(
                  fixed,
                  NECKTIE_UNITS,
                  {
                    knotHeight: "The knot has a height.",
                    wingNeck: "The wings leave the knot with a height.",
                  },
                ),
              },
              laws: openLaws<AutoMovieArchetypeNecktie.Dimension>(fixed, {
                knotHeight: scaled(0.5, wingHeight),
                wingNeck: scaled(0.25, wingHeight),
              }),
            },
          },
        },
      },
      // Every row orders the lengths and heights of the one bow.
      constraints: [
        {
          terms: { knotHeight: 1, wingNeck: -1 },
          minimum: 0,
          reason: "The knot gathers the wings.",
        },
        {
          terms: { wingHeight: 1, knotHeight: -1 },
          minimum: 0,
          reason: "The bow lies on its wings and not on its knot.",
        },
        {
          terms: { wingSpan: 1, knotSize: -2 },
          minimum: 0,
          reason: "The wings reach past the knot.",
        },
      ],
    },
    parts: [
      wing("left", 1),
      wing("right", -1),
      {
        id: "knot",
        shape: {
          type: "loft",
          outer: [
            section(difference(halfHeight, knotReach)),
            section(sum(halfHeight, knotReach)),
          ],
        },
        color: "#101014",
        surface: "fabric",
      },
      {
        id: "band",
        shape: {
          type: "torus",
          radius: collarRadius,
          tube: scaled(0.5, thickness),
        },
        color: "#16161a",
        surface: "fabric",
      },
    ],
    connections: [
      { parent: { part: null, offset: collar }, child: { part: "band" } },
    ],
    stands: true,
    sites: touching([
      {
        id: "wear",
        kind: "socket",
        at: {
          part: null,
          offset: collar,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "knot",
        kind: "handle",
        symmetry: "half",
        at: {
          part: null,
          offset: { y: halfHeight, z: thickness },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: knotHeight,
        length: knotSize,
      },
      wingGrip("wingLeft", 1),
      wingGrip("wingRight", -1),
    ]),
    physics: { mass: quantity("mass"), material: "fabric", acoustic: "soft" },
  };
}
