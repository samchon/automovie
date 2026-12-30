import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStageBladeProp";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { STAGE_BLADE_COLORS } from "./STAGE_BLADE_COLORS";

type Affordance = AutoMovieArchetypeStageBladeProp.Affordance;
type Dimension = AutoMovieArchetypeStageBladeProp.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

/** The corner cut that turns a square into a regular octagon, of its side. */
const OCTAGON = difference<never>(1, Math.SQRT1_2);

/**
 * A padded blade standing on its handle's end: the handle, its guard, a blade that
 * is flat or round and narrows to a round cap, and where it has them a knuckle bow
 * and the binding its striking part begins at. Edges
 * and crossguard lie in the plane of `Z`, the knuckles' side at `+Z`.
 */
export function declareStageBladeProp(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeStageBladeProp.IParams,
  { guard, color, cuts, bow, binding }: AutoMovieArchetypeStageBladeProp.IForm,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind } = params;
  const colors = { blade: color, ...STAGE_BLADE_COLORS, ...params.colors };
  const length = quantity<Dimension>("length");
  const gripLength = quantity<Dimension>("gripLength");
  const gripDiameter = quantity<Dimension>("gripDiameter");
  const thickness = quantity<Dimension>("bladeThickness");
  const width = quantity<Dimension>("bladeWidth");
  const guardWidth = quantity<Dimension>("guardWidth");
  const wall = quantity<Dimension>("guardThickness");
  const depth = quantity<Dimension>("guardDepth");
  const edgeStart = quantity<Dimension>("edgeStart");
  const cap = scaled(0.5, quantity<Dimension>("tipDiameter"));
  const grip = scaled(0.5, gripDiameter);
  /** A disc or a bar lies between handle and blade, a bell round the handle. */
  const root: Bind = guard === "bell" ? gripLength : sum(gripLength, wall);
  const section = (y: Bind, across: Bind) => {
    const through: Bind = { operator: "min", left: thickness, right: across };
    if (kind !== "sabre" && kind !== "longsword")
      return {
        y: difference<Dimension>(y, root),
        radius: { x: scaled<Dimension>(0.5, through), z: scaled<Dimension>(0.5, across) },
      };
    return chamferedSection<Dimension>(
      "xz",
      difference(y, root),
      scaled(0.5, through),
      scaled(0.5, across),
      scaled(OCTAGON, through),
    );
  };

  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "grip",
      color: colors.grip,
      shape: { type: "cylinder", radius: grip, height: gripLength },
    },
    {
      id: "shaft",
      color: colors.blade,
      shape: {
        type: "loft",
        outer: [
          section(root, width),
          section(
            quantity<Dimension>("shoulder"),
            quantity<Dimension>("shoulderWidth"),
          ),
          section(difference(length, cap), scaled(2, cap)),
        ],
      },
    },
    { id: "endCap", color: colors.cap, shape: { type: "sphere", radius: cap } },
    {
      id: "guard",
      color: colors.guard,
      shape:
        guard === "bell"
          ? {
              type: "tube",
              stations: [
                {
                  y: scaled(-1, depth),
                  outer: scaled(0.5, guardWidth),
                  inner: difference(scaled(0.5, guardWidth), wall),
                },
                { y: 0, outer: sum(grip, wall), inner: grip },
              ],
            }
          : guard === "disc"
            ? {
                type: "tube",
                stations: [
                  { y: 0, outer: scaled(0.5, guardWidth) },
                  { y: wall, outer: scaled(0.5, guardWidth) },
                ],
              }
            : { type: "box", width: wall, height: wall, depth: guardWidth },
    },
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    { parent: { part: null }, child: { part: "grip", align: { y: "min" } } },
    { parent: { part: null, offset: { y: root } }, child: { part: "shaft" } },
    {
      parent: { part: null, offset: { y: length } },
      child: { part: "endCap", align: { y: "max" } },
    },
    {
      parent: { part: "grip", align: { y: "max" } },
      child:
        guard === "cross"
          ? { part: "guard", align: { y: "min" } }
          : { part: "guard" },
    },
  ];
  if (bow) {
    // From the guard down before the knuckles and in to the handle's end.
    const reach = quantity<Dimension>("bowReach");
    const start: Bind = guard === "bell"
      ? difference(gripLength, depth)
      : gripLength;
    const bar = scaled(0.5, wall);
    const knee = {
      part: null,
      offset: { y: scaled(0.5, start), z: reach },
    } as const;
    parts.push(
      {
        id: "guardBow",
        color: colors.guard,
        shape: {
          type: "strut",
          radius: bar,
          round: true,
          from: {
            part: null,
            offset: { y: start, z: reach },
          },
          to: knee,
        },
      },
      {
        id: "guardBowEnd",
        color: colors.guard,
        shape: {
          type: "strut",
          radius: bar,
          round: true,
          from: knee,
          to: { part: null, offset: { y: bar, z: grip } },
        },
      },
    );
  }
  if (binding) {
    const band = quantity<Dimension>("bindingWidth");
    const bound = scaled(0.5, quantity<Dimension>("bindingDiameter"));
    parts.push({
      id: "binding",
      color: colors.binding,
      shape: {
        type: "tube",
        stations: [
          { y: scaled(-1, band), outer: bound },
          { y: 0, outer: bound },
        ],
      },
    });
    connections.push({
      parent: { part: null, offset: { y: edgeStart } },
      child: { part: "binding" },
    });
  }

  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "grip",
      symmetry: "round",
      at: {
        part: "grip",
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
      },
      aperture: gripDiameter,
      length: gripLength,
    },
    {
      id: "tip",
      at: { part: "endCap", align: { y: "max" } },
    },
  ];
  if (cuts)
    sites.push({
      id: "edge",
      at: {
        part: "shaft",
        cast: {
          from: {
            part: null,
            offset: { y: scaled(0.5, sum(edgeStart, length)), z: width },
          },
          toward: { x: 0, y: 0, z: -1 },
        },
        axes: "model",
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
      },
      length: difference(length, edgeStart),
    });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "stageBladeProp",
    name: `padded ${kind} stage prop`,
    draw,
    parts,
    // The blade ends in the ball of its tip. A bow runs from the guard to the handle's
    // end, and a binding is wound over the blade.
    fits: [
      { parts: ["shaft", "endCap"], depth: cap },
      ...(bow
        ? [{ parts: ["grip", "guard", "guardBow", "guardBowEnd"], depth: scaled(0.5, wall) }]
        : []),
      ...(binding
        ? [{ parts: ["shaft", "binding"], depth: scaled(0.5, quantity<Dimension>("bindingDiameter")) }]
        : []),
    ],
    connections,
    sites: touching(sites),
    physics: { mass: quantity<Dimension>("mass"), material: "foam" },
  };
}
