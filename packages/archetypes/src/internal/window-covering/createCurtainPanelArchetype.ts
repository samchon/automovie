import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { sheetOf } from "../yielding-parts/sheetOf";
import { CURTAIN_BUILD } from "./CURTAIN_BUILD";
import { WINDOW_COVERING_COLORS } from "./WINDOW_COVERING_COLORS";
import { drawWindowCovering } from "./drawWindowCovering";

/**
 * The cloth of one side of a curtain, hanging flat from its heading.
 *
 * The part is called `panel` and turned so that its own `-Z` edge is the
 * heading, with the warp along `Z`. Its eyelets hold it, as many as the rod has
 * rings on a side.
 */
export function createCurtainPanelArchetype(
  params: AutoMovieArchetypeWindowCovering.ICurtainPanelParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...WINDOW_COVERING_COLORS.curtainPanel, ...params.colors };
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const spacings = params.spacings ?? CURTAIN_BUILD.spacings;
  const corners = (["left", "right"] as const).map(
    (side) =>
      ({
        id: `${side}Corner` as const,
        at: {
          part: "panel",
          align: { x: side === "left" ? "max" : "min", z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      }) as const,
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "windowCovering",
    name: "curtain panel",
    draw: drawWindowCovering(params, seed),
    parts: [
      {
        id: "panel",
        shape: {
          type: "box",
          width,
          height: thickness,
          depth: { dimension: "length" },
        },
        surface: "fabric",
        color: colors.cloth,
        ...sheetOf(params.cloth, "z", []),
      },
    ],
    connections: [placeAt("panel", {}, { z: "min" }, { x: 90 })],
    sites: touching([
      {
        id: "heading",
        symmetry: "none",
        at: {
          part: "panel",
          align: { z: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: thickness,
        length: width,
      },
      {
        id: "lowerHem",
        symmetry: "none",
        at: {
          part: "panel",
          align: { z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: thickness,
        length: width,
      },
      ...corners,
    ]),
    groups: [{
      count: { name: "spacings", value: spacings, least: 1, most: MOST_COPIES - 1,
        reason: "Every side needs two end eyelets." },
      index: "eye", extra: 1,
      each: {
        sites: touching([{
          id: "eyelet{eye}",
          at: {
            part: "panel", align: { z: "min" }, axes: "model",
            offset: {
              x: scaled<Dimension | "{eye}">(difference<Dimension | "{eye}">(0.5, {
                operator: "/", left: { dimension: "{eye}" }, right: { dimension: "spacings" },
              }), width),
            },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
          },
        }]),
        ...(params.cloth && { held: { panel: ["eyelet{eye}"] } }),
      },
    }],
    physics: {
      massPer: {
        squareMetre: { dimension: "arealMass" },
        part: "panel",
        across: "y",
      },
      material: "fabric",
      acoustic: "soft",
    },
  };
}
type Affordance = AutoMovieArchetypeWindowCovering.Affordance;

type Dimension = AutoMovieArchetypeWindowCovering.Dimension;
