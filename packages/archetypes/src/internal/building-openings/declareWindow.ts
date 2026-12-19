import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import type { IWindowChoices } from "./IWindowChoices";
import { WINDOW_SASH } from "./WINDOW_SASH";

/**
 * A piece of wall up to the sill, two jambs and a head round the opening, and a
 * sash of four rails round one pane.
 *
 * The handle stands on a hung sash's bottom rail, or at its own height on the
 * stile that leaves the frame: a casement's `-X` and a sliding sash's `+X`. Its
 * insets from the sash's edges are picture only. The pane breaks out alone.
 */
export function declareWindow(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeWindow.Dimension,
    IWindowChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindow.Affordance,
  AutoMovieArchetypeWindow.Dimension
> {
  const { kind } = dimensions.choices;
  // Absent when the author leaves the pane uncalibrated.
  const fractureEnergy: number | undefined =
    dimensions.values.fractureEnergy;
  const { width, height, sillHeight, handleHeight, swing, travel, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeWindow.Dimension, number>
    >;
  const { rail, depth, pane } = WINDOW_SASH;
  const wall: number = 0.12;
  const box = (
    name: string,
    x: number,
    y: number,
    z: number,
    color: string = "#d8d2c4",
  ): IAutoMovieModelElement => ({
    id: name,
    color,
    shape: { type: "box", width: x, height: y, depth: z },
  });
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive({ terms }, { width, height });
  // A size `added` to the opening's width or height.
  const grown = (of: "width" | "height", added: number): number =>
    law([{ factor: 1, powers: { [of]: 1 } }, { factor: added }]);
  const between: number = grown("width", -2 * rail);
  const right: number = law([{ factor: 0.5, powers: { width: 1 } }]);
  const left: number = law([{ factor: -0.5, powers: { width: 1 } }]);
  // The handle's ends on the stile that leaves the frame, `x` off its middle.
  const stile = (x: number): number => {
    const sign: 1 | -1 = kind === "casement" ? -1 : 1;
    return law([
      { factor: sign * 0.5, powers: { width: 1 } },
      { factor: x - sign * 0.07 },
    ]);
  };
  const grasp = (x: number): IAutoMovieModelAnchor =>
    kind === "hung"
      ? {
          part: "wall",
          align: { y: "max" },
          offset: { x, y: 0.04, z: 0.035 },
        }
      : {
          part: "wall",
          align: { y: "min" },
          offset: {
            x: stile(x),
            y: handleHeight,
            z: 0.035,
          },
        };
  return {
    id,
    name: `${kind} window`,
    dimensions,
    parts: [
      box("wall", grown("width", 0.2), sillHeight, wall),
      box("jamb-left", 0.1, grown("height", 0.1), wall),
      box("jamb-right", 0.1, grown("height", 0.1), wall),
      box("head", width, 0.1, wall),
      box("sash-left", rail, height, depth),
      box("sash-bottom", between, rail, depth),
      box("sash-right", rail, height, depth),
      box("sash-top", between, rail, depth),
      box("pane", between, grown("height", -2 * rail), pane, "#a9c8d8"),
      {
        id: "handle",
        color: "#55595f",
        shape: {
          type: "strut",
          radius: 0.008,
          from: grasp(-0.05),
          to: grasp(0.05),
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "wall", align: { y: "min" } } },
      {
        parent: { part: "wall", align: { y: "max" }, offset: { x: right } },
        child: { part: "jamb-left", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "wall", align: { y: "max" }, offset: { x: left } },
        child: { part: "jamb-right", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: "wall", align: { y: "max" }, offset: { y: height } },
        child: { part: "head", align: { y: "min" } },
      },
      {
        parent: { part: "jamb-right", align: { x: "max", y: "min" } },
        child: { part: "sash-left", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: "jamb-left", align: { x: "min", y: "min" } },
        child: { part: "sash-right", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: "wall", align: { y: "max" } },
        child: { part: "sash-bottom", align: { y: "min" } },
      },
      {
        parent: { part: "head", align: { y: "min" } },
        child: { part: "sash-top", align: { y: "max" } },
      },
      {
        parent: { part: "sash-bottom", align: { y: "max" } },
        child: { part: "pane", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "sash",
        rides: null,
        carries: [
          "sash-left",
          "sash-right",
          "sash-bottom",
          "sash-top",
          "pane",
          "handle",
        ],
        ...(kind === "casement"
          ? {
              kind: "hinge",
              at: {
                part: "sash-right",
                align: { x: "max" },
                facing: {
                  out: { x: 0, y: -1, z: 0 },
                  along: { x: -1, y: 0, z: 0 },
                },
              },
              travel: swing,
            }
          : {
              kind: "slider",
              at: {
                part: "handle",
                axes: "model",
                facing: {
                  out: { x: 0, y: 0, z: 1 },
                  along:
                    kind === "hung"
                      ? { x: 0, y: 1, z: 0 }
                      : { x: -1, y: 0, z: 0 },
                },
              },
              travel,
            }),
      },
    ],
    sites: [
      {
        id: "handle",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: 0.016,
        length: 0.1,
      },
      {
        id: "sill",
        kind: "ledge",
        at: { part: "wall", align: { y: "max", z: "max" } },
        length: width,
      },
      {
        id: "aperture",
        kind: "aperture",
        at: {
          part: "wall",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        width,
        height,
      },
    ],
    fragments: [{ id: "shards", parts: ["pane"] }],
    physics: {
      mass,
      material: "composite",
      acoustic: "glass",
      ...(fractureEnergy === undefined
        ? {}
        : { outcome: { fracture: fractureEnergy } }),
    },
  };
}
