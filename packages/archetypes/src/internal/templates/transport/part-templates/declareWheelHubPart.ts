import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeWheelModule } from "../../../../templates/vehicles/AutoMovieArchetypeWheelModule";
import { AutoMovieArchetypeRotor } from "../../../../templates/mechanisms/AutoMovieArchetypeRotor";
import { scaled } from "../authored-measures/scaled";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { WHEEL_DRESS } from "../vehicle-detail/WHEEL_DRESS";
import { PART_FRAMES } from "./PART_FRAMES";
import { EASED_ROD } from "./mechanism/EASED_ROD";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

/**
 * Declare a rotating wheel hub assembly with carrier base, rotating flange and centering pilot.
 */
export function declareWheelHubPart(
  params: AutoMovieArchetypeWheelModule.IHubParams = {},
): IAutoMoviePartAssembly {
  const carrierWidth = params.carrierWidth ?? 0.4;
  const carrierHeight = params.carrierHeight ?? 0.02;
  const carrierDepth = params.carrierDepth ?? 0.4;
  const flangeRadius = params.flangeRadius ?? 0.08;
  const flangeThickness = params.flangeThickness ?? 0.02;
  const pilotRadius = params.pilotRadius ?? 0.02;
  const pilotLength = params.pilotLength ?? 0.02;
  const material: string = params.material ?? "steel";
  const kgPerM3 = params.densityKgPerM3 ?? 7850;
  const halfCarrierHeight = scaled(0.5, carrierHeight);
  const negHalfCarrierHeight = scaled(-0.5, carrierHeight);

  const mountFit: IAutoMoviePartPort["fit"] =
    params.fit !== undefined
      ? {
          spec: params.fit.spec,
          radius: pilotRadius,
          clearance: params.fit.clearance,
        }
      : undefined;

  const carrier: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "box",
        width: carrierWidth,
        height: carrierHeight,
        depth: carrierDepth,
      },
      material,
      weight: { type: "density", kgPerM3 },
    },
    ports: {
      foot: partPort([0, negHalfCarrierHeight, 0], "base"),
      bearing: partPort([0, halfCarrierHeight, 0], "support"),
    },
    sites: {
      liftMount: {
        frame: partFrame([0, negHalfCarrierHeight, 0], PART_FRAMES.Y_TO_NEG_Y),
        surface: {
          type: "rectangle",
          width: carrierWidth,
          depth: carrierDepth,
        },
        material,
      },
    },
    drawing: JOINERY_DRESSES.board,
  });

  const flange: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: flangeRadius, inner: 0 },
          { y: flangeThickness, outer: flangeRadius, inner: 0 },
        ],
      },
      material,
      weight: { type: "density", kgPerM3 },
    },
    ports: {
      pivot: partPort([0, 0, 0], "base"),
      pilotSeat: partPort([0, flangeThickness, 0], "support"),
      face: partPort(
        [0, flangeThickness, 0],
        "support",
        PART_FRAMES.IDENTITY,
        mountFit,
      ),
    },
    drawing: params.flangeDrawing ?? WHEEL_DRESS.hub,
  });

  const pilot: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: pilotRadius, inner: 0 },
          { y: pilotLength, outer: pilotRadius, inner: 0 },
        ],
      },
      material,
      weight: { type: "density", kgPerM3 },
    },
    ports: {
      root: partPort([0, 0, 0], "base"),
      tip: partPort([0, pilotLength, 0], "support"),
    },
    drawing: EASED_ROD,
  });

  return AutoMovieArchetypeRotor.part({
    hubName: "flange",
    base: "carrier",
    body: carrier,
    hub: {
      part: flange, at: AutoMovieArchetypePart.ref("carrier", "bearing"),
      demand: { mount: "pivot" }, joinName: "spin",
    },
    members: {
      pilot: {
        part: pilot, socket: "pilotSeat",
        demand: { mount: "root" }, joinName: "pilotJoin",
      },
    },
    publish: {
      ports: {
        base: AutoMovieArchetypePart.ref("carrier", "foot"),
        mount: AutoMovieArchetypePart.ref("flange", "face"),
        fastenerMount: AutoMovieArchetypePart.ref("pilot", "tip"),
      },
      sites: { liftMount: AutoMovieArchetypePart.ref("carrier", "liftMount") },
    },
  });
}
