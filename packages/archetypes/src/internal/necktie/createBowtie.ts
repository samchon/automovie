import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeNecktie } from "../../models/props/equipment/AutoMovieArchetypeNecktie";
import type { WornAmount } from "../worn-shared/WornAmount";
import { wornScale } from "../worn-shared/wornScale";
import { wornSection } from "../worn-shared/wornSection";
import { wornSize } from "../worn-shared/wornSize";
import { NECKTIE_LIMITS } from "./NECKTIE_LIMITS";
import { NECKTIE_UNITS } from "./NECKTIE_UNITS";

type Dimension = AutoMovieArchetypeNecktie.Dimension;

/** Two wings about a centre knot with the band behind, front toward `+Z`. */
export function createBowtie(
  params: AutoMovieArchetypeNecktie.IBowtieParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeNecktie.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, ...fixed } = params;
  const wingSpan = wornSize("wingSpan");
  const wingHeight = wornSize("wingHeight");
  const knotSize = wornSize("knotSize");
  const collarRadius = wornSize("collarRadius");
  const thickness = wornSize("thickness");
  const halfSpan = wornScale(0.5, wingSpan);
  const halfHeight = wornScale(0.5, wingHeight);
  const knot = wornScale(0.5, knotSize);
  const wing = (side: "left" | "right", sign: 1 | -1) => {
    const inner: WornAmount<Dimension> = wornScale(0.5 * sign, knotSize);
    const outer: WornAmount<Dimension> = wornScale(sign, halfSpan);
    return {
      id: `${side}Wing`,
      shape: {
        type: "extrusion",
        outer: [
          { x: inner, y: wornScale(0.375, wingHeight) },
          { x: outer, y: 0 },
          { x: outer, y: wingHeight },
          { x: inner, y: wornScale(0.625, wingHeight) },
        ],
        depth: thickness,
      },
      color: "#16161a",
      surface: "fabric",
    } as const;
  };
  const wingGrip = (id: "wingLeft" | "wingRight", sign: 1 | -1) =>
    ({
      id,
      kind: "handle",
      symmetry: "half",
      at: {
        part: null,
        offset: { x: wornScale(sign, halfSpan), y: halfHeight },
        facing: { out: { x: sign, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      grip: "precision",
      aperture: thickness,
      length: halfHeight,
    }) as const;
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
      choices: { kind: { value: "bowtie", options: NECKTIE_LIMITS } },
      constraints: [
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
            wornSection(wornScale(0.25, wingHeight), knot, thickness, wornScale(0.5, thickness)),
            wornSection(wornScale(0.75, wingHeight), knot, thickness, wornScale(0.5, thickness)),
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
          tube: wornScale(0.5, thickness),
        },
        color: "#16161a",
        surface: "fabric",
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: halfHeight, z: wornScale(-1, collarRadius) },
        },
        child: { part: "band" },
      },
    ],
    stands: true,
    sites: [
      {
        id: "wear",
        kind: "socket",
        at: {
          part: null,
          offset: { y: halfHeight, z: wornScale(-1, collarRadius) },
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
        aperture: knotSize,
      },
      wingGrip("wingLeft", 1),
      wingGrip("wingRight", -1),
    ],
    physics: { mass: wornSize("mass"), material: "fabric", acoustic: "soft" },
  };
}
