import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelEllipticArc,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import type { AutoMovieArchetypeRange } from "../../models/architecture/interior/AutoMovieArchetypeRange";
import { APPLIANCE_LOOK } from "./APPLIANCE_LOOK";
import { drawAppliance } from "./drawAppliance";

/** The drawn plinth and control fascia, estimates, metres. */
const PLINTH: number = 0.1;
const FASCIA: number = 0.1;

/**
 * The hob's four zones, front left, front right, back left and back right, and
 * the knob under each along the fascia as a share of its width. The zones lie
 * under the flat ceramic top, so they are pan sites at the hob's height, each
 * marked by a printed ring lying flush on the top. Diameters in metres, as the
 * Bosch PKF675FP2E hob gives them
 * (https://bosch-home.com/za/en/mkt-product/PKF675FP2E). That page gives no
 * ring width, so `RING` is not read, and it does not say which zone is the
 * two-ring one, so every mark is a single ring.
 */
const ZONES = [
  { k: 1, diameter: 0.145, x: -1 / 4, z: 1 / 4, knob: -0.3 },
  { k: 2, diameter: 0.145, x: 1 / 4, z: 1 / 4, knob: -0.1 },
  { k: 3, diameter: 0.18, x: -1 / 4, z: -1 / 4, knob: 0.1 },
  { k: 4, diameter: 0.21, x: 1 / 4, z: -1 / 4, knob: 0.3 },
] as const;

/** Width of a zone's printed ring, metres. Not read from any source. */
const RING: number = 0.003;

/** A freestanding range with a cooktop and four pan landing surfaces. */
export function createRangeArchetype(
  params: AutoMovieArchetypeRange.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRange.Affordance,
  AutoMovieArchetypeAppliance.Dimension
> {
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const { white, dark, metal, door } = APPLIANCE_LOOK;
  const body = { operator: "-", left: depth, right: door } as const;
  const oven = { operator: "-", left: height, right: FASCIA + PLINTH } as const;
  const across = (share: number) => ({ operator: "*", left: share, right: width } as const);
  const along = (share: number) => ({ operator: "*", left: share, right: body } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "appliance",
    name: "cooker",
    draw: drawAppliance("cooker", params, seed),
    parts: [
      {
        id: "body",
        shape: { type: "box", width, height, depth: body },
        color: white,
      },
      {
        id: "fascia",
        shape: { type: "box", width, height: FASCIA, depth: door },
        color: white,
      },
      {
        id: "plinth",
        shape: { type: "box", width, height: PLINTH, depth: door },
        color: dark,
      },
      {
        id: "oven-door",
        shape: {
          type: "box",
          width,
          height: oven,
          depth: door,
        },
        color: dark,
      },
      {
        id: "oven-handle",
        shape: {
          type: "strut",
          radius: 0.01,
          from: {
            part: "oven-door",
            align: { y: "max", z: "max" },
            offset: { x: -0.22, y: -0.05, z: 0.03 },
          },
          to: {
            part: "oven-door",
            align: { y: "max", z: "max" },
            offset: { x: 0.22, y: -0.05, z: 0.03 },
          },
        },
        color: metal,
      },
      ...ZONES.map(
        ({ k, knob }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeAppliance.Dimension> => ({
          id: `knob-${k}`,
          shape: {
            type: "strut",
            radius: 0.018,
            from: {
              part: "fascia",
              align: { z: "max" },
              offset: { x: across(knob) },
            },
            to: {
              part: "fascia",
              align: { z: "max" },
              offset: { x: across(knob), z: 0.025 },
            },
          },
          color: "#55595f",
        }),
      ),
      ...ZONES.map(
        ({ k, diameter }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeAppliance.Dimension> => ({
          id: `zone-mark-${k}`,
          color: dark,
          shape: {
            type: "sheet",
            outline: [ring(diameter / 2)], holes: [[ring(diameter / 2 - RING)]],
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "body", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "body", align: { y: "max", z: "max" } },
        child: { part: "fascia", align: { y: "max", z: "min" } },
      },
      {
        parent: { part: "body", align: { y: "min", z: "max" } },
        child: { part: "plinth", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "plinth", align: { y: "max" } },
        child: { part: "oven-door", align: { y: "min" } },
      },
      // A mark lies flush on the top, facing up, at its zone's centre.
      ...ZONES.map(
        ({ k, x, z }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeAppliance.Dimension> => ({
          parent: {
            part: "body",
            align: { y: "max" },
            offset: { x: across(x), z: along(z) },
            turn: { x: -90 },
          },
          child: { part: `zone-mark-${k}` },
        }),
      ),
    ],
    sites: [
      {
        id: "top",
        kind: "stack-top",
        at: { part: "body", align: { y: "max" } },
      },
      ...ZONES.map(
        ({
          k,
          x,
          z,
          diameter,
        }): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeRange.Affordance>, AutoMovieArchetypeAppliance.Dimension> => ({
          id: `zone${k}`,
          kind: "stack-top",
          at: {
            part: "body",
            align: { y: "max" },
            offset: { x: across(x), z: along(z) },
          },
          extent: (
            [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ] as const
          ).map(([sx, sz]) => ({
            x: sx * diameter / 2,
            y: 0,
            z: sz * diameter / 2,
          })),
        }),
      ),
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}

/** A circle of the radius as the points of an outline. */
function ring(radius: number): IAutoMovieModelEllipticArc {
  return {
    center: { x: 0, y: 0 },
    radii: { x: radius, y: radius },
    from: 0,
    to: 360,
    segments: 48,
  };
}
