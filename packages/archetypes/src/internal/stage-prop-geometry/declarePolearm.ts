import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";

type Affordance = AutoMovieArchetypePolearm.Affordance;
type Dimension = AutoMovieArchetypePolearm.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

const STEEL = "#c9ccd1";
const SIDES = 24;

/**
 * A round shaft on its butt, and on a spear or a lance a steel head: a socket
 * that narrows from the shaft to the blade's root, and a blade whose lozenge
 * section widens and then narrows to the point. The head weighs its own mass,
 * shared between socket and blade, and the shaft the rest.
 */
export function declarePolearm(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypePolearm.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind } = params;
  const bare: boolean = kind === "staff";
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const mass = quantity<Dimension>("mass");
  const headLength = quantity<Dimension>("headLength");
  const headWidth = quantity<Dimension>("headWidth");
  const headThickness = quantity<Dimension>("headThickness");
  const socketLength = quantity<Dimension>("socketLength");
  const socketShare = quantity<Dimension>("socketShare");
  const neckWidth = quantity<Dimension>("neckWidth");
  const headShare: Bind = {
    operator: "/",
    left: quantity<Dimension>("headMass"),
    right: mass,
  };
  /** A lozenge of one proportion all along, so each of its faces is flat. */
  const lozenge = (
    y: Bind,
    width: Bind,
  ): readonly IAutoMovieModelDeclaration.IBind<
    IAutoMovieVector3,
    Dimension
  >[] => {
    const edge = scaled(0.5, width);
    const flat: Bind = {
      operator: "/",
      left: { operator: "*", left: edge, right: headThickness },
      right: headWidth,
    };
    return [
      { x: 0, y, z: scaled(-1, edge) },
      { x: flat, y, z: 0 },
      { x: 0, y, z: edge },
      { x: scaled(-1, flat), y, z: 0 },
    ];
  };

  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "shaft",
      color: "#b98d5b",
      ...(bare ? {} : { share: difference(1, headShare) }),
      shape: {
        type: "cylinder",
        radius: scaled(0.5, diameter),
        height: length,
      },
    },
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    { parent: { part: null }, child: { part: "shaft", align: { y: "min" } } },
  ];
  if (!bare) {
    parts.push(
      {
        id: "socket",
        color: STEEL,
        share: { operator: "*", left: headShare, right: socketShare },
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(0.5, diameter) },
            { y: socketLength, outer: scaled(0.5, neckWidth) },
          ],
          segments: SIDES,
        },
      },
      {
        id: "head",
        color: STEEL,
        share: {
          operator: "*",
          left: headShare,
          right: difference(1, socketShare),
        },
        shape: {
          type: "loft",
          outer: [
            lozenge(0, neckWidth),
            lozenge(
              difference(quantity<Dimension>("bladeWidest"), socketLength),
              headWidth,
            ),
            lozenge(
              difference(headLength, socketLength),
              quantity<Dimension>("pointWidth"),
            ),
          ],
        },
      },
    );
    connections.push(
      {
        parent: { part: "shaft", align: { y: "max" } },
        child: { part: "socket" },
      },
      {
        parent: { part: "socket", align: { y: "max" } },
        child: { part: "head" },
      },
    );
  }

  const behind = {
    out: { x: 0, y: 0, z: -1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  const top = { part: bare ? "shaft" : "head", align: { y: "max" } } as const;
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "shaft",
      kind: "bar",
      symmetry: "round",
      at: { part: "shaft", facing: behind },
      grip: "two-hand",
      aperture: diameter,
      length,
    },
    { id: "tip", kind: "surface", direction: "along", at: top },
    { id: "point", kind: "surface", direction: "along", at: top },
    {
      id: "butt",
      kind: "surface",
      direction: "along",
      at: {
        part: "shaft",
        align: { y: "min" },
        facing: { out: { x: 0, y: -1, z: 0 } },
      },
    },
  ];
  if (kind === "lance")
    sites.push({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      at: {
        part: "shaft",
        align: { y: "min" },
        offset: { y: quantity<Dimension>("gripHeight") },
        facing: behind,
      },
      grip: "power",
      aperture: diameter,
      length: quantity<Dimension>("gripLength"),
    });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: kind,
    draw,
    parts,
    connections,
    sites: touching(sites),
    physics: {
      mass,
      material: bare ? "wood" : "composite",
      acoustic: bare ? "wood" : "metal",
    },
  };
}
