import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDrawFromCarrier,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Require the drawing hand to hold the object on a separate carrier. */
export function readCarrierDrawEntry(
  context: Pick<IDrawContext, "params"> & {
    entry: Pick<IDrawContext["entry"], "holds">;
  },
): {
  prop: string;
  from: IAutoMovieMotionHumanDrawFromCarrier.IFrom;
  side: AutoMovieHumanSide;
} {
  const { prop, from } = context.params;
  const side: AutoMovieHumanSide = context.params.hand ?? "right";
  const holding: string | undefined =
    side === "left" ? context.entry.holds.left : context.entry.holds.right;
  if (!prop || holding !== prop)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "prop",
      value: prop,
      feasible: {
        kind: "alternatives",
        values: [holding ?? "none"],
      },
      reason:
        "a draw starts with the seated object gripped by the drawing hand",
      fix: "grip the object with that hand first, with a pickup of no lift",
    });
  if (
    from === undefined ||
    !from.prop ||
    !from.aperture ||
    !from.point ||
    from.prop === prop
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "from",
      value: from?.prop ?? "absent",
      feasible: { kind: "alternatives", values: ["a separate carrier"] },
      reason: "a draw needs a seat and an opening on a separate carrier",
      fix: "name the carrier and both of its affordances",
    });
  return { prop, from, side };
}

type IDrawContext = IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDrawFromCarrier>;
