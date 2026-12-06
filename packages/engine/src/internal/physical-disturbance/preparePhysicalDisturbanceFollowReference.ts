import type { AutoMovieEnginePhysicalDisturbanceFollow } from "../../physics/AutoMovieEnginePhysicalDisturbanceFollow";
import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { decomposePhysicalDisturbanceForm } from "./decomposePhysicalDisturbanceForm";
import type { IPhysicalDisturbanceFollowForm } from "./IPhysicalDisturbanceFollowForm";
import type { IPhysicalDisturbanceFollowHold } from "./IPhysicalDisturbanceFollowHold";
import type { IPhysicalDisturbanceFollowSplitItem } from "./IPhysicalDisturbanceFollowSplitItem";
import type { IPhysicalDisturbanceFollowState } from "./IPhysicalDisturbanceFollowState";
import { PHYSICAL_DISTURBANCE_FORM_ZULU } from "./PHYSICAL_DISTURBANCE_FORM_ZULU";
import { preparePhysicalDisturbanceFollowPiece } from "./preparePhysicalDisturbanceFollowPiece";
import { preparePhysicalDisturbanceFormShift } from "./preparePhysicalDisturbanceFormShift";
import { preparePhysicalDisturbanceFormValue } from "./preparePhysicalDisturbanceFormValue";
import { scaledPhysicalDisturbanceForm } from "./scaledPhysicalDisturbanceForm";
import { statePhysicalDisturbanceFollowAfter } from "./statePhysicalDisturbanceFollowAfter";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import { toPhysicalSupportSpanContactsWorld } from "../physical-support/toPhysicalSupportSpanContactsWorld";

export function preparePhysicalDisturbanceFollowReference(
  reference: AutoMovieEnginePhysicalDisturbanceForm.IReference,
  omega: number,
  hold: IPhysicalDisturbanceFollowHold | undefined,
): AutoMovieEnginePhysicalDisturbanceFollow.IPreparedFollow {
  const forms: IPhysicalDisturbanceFollowForm[] = reference.map(
    (form: AutoMovieEnginePhysicalDisturbanceForm.IForm): IPhysicalDisturbanceFollowForm => {
      const value: (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState =
        preparePhysicalDisturbanceFormValue(form, omega);
      return {
        form,
        value,
        shift: preparePhysicalDisturbanceFormShift(form, omega),
        crossing: hold?.crossing(value),
      };
    },
  );
  // The first form that starts after a time; the one before it holds then.
  const after: (t: number) => number =
    prepareFirstAfter(
      forms.length,
      (index: number): number => forms[index]!.form.start,
    );
  function at(t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState {
    return forms[Math.max(0, after(t) - 1)]!.value(t);
  }
  function follow(input: IPhysicalDisturbanceFollowState): AutoMovieEnginePhysicalDisturbanceFollow.IFollowResult {
    const pieces: AutoMovieEnginePhysicalDisturbanceFollow.IPreparedPiece[] = [];
    let t: number = input.start;
    let state: AutoMovieEnginePhysicalDisturbanceForm.IState = {
      xi: input.xi,
      c: input.c,
    };
    for (let guard: number = 0; guard < 65536 && t < input.end; ++guard) {
      const following: number = after(t);
      const { form, value, shift, crossing }: IPhysicalDisturbanceFollowForm =
        forms[Math.max(0, following - 1)]!;
      const next: number | undefined = forms[following]?.form.start;
      const end: number = Math.min(
        input.end,
        next ?? Number.POSITIVE_INFINITY,
      );
      const desired: AutoMovieEnginePhysicalIcpPlannerTools.IState = value(t);
      const split: IPhysicalDisturbanceFollowSplitItem[] = decomposePhysicalDisturbanceForm(
        desired.velocity,
        addPhysicalDisturbanceForm(
          state.xi,
          desired.position,
          -1,
        ),
        omega,
      );
      const unconstrained: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = split.reduce(
        (sum: AutoMovieEnginePhysicalIcpPlannerTools.IFloor, term): AutoMovieEnginePhysicalIcpPlannerTools.IFloor =>
          addPhysicalDisturbanceForm(
            sum,
            term.b,
            1 + term.gain,
          ),
        addPhysicalDisturbanceForm(
          desired.position,
          desired.velocity,
          -1 / omega,
        ),
      );
      const local: AutoMovieEnginePhysicalPlanarPolygon.IPoint = toPhysicalSupportSpanContactsLocal(
        unconstrained,
      );
      if (hold === undefined || hold.inside(local)) {
        const piece: AutoMovieEnginePhysicalDisturbanceFollow.IPreparedPiece = preparePhysicalDisturbanceFollowPiece(
          {
            start: t,
            end,
            phase: input.phase,
            saturated: false,
            form: shift(t),
            errors: split.map((term) => ({ b: term.b, rate: term.rate })),
            c0: state.c,
          },
          omega,
        );
        pieces.push(piece);
        state = statePhysicalDisturbanceFollowAfter(piece, state);
        t = end;
        continue;
      }

      // The pivot held on the support: xi = cmp + (xi0 - cmp) e^(omega u).
      const held: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = toPhysicalSupportSpanContactsWorld(
        hold.project(local),
      );
      const d: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = addPhysicalDisturbanceForm(
        state.xi,
        held,
        -1,
      );
      const exit: number =
        form.kind === "exp"
          ? hold.reentry(
              {
                ...form,
                start: t,
                r: scaledPhysicalDisturbanceForm(
                  form.r,
                  Math.exp(omega * (t - form.start)),
                ),
              },
              held,
              d,
              split,
            )
          : crossing!(held, d, split, t, end);
      // The program's active constraint is taken again each control period,
      // as the controller solves it once per update (Zulu's period), the projection held over the period.
      const period: number = Math.min(
        end,
        t + PHYSICAL_DISTURBANCE_FORM_ZULU.controlDt,
      );
      const stop: number = exit > t && exit < period ? exit : period;
      const piece: AutoMovieEnginePhysicalDisturbanceFollow.IPreparedPiece = preparePhysicalDisturbanceFollowPiece(
        {
          start: t,
          end: stop,
          phase: input.phase,
          saturated: true,
          form: { kind: "exp", start: t, q: held, r: d },
          errors: [],
          c0: state.c,
        },
        omega,
      );
      pieces.push(piece);
      state = statePhysicalDisturbanceFollowAfter(piece, state);
      t = stop;
    }
    return { pieces, state };
  }
  return { at, follow };
}
