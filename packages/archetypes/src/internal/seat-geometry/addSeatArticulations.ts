import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Dimension = AutoMovieArchetypeSeat.Dimension;
type Affordance = AutoMovieArchetypeSeat.Affordance;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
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
 * A corner seat's width and depth as an authored share of `cornerSide`, the
 * largest square that fits turned into the one between arm and back.
 */
const CORNER_SIZE: number = 0.99;

/**
 * Adds the office chair's swivel and recline joints and the sofa's and
 * armchair's corner and back-top contacts. The column stays with the base.
 */
export function addSeatArticulations(
  declaration: IAutoMovieModelDeclaration<Affordance, Dimension>,
  params: AutoMovieArchetypeSeat.IParams,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  if (params.kind === "office")
    return {
      ...declaration,
      joints: [...(declaration.joints ?? []), ...declareOfficeJoints()],
    };
  if (params.kind === "sofa" || params.kind === "armchair")
    return {
      ...declaration,
      sites: [...(declaration.sites ?? []), ...declareSoftSites()],
    };
  return declaration;
}

function declareOfficeJoints(): readonly Joint[] {
  return [
    {
      id: "swivel",
      kind: "hinge",
      at: {
        part: "seat",
        align: { x: "center", y: "min", z: "center" },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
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
        facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      travel: RECLINE,
      carries: ["back"],
      rides: "swivel",
    },
  ];
}

/** The two seats turned out of the rear corners and the top of the back. */
function declareSoftSites(): readonly Site[] {
  const side = { dimension: "cornerSide" } as const;
  const size: Value = scaled(CORNER_SIZE, side);
  return [
    ...(
      [
        ["leftCornerSeat", "max", -45],
        ["rightCornerSeat", "min", 45],
      ] as const
    ).map(
      ([id, x, turn]): Site => ({
        id,
        kind: "seat",
        at: {
          part: "seat",
          align: { x, y: "max", z: "min" },
          turn: { y: turn },
          // The turned square's middle lies its own side from the rear corner.
          reach: { z: sum(side, scaled(0.5, size)) },
        },
        width: size,
        depth: size,
        back: { dimension: "backHeight" },
      }),
    ),
    {
      id: "backTopDrape",
      kind: "surface",
      at: {
        part: "back",
        align: { x: "center", y: "max", z: "center" },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      width: { part: "back" },
      depth: { part: "back" },
    },
  ];
}
