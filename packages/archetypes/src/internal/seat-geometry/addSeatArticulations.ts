import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sitting } from "../contact-surfaces/sitting";

/**
 * Adds the swivel of a seat on a column, the recline of a back on its pin, the
 * seats in the corners between side panels and back, and the top of an
 * upholstered back. The column stays with the base.
 */
export function addSeatArticulations(
  declaration: IAutoMovieModelDeclaration<Affordance, Dimension>,
  form: AutoMovieArchetypeSeat.IForm,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const joints = declareSeatJoints(form);
  const sites =
    form.back === "none"
      ? []
      : [
          ...(form.arms === "panels" ? declareCornerSeats() : []),
          ...(form.upholstered ? [BACK_TOP] : []),
        ];
  return {
    ...declaration,
    ...(joints.length === 0
      ? {}
      : { joints: [...(declaration.joints ?? []), ...joints] }),
    ...(sites.length === 0
      ? {}
      : { sites: touching([...(declaration.sites ?? []), ...sites]) }),
  };
}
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

/** Half a turn each way, degrees: the two ends meet, so the seat turns freely. */
const SWIVEL: number = 180;

function declareSeatJoints(
  form: AutoMovieArchetypeSeat.IForm,
): readonly Joint[] {
  const { arms } = form;
  const turns = form.base === "column";
  const swivel: Joint = {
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
        ...(arms === "none" ? [] : ["arm-left", "arm-right"]),
        ...(arms === "posts" ? ["arm-post-left", "arm-post-right"] : []),
        ...(form.back === "reclining" ? ["back-pin"] : []),
        ...(form.back === "fixed" ? ["back"] : []),
      ],
      rides: null,
    };
  const recline: Joint = {
      id: "recline",
      kind: "hinge",
      at: {
        part: "seat",
        align: { x: "center", y: "center", z: "min" },
        facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      travel: quantity<Dimension>("recline"),
      carries: ["back"],
      rides: turns ? "swivel" : null,
    };
  return [
    ...(turns ? [swivel] : []),
    ...(form.back === "reclining" ? [recline] : []),
  ];
}

/** The top of the back, where an arm lies. */
const BACK_TOP: Site = {
  id: "backTopDrape",
  at: {
    part: "back",
    align: { x: "center", y: "max", z: "center" },
    facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
  },
  width: { part: "back" },
  depth: { part: "back" },
};

/** The two seats turned out of the rear corners. */
function declareCornerSeats(): readonly Site[] {
  const side = quantity<Dimension>("cornerSide");
  // The largest square that fits turned into the one between arm and back.
  const size: Value = difference(side, quantity<Dimension>("cornerGap"));
  return (
      [
        ["leftCornerSeat", "max", -45],
        ["rightCornerSeat", "min", 45],
      ] as const
    ).map(
      ([id, x, turn]): Site => (sitting({
        id,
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
      })),
    );
}
