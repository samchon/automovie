import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeRake } from "../../models/props/tool/AutoMovieArchetypeRake";
import { RAKE_UNITS } from "./RAKE_UNITS";

type Dimension = AutoMovieArchetypeRake.Dimension;

const HEAD: number = 0.03;
const TINES: number = 0.08;
const RADIUS: number = 0.014;

function limit(
  unit: "m" | "kg",
  minimum: number,
  source: string,
): IAutoMovieModelLimit<Dimension> {
  return {
    minimum,
    maximum: null,
    open: "minimum",
    required: true,
    unit,
    source,
  };
}

/**
 * A garden rake or a hoe: a crosswise head on a long handle, the tines or the
 * blade toward `+Z`. It stands on its tines; a hoe's blade reaches below the
 * head, which therefore stands higher.
 */
export function createRakeArchetype(
  params: AutoMovieArchetypeRake.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRake.Affordance, Dimension> {
  const kind: AutoMovieArchetypeRake.Kind = params.kind ?? "rake";
  const hoe: boolean = kind === "hoe";
  // A hoe's 10 cm blade tops out with the head.
  const blade: number = hoe ? 0.1 : 0.01;
  const width = { dimension: "width" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: hoe ? "a hoe" : "a garden rake",
    draw: {
      family: "rake",
      units: RAKE_UNITS,
      seed,
      fixed: params,
      limits: {
        length: limit(
          "m",
          hoe ? blade : HEAD,
          "Supply overall tool length above the head in metres.",
        ),
        width: limit("m", 0, "Supply head width in metres."),
        mass: limit("kg", 0, "Supply complete tool mass in kilograms."),
      },
      choices: {
        kind: { value: kind, options: { rake: {}, hoe: {} } },
      },
    },
    parts: [
      {
        id: "head",
        shape: { type: "box", width, height: HEAD, depth: HEAD },
        color: "#5c6066",
        share: 0.35,
      },
      {
        id: "tines",
        shape: { type: "box", width, height: blade, depth: TINES },
        color: "#5c6066",
        share: 0.15,
      },
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: RADIUS,
          from: { part: "head", align: { y: "max" } },
          to: { part: null, offset: { y: { dimension: "length" } } },
        },
        color: "#b98d5b",
        share: 0.5,
      },
    ],
    connections: [
      {
        // Raised until the blade under the head stands on the origin.
        parent: { part: null, stands: { part: "tines", align: { y: "min" } } },
        child: { part: "head", align: { y: "min" } },
      },
      {
        parent: {
          part: "head",
          align: { y: "min", z: "max" },
          offset: { y: hoe ? HEAD : blade },
        },
        child: { part: "tines", align: { y: "max", z: "min" } },
      },
    ],
    sites: [
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { y: 0.005, z: TINES + 0.5 * HEAD },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        width,
      },
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "handle",
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "two-hand",
        aperture: 2 * RADIUS,
        // The hands' bar is the handle above the head.
        length: {
          between: [
            { part: "handle", align: { y: "min" } },
            { part: "handle", align: { y: "max" } },
          ],
        },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}
