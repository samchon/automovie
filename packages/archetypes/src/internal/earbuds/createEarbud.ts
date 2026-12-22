import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeEarbuds } from "../../models/props/instrument/AutoMovieArchetypeEarbuds";
import { wornAdd } from "../worn-shared/wornAdd";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { EARBUDS_LIMITS } from "./EARBUDS_LIMITS";
import { EARBUDS_UNITS } from "./EARBUDS_UNITS";

/** One stemmed bud standing on its stem, its ear tip toward the wearer's ear. */
export function createEarbud(
  params: AutoMovieArchetypeEarbuds.IEarbudParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeEarbuds.Affordance,
  AutoMovieArchetypeEarbuds.Dimension
> {
  const { kind: _kind, location, id, side, ...fixed } = params;
  const headDiameter = wornSize("headDiameter");
  const tipDiameter = wornSize("tipDiameter");
  const stemDiameter = wornSize("stemDiameter");
  const stemLength = wornSize("stemLength");
  const head = wornScale(0.5, headDiameter);
  const tip = wornScale(0.5, tipDiameter);
  const center = wornAdd(stemLength, head);
  // The left bud's tip points toward the middle of the head, `-X`.
  const medial: 1 | -1 = side === "left" ? -1 : 1;
  const tipX = wornScale(medial, wornAdd(head, wornScale(0.5, tip)));
  return {
    type: "model",
    location,
    id: id ?? "earbud",
    name: "earbud",
    draw: {
      family: "earbuds",
      units: EARBUDS_UNITS,
      seed,
      fixed,
      choices: { kind: { value: "earbud", options: EARBUDS_LIMITS } },
    },
    parts: [
      {
        id: "stem",
        shape: {
          type: "strut",
          radius: wornScale(0.5, stemDiameter),
          from: { part: null },
          to: { part: null, offset: { y: stemLength } },
        },
        color: "#f2f2f0",
        surface: "plastic",
      },
      {
        id: "head",
        shape: {
          type: "ellipsoid",
          radii: { x: head, y: head, z: head },
          latitudes: 8,
          longitudes: 16,
        },
        color: "#f2f2f0",
        surface: "plastic",
      },
      {
        id: "tip",
        shape: {
          type: "ellipsoid",
          radii: { x: wornScale(0.5, tip), y: tip, z: tip },
          latitudes: 6,
          longitudes: 16,
        },
        color: "#c9cbce",
        surface: "rubber",
        density: 0.5,
      },
    ],
    connections: [
      { parent: { part: null, offset: { y: center } }, child: { part: "head" } },
      {
        parent: { part: null, offset: { x: tipX, y: center } },
        child: { part: "tip" },
      },
    ],
    stands: true,
    sites: [
      {
        id: "stemGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "stem",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: stemDiameter,
        length: stemLength,
      },
      {
        id: "earWear",
        kind: "socket",
        at: {
          part: null,
          offset: {
            x: wornScale(medial, wornAdd(head, tip)),
            y: center,
          },
          facing: { out: { x: medial, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "touchTap",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { x: wornScale(-medial, head), y: center },
          facing: { out: { x: -medial, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: headDiameter,
        depth: headDiameter,
      },
    ],
    physics: { mass: wornSize("mass"), material: "composite", acoustic: "plastic" },
  };
}
