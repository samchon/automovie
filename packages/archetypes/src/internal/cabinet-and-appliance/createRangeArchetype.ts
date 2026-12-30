import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelEllipticArc,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeRange } from "../../models/architecture/interior/AutoMovieArchetypeRange";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import type { ApplianceDimension } from "./ApplianceDimension";
import { RANGE_BUILD } from "./RANGE_BUILD";
import { RANGE_COLORS } from "./RANGE_COLORS";
import { drawAppliance } from "./drawAppliance";

type Dimension = ApplianceDimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** The two ends of the oven's handle, on the model's `-X` and `+X` side. */
const ENDS = [
  { end: "right", side: -1 },
  { end: "left", side: 1 },
] as const;

/**
 * A freestanding range: a hob with its zones and their knobs over a hollow oven
 * whose door drops open.
 */
export function createRangeArchetype(
  params: AutoMovieArchetypeRange.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRange.Affordance, Dimension> {
  const {
    plinth,
    fascia,
    door,
    wall,
    gap,
    swing,
    rack,
    handle,
    knob,
    ring,
    zones,
  } = { ...RANGE_BUILD, ...params.build };
  const colors = { ...RANGE_COLORS, ...params.colors };
  const height = quantity<Dimension>("height");
  const width = quantity<Dimension>("width");
  const body = difference<Dimension>(quantity("depth"), door);
  const inner = difference<Dimension>(width, scaled<Dimension>(2, wall));
  const room = difference<Dimension>(height, sum<Dimension>(sum<Dimension>(plinth, wall), fascia));
  const floor = difference<Dimension>(body, wall);
  const across = (share: number) => scaled<Dimension>(share, width);
  const along = (share: number) => scaled<Dimension>(share, body);
  // The oven door's front face at its top edge.
  const face = {
    part: "oven-door",
    align: { y: "max", z: "max" },
  } as const;
  const rows = zones.map((zone, index) => ({ ...zone, k: index + 1 }));
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "appliance",
    name: "cooker",
    draw: drawAppliance("cooker", params, seed),
    parts: [
      {
        id: "base",
        shape: { type: "box", width, height: sum<Dimension>(plinth, wall), depth: body },
        color: colors.body,
      },
      ...ENDS.map(
        ({ end }): Node<IAutoMovieModelElement> => ({
          id: `side-${end}`,
          shape: { type: "box", width: wall, height: room, depth: body },
          color: colors.body,
        }),
      ),
      {
        id: "back",
        shape: { type: "box", width: inner, height: room, depth: wall },
        color: colors.dark,
      },
      {
        id: "hob",
        shape: { type: "box", width, height: fascia, depth: body },
        color: colors.body,
      },
      {
        id: "rack",
        shape: {
          type: "box",
          width: inner,
          height: rack.thickness,
          depth: floor,
        },
        color: colors.metal,
      },
      {
        id: "fascia",
        shape: { type: "box", width, height: fascia, depth: door },
        color: colors.body,
      },
      {
        id: "plinth",
        shape: { type: "box", width, height: plinth, depth: door },
        color: colors.dark,
      },
      {
        id: "oven-door",
        // Its top edge swings past the fascia's lower edge.
        shape: {
          type: "box",
          width,
          height: difference(height, sum<Dimension>(sum<Dimension>(plinth, fascia), gap)),
          depth: door,
        },
        color: colors.dark,
      },
      {
        id: "oven-handle",
        shape: {
          type: "strut",
          radius: handle.radius,
          from: {
            ...face,
            offset: {
              x: scaled<Dimension>(-0.5, handle.length),
              y: scaled<Dimension>(-1, handle.drop),
              z: handle.reach,
            },
          },
          to: {
            ...face,
            offset: { x: scaled<Dimension>(0.5, handle.length), y: scaled<Dimension>(-1, handle.drop), z: handle.reach },
          },
        },
        color: colors.metal,
      },
      ...ENDS.map(({ end, side }): Node<IAutoMovieModelElement> => {
        const x = scaled<Dimension>(side, difference<Dimension>(scaled<Dimension>(0.5, handle.length), handle.radius));
        return {
          id: `oven-handle-mount-${end}`,
          shape: {
            type: "strut",
            radius: handle.mount,
            from: { ...face, offset: { x, y: scaled<Dimension>(-1, handle.drop) } },
            to: { ...face, offset: { x, y: scaled<Dimension>(-1, handle.drop), z: handle.reach } },
          },
          color: colors.metal,
        };
      }),
      ...rows.flatMap(({ k, knob: place }): Node<IAutoMovieModelElement>[] => [
        {
          id: `knob-${k}`,
          shape: {
            type: "strut",
            radius: knob.radius,
            from: {
              part: "fascia",
              align: { z: "max" },
              offset: { x: across(place) },
            },
            to: {
              part: "fascia",
              align: { z: "max" },
              offset: { x: across(place), z: knob.length },
            },
          },
          color: colors.knob,
        },
        {
          // The pointer on a knob's face, up while its zone is off.
          id: `knob-mark-${k}`,
          shape: {
            type: "box",
            width: scaled<Dimension>(knob.mark.width, knob.radius),
            height: scaled<Dimension>(knob.mark.height, knob.radius),
            depth: knob.mark.depth,
          },
          color: colors.body,
        },
      ]),
      ...rows.map(
        ({ k, diameter }): Node<IAutoMovieModelElement> => ({
          id: `zone-mark-${k}`,
          color: colors.dark,
          shape: {
            type: "sheet",
            outline: [circle(scaled<Dimension>(0.5, diameter))],
            holes: [[circle(difference<Dimension>(scaled<Dimension>(0.5, diameter), ring))]],
          },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "base", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "base", align: { x: "min", y: "max", z: "min" } },
        child: { part: "side-right", align: { x: "min", y: "min", z: "min" } },
      },
      {
        parent: { part: "base", align: { x: "max", y: "max", z: "min" } },
        child: { part: "side-left", align: { x: "max", y: "min", z: "min" } },
      },
      {
        parent: { part: "base", align: { y: "max", z: "min" } },
        child: { part: "back", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "back", align: { y: "max", z: "min" } },
        child: { part: "hob", align: { y: "min", z: "min" } },
      },
      {
        parent: {
          part: "back",
          align: { y: "min", z: "max" },
          offset: { y: rack.height },
        },
        child: { part: "rack", align: { y: "max", z: "min" } },
      },
      {
        parent: { part: "hob", align: { y: "max", z: "max" } },
        child: { part: "fascia", align: { y: "max", z: "min" } },
      },
      {
        parent: { part: "base", align: { y: "min", z: "max" } },
        child: { part: "plinth", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "plinth", align: { y: "max" } },
        child: { part: "oven-door", align: { y: "min" } },
      },
      ...rows.flatMap(
        ({ k, x, z, knob: place }): Node<IAutoMovieModelConnection>[] => [
          {
            parent: {
              part: "fascia",
              align: { z: "max" },
              // The mark ends at the knob's rim.
              offset: {
                x: across(place),
                y: scaled<Dimension>(difference<Dimension>(1, scaled<Dimension>(0.5, knob.mark.height)), knob.radius),
                z: knob.length,
              },
            },
            child: { part: `knob-mark-${k}`, align: { z: "min" } },
          },
          // A mark lies flush on the top, facing up, at its zone's centre.
          {
            parent: {
              part: "hob",
              align: { y: "max" },
              offset: { x: across(x), z: along(z) },
              turn: { x: -90 },
            },
            child: { part: `zone-mark-${k}` },
          },
        ],
      ),
    ],
    // Each handle mount ends in the oven handle's axis.
    fits: [
      {
        parts: [
          "oven-handle",
          ...ENDS.map(({ end }) => `oven-handle-mount-${end}`),
        ],
        depth: larger(handle.radius, handle.mount),
      },
    ],
    joints: [
      {
        id: "ovenDoor",
        kind: "hinge",
        at: {
          part: "oven-door",
          align: { y: "min", z: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: swing,
        carries: [
          "oven-door",
          "oven-handle",
          ...ENDS.map(({ end }) => `oven-handle-mount-${end}`),
        ],
        rides: null,
      },
      ...rows.map(
        ({
          k,
          knob: place,
        }): Node<IAutoMovieModelJoint<AutoMovieArchetypeRange.Affordance>> => ({
          id: `knob${k}`,
          kind: "hinge",
          label: "knob",
          at: {
            part: "fascia",
            align: { z: "max" },
            offset: { x: across(place), z: knob.length },
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          travel: knob.turn,
          carries: [`knob-${k}`, `knob-mark-${k}`],
          rides: null,
        }),
      ),
    ],
    sites: touching([
      {
        id: "top",
        outline: "face",
        at: { part: "hob", align: { y: "max" } },
      },
      {
        id: "oven",
        at: {
          part: "base",
          align: { y: "max", z: "max" },
          offset: { z: scaled(-0.5, floor) },
        },
        width: inner,
        depth: floor,
        height: room,
      },
      {
        id: "rack",
        outline: "face",
        at: { part: "rack", align: { y: "max" } },
      },
      {
        id: "ovenGrip",
        symmetry: "round",
        at: {
          part: "oven-handle",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        length: handle.length,
        aperture: scaled<Dimension>(2, handle.radius),
      },
      ...rows.map(
        ({
          k,
          x,
          z,
          diameter,
        }): Node<IAutoMovieModelSite<AutoMovieArchetypeRange.Affordance>> => ({
          id: `zone${k}`,
          at: {
            part: "hob",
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
            x: scaled<Dimension>(sx, scaled<Dimension>(0.5, diameter)),
            y: 0,
            z: scaled<Dimension>(sz, scaled<Dimension>(0.5, diameter)),
          })),
        }),
      ),
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}

/** A circle of the radius as the points of an outline. */
function circle(radius: IAutoMovieModelDeclaration.IBind<number, Dimension>): Node<IAutoMovieModelEllipticArc> {
  return {
    center: { x: 0, y: 0 },
    radii: { x: radius, y: radius },
    from: 0,
    to: 360,
  };
}
