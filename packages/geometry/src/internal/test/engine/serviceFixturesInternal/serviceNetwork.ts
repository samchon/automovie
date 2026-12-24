import type { IAutoMovieServiceNetwork } from "@automovie/interface";

import { segment } from "./segment";
import { serviceMedia } from "./serviceMedia";
import { serviceNetworkNodes } from "./serviceNetworkNodes";
import { sleeve } from "./sleeve";
import { system } from "./system";
import { wetZone } from "./wetZone";

/**
 * Return the existing bathhouse graph: seven systems, fourteen fittings,
 * ten runs, thirteen sleeves and two zones in their original declaration order.
 * Orthogonal separated lanes and matching wall sleeves are authored numerical
 * inputs, not a simulated installation. Overrides replace final top-level
 * values without cloning them; all default records are fresh per call.
 */
export function serviceNetwork(
  overrides: Partial<IAutoMovieServiceNetwork> = {},
): IAutoMovieServiceNetwork {
  return {
    version: 1,
    id: "bathhouse-services",
    units: "meter",
    environment: "bathhouse",
    media: serviceMedia(),
    systems: [
      system({
        id: "cold",
        discipline: "plumbing",
        medium: "cold-water",
        unit: "cubic-meter-per-second",
        flow: "from-root",
        root: "cold-main",
        capacity: 0.01,
      }),
      system({
        id: "hot",
        discipline: "plumbing",
        medium: "hot-water",
        unit: "cubic-meter-per-second",
        flow: "from-root",
        root: "hot-main",
        capacity: 0.01,
      }),
      system({
        id: "waste",
        discipline: "drainage",
        medium: "waste-water",
        unit: "cubic-meter-per-second",
        flow: "to-root",
        root: "stack",
        capacity: 0.02,
      }),
      system({
        id: "vent",
        discipline: "drainage",
        medium: "vent-air",
        unit: "cubic-meter-per-second",
        flow: "to-root",
        root: "vent-head",
        capacity: 0.01,
      }),
      system({
        id: "lighting",
        discipline: "electrical",
        medium: "electric-power",
        unit: "watt",
        flow: "from-root",
        root: "panel",
        capacity: 2000,
      }),
      system({
        id: "air",
        discipline: "hvac",
        medium: "supply-air",
        unit: "cubic-meter-per-second",
        flow: "from-root",
        root: "ahu",
        capacity: 1,
      }),
      system({
        id: "fire",
        discipline: "fire",
        medium: "fire-water",
        unit: "cubic-meter-per-second",
        flow: "from-root",
        root: "fire-main",
        capacity: 0.05,
      }),
    ],
    nodes: serviceNetworkNodes(),
    segments: [
      segment({
        id: "cold-run",
        system: "cold",
        from: "cold-main-out",
        to: "bath-valve-in",
        route: [
          { x: 8, y: 2.5, z: 1 },
          { x: 3.5, y: 2.5, z: 1 },
        ],
        radius: 0.025,
        section: 0.002,
        penetrations: ["cold-plant-hall", "cold-bath-hall"],
      }),
      segment({
        id: "cold-branch",
        system: "cold",
        from: "bath-valve-out",
        to: "basin-cold",
        route: [
          { x: 3.5, y: 2.5, z: 1 },
          { x: 1, y: 2.5, z: 1 },
          { x: 1, y: 0.9, z: 1 },
        ],
        radius: 0.02,
        section: 0.002,
      }),
      segment({
        id: "hot-run",
        system: "hot",
        from: "hot-main-out",
        to: "basin-hot",
        route: [
          { x: 8, y: 2.5, z: 1.4 },
          { x: 1, y: 2.5, z: 1.4 },
          { x: 1, y: 0.9, z: 1.4 },
        ],
        radius: 0.02,
        section: 0.002,
        penetrations: ["hot-plant-hall", "hot-bath-hall"],
      }),
      segment({
        id: "waste-basin",
        system: "waste",
        from: "basin-waste",
        to: "tee-basin",
        route: [
          { x: 1, y: 0.6, z: 1 },
          { x: 1, y: 0.1, z: 1 },
          { x: 2, y: 0.1, z: 1 },
        ],
        radius: 0.05,
        section: 0.004,
      }),
      segment({
        id: "waste-gully",
        system: "waste",
        from: "gully-waste",
        to: "tee-gully",
        route: [
          { x: 2.5, y: 0.1, z: 3 },
          { x: 2, y: 0.1, z: 3 },
          { x: 2, y: 0.1, z: 1 },
        ],
        radius: 0.05,
        section: 0.004,
      }),
      segment({
        id: "waste-main",
        system: "waste",
        from: "tee-out",
        to: "stack-in",
        route: [
          { x: 2, y: 0.1, z: 1 },
          { x: 9, y: 0.1, z: 1 },
        ],
        radius: 0.05,
        section: 0.004,
        penetrations: ["waste-bath-hall", "waste-hall-plant"],
      }),
      segment({
        id: "vent-run",
        system: "vent",
        from: "basin-vent",
        to: "vent-head-in",
        route: [
          { x: 1, y: 1.2, z: 0.8 },
          { x: 1, y: 2.8, z: 0.8 },
          { x: 1, y: 2.8, z: 2 },
          { x: 9, y: 2.8, z: 2 },
        ],
        radius: 0.03,
        section: 0.001,
        penetrations: ["vent-bath-hall", "vent-plant-hall"],
      }),
      segment({
        id: "sprinkler-run",
        system: "fire",
        from: "fire-main-out",
        to: "sprinkler-in",
        route: [
          { x: 9.5, y: 2.6, z: 2 },
          { x: 2, y: 2.6, z: 2 },
        ],
        radius: 0.025,
        section: 0.003,
        penetrations: ["fire-plant-hall", "fire-bath-hall"],
      }),
      segment({
        id: "lighting-run",
        system: "lighting",
        from: "panel-out",
        to: "bath-light-in",
        route: [
          { x: 8.5, y: 2.95, z: 3 },
          { x: 2, y: 2.95, z: 3 },
        ],
        radius: 0.015,
        section: 0.0005,
        penetrations: ["power-plant-hall", "power-bath-hall"],
      }),
      segment({
        id: "air-run",
        system: "air",
        from: "ahu-out",
        to: "hall-diffuser-in",
        route: [
          { x: 8, y: 2.7, z: 4.5 },
          { x: 5.5, y: 2.7, z: 4.5 },
        ],
        radius: 0.15,
        section: 0.05,
        penetrations: ["air-hall-plant"],
      }),
    ],
    penetrations: [
      sleeve({
        id: "cold-plant-hall",
        boundary: "hall-plant",
        position: { x: 7, y: 2.5, z: 1 },
        radius: 0.05,
      }),
      sleeve({
        id: "cold-bath-hall",
        boundary: "bath-hall",
        position: { x: 4, y: 2.5, z: 1 },
        radius: 0.05,
      }),
      sleeve({
        id: "hot-plant-hall",
        boundary: "hall-plant",
        position: { x: 7, y: 2.5, z: 1.4 },
        radius: 0.05,
      }),
      sleeve({
        id: "hot-bath-hall",
        boundary: "bath-hall",
        position: { x: 4, y: 2.5, z: 1.4 },
        radius: 0.05,
      }),
      sleeve({
        id: "waste-hall-plant",
        boundary: "hall-plant",
        position: { x: 7, y: 0.1, z: 1 },
        radius: 0.08,
      }),
      sleeve({
        id: "waste-bath-hall",
        boundary: "bath-hall",
        opening: "service-chase",
        position: { x: 4, y: 0.1, z: 1 },
        radius: 0.08,
      }),
      sleeve({
        id: "vent-plant-hall",
        boundary: "hall-plant",
        position: { x: 7, y: 2.8, z: 2 },
        radius: 0.06,
      }),
      sleeve({
        id: "vent-bath-hall",
        boundary: "bath-hall",
        position: { x: 4, y: 2.8, z: 2 },
        radius: 0.06,
      }),
      sleeve({
        id: "fire-plant-hall",
        boundary: "hall-plant",
        position: { x: 7, y: 2.6, z: 2 },
        radius: 0.05,
      }),
      sleeve({
        id: "fire-bath-hall",
        boundary: "bath-hall",
        position: { x: 4, y: 2.6, z: 2 },
        radius: 0.05,
      }),
      sleeve({
        id: "power-plant-hall",
        boundary: "hall-plant",
        position: { x: 7, y: 2.95, z: 3 },
        radius: 0.04,
      }),
      sleeve({
        id: "power-bath-hall",
        boundary: "bath-hall",
        position: { x: 4, y: 2.95, z: 3 },
        radius: 0.04,
      }),
      sleeve({
        id: "air-hall-plant",
        boundary: "hall-plant",
        position: { x: 7, y: 2.7, z: 4.5 },
        radius: 0.2,
        sealed: false,
      }),
    ],
    zones: [
      wetZone({
        id: "bath-zone",
        space: "bath",
        water: 50,
        tanked: true,
        membrane: ["bath-hall", "bath-shell"],
        upturn: 1.8,
        slope: 0.02,
        drains: ["floor-gully"],
        thresholds: ["bath-hall"],
      }),
      wetZone({
        id: "plant-zone",
        space: "plant",
        water: 1,
        tanked: false,
        membrane: ["plant-shell"],
        upturn: 0.1,
        slope: 0.01,
        thresholds: ["hall-plant"],
      }),
    ],
    ...overrides,
  };
}
