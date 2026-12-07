import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBearing } from "../../authoring/AutoMovieMotionHumanBearing";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanCarriedCouplingKey } from "./humanCarriedCouplingKey";
import type { Rows } from "./Rows";
import { paired } from "./paired";
import type { Instant } from "./Instant";
import { timed } from "./timed";
import { window } from "./window";

/*
 * The acts of a named carry, one per role: the borne person (`HumanCarried.
 * borne`) and each bearer (`HumanCarried.bearing`). Both roles lay out the same
 * phases from the same parameters, each length kept as stated, so their clocks
 * agree: the lift, the hold and the set-down inside the carry's seconds. The
 * borne body is lifted onto its bearer over the lift and set down over the
 * set-down, on its feet or laid on the floor as `down` says, and each bearer's
 * hands reach their holds over the lift and let go over the set-down, all by
 * `AutoMovieMotionHumanBearing.couple`.
 */
/**
 * The borne person's act.
 * Parameter context: The borne person's context.
 * Parameter rows: The carries' rows (`HumanCarried.CARRIES`).
 * Parameter take: The lift's seconds when unstated.
 * Returns: The act.
 * A `participant` refusal on `partner` when none or the person itself is
 * named; a `parameter` refusal on `with` for a second helper on a carry with
 * no other side, and on the times as `phases` refuses; the couple's refusals.
 */
export function humanCarriedActBorne(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarried.IBorne>,
  rows: Rows,
  take: number,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  const params: IAutoMovieMotionHumanCarried.IBorne = context.params;
  const by: string | undefined = params.partner;
  if (by === undefined || by === context.subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "partner",
      value: by ?? null,
      reason:
        by === undefined
          ? "a carried person rests on a bearer, and none is named"
          : "a person is carried by someone else",
      fix: "name the performer who carries this one",
    });
  const carry: IAutoMovieMotionHumanCarried.Carry =
    params.carry ?? "piggyback";
  const other: IAutoMovieMotionHumanCarried.Carry | undefined =
    params.with === undefined
      ? undefined
      : paired(carry, params.with, "with");
  const phases: IAutoMovieMotionHumanPhases<Instant> = timed(
    context,
    params,
    take,
  );
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanBearing.couple(context, {
        role: "borne",
        partners: {
          bearer: by,
          borne: context.subject,
          ...(params.with === undefined ? {} : { second: params.with }),
        },
        key: humanCarriedCouplingKey(carry, rows),
        ...(other === undefined
          ? {}
          : { secondKey: humanCarriedCouplingKey(other, rows) }),
        ...(params.mass === undefined ? {} : { extra: params.mass }),
        ...window(phases),
        ...(params.down === undefined ? {} : { down: params.down }),
      }),
    ],
  };
}
