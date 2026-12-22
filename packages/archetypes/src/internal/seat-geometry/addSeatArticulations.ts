import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";

type Dimension = AutoMovieArchetypeSeat.Dimension;
type Affordance = AutoMovieArchetypeSeat.Affordance;
type Joint = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelJoint<Affordance>,
  Dimension
>;
type Site = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<Affordance>,
  Dimension
>;

/** Largest recline of an office chair's backrest, degrees: an authored constant. */
const RECLINE: number = 25;

/** Half-turn each way of the office chair's swivel, degrees: the two ends meet. */
const SWIVEL: number = 180;

/**
 * Adds the office chair's swivel and recline joints and the sofa's and
 * armchair's corner and back-top contacts. The column stays with the base.
 */
export function addSeatArticulations(
  declaration: IAutoMovieModelDeclaration<Affordance, Dimension>,
  params: AutoMovieArchetypeSeat.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  if (params.kind === "office") {
    const sites: Site[] = (declaration.sites ?? []).map((site): Site => {
      if (site.id === "back" || site.id === "grip")
        return { ...site, rides: "recline" };
      if (site.id === "seat" || site.id === "leftArm" || site.id === "rightArm")
        return { ...site, rides: "swivel" };
      return site;
    });
    const joints: Joint[] = [
      {
        id: "swivel",
        kind: "hinge",
        at: {
          part: "seat",
          align: { x: "center", y: "min", z: "center" },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: { x: 1, y: 0, z: 0 },
          },
        },
        travel: SWIVEL,
        reverse: SWIVEL,
        carries: [
          "seat",
          "arm-left",
          "arm-right",
          "arm-post-left",
          "arm-post-right",
        ],
        rides: null,
      },
      {
        id: "recline",
        kind: "hinge",
        at: {
          part: "seat",
          align: { x: "center", y: "max", z: "min" },
          facing: {
            out: { x: -1, y: 0, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
        },
        travel: RECLINE,
        carries: ["back"],
        rides: "swivel",
      },
    ];
    return {
      ...declaration,
      joints: [...(declaration.joints ?? []), ...joints],
      sites,
    };
  }
  if (params.kind === "sofa" || params.kind === "armchair") {
    const sites: Site[] = [
      ...(declaration.sites ?? []),
      {
        id: "leftCornerSeat",
        kind: "seat",
        at: {
          part: "seat",
          align: { x: "max", y: "max", z: "min" },
          turn: { y: -45 },
          reach: { z: { dimension: "seatDepth" } },
        },
        width: { dimension: "seatDepth" },
        depth: { dimension: "seatDepth" },
        back: { dimension: "backHeight" },
      },
      {
        id: "rightCornerSeat",
        kind: "seat",
        at: {
          part: "seat",
          align: { x: "min", y: "max", z: "min" },
          turn: { y: 45 },
          reach: { z: { dimension: "seatDepth" } },
        },
        width: { dimension: "seatDepth" },
        depth: { dimension: "seatDepth" },
        back: { dimension: "backHeight" },
      },
      {
        id: "backTopDrape",
        kind: "surface",
        at: {
          part: "back",
          align: { x: "center", y: "max", z: "center" },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: { x: 1, y: 0, z: 0 },
          },
        },
        width: { part: "back" },
        depth: { part: "back" },
      },
    ];
    return { ...declaration, sites };
  }
  return declaration;
}
