import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalDisturbanceFollow } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceFollow";
import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import { toPhysicalSupportSpanContactsWorld } from "../physical-support/toPhysicalSupportSpanContactsWorld";
import type { IPhysicalDisturbanceFollowForm } from "./IPhysicalDisturbanceFollowForm";
import type { IPhysicalDisturbanceFollowHold } from "./IPhysicalDisturbanceFollowHold";
import type { IPhysicalDisturbanceFollowSplitItem } from "./IPhysicalDisturbanceFollowSplitItem";
import type { IPhysicalDisturbanceFollowState } from "./IPhysicalDisturbanceFollowState";
import { PHYSICAL_DISTURBANCE_FORM_ZULU } from "./PHYSICAL_DISTURBANCE_FORM_ZULU";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { decomposePhysicalDisturbanceForm } from "./decomposePhysicalDisturbanceForm";
import { preparePhysicalDisturbanceFollowPiece } from "./preparePhysicalDisturbanceFollowPiece";
import { preparePhysicalDisturbanceFormShift } from "./preparePhysicalDisturbanceFormShift";
import { preparePhysicalDisturbanceFormValue } from "./preparePhysicalDisturbanceFormValue";
import { scaledPhysicalDisturbanceForm } from "./scaledPhysicalDisturbanceForm";
import { statePhysicalDisturbanceFollowAfter } from "./statePhysicalDisturbanceFollowAfter";

export function preparePhysicalDisturbanceFollowReference(
  reference: AutoMovieCorePhysicalDisturbanceForm.IReference,
  omega: number,
  hold: IPhysicalDisturbanceFollowHold | undefined,
): AutoMovieCorePhysicalDisturbanceFollow.IPreparedFollow {
  const forms: IPhysicalDisturbanceFollowForm[] = reference.map(
    (
      form: AutoMovieCorePhysicalDisturbanceForm.IForm,
    ): IPhysicalDisturbanceFollowForm => {
      const value: (t: number) => AutoMovieCorePhysicalIcpPlannerTools.IState =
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
  function at(t: number): AutoMovieCorePhysicalIcpPlannerTools.IState {
    return forms[Math.max(0, after(t) - 1)]!.value(t);
  }
  function follow(
    input: IPhysicalDisturbanceFollowState,
  ): AutoMovieCorePhysicalDisturbanceFollow.IFollowResult {
    const pieces: AutoMovieCorePhysicalDisturbanceFollow.IPreparedPiece[] = [];
    let t: number = input.start;
    let state: AutoMovieCorePhysicalDisturbanceForm.IState = {
      xi: input.xi,
      c: input.c,
    };
    for (let guard: number = 0; guard < 65536 && t < input.end; ++guard) {
      const following: number = after(t);
      const { form, value, shift, crossing }: IPhysicalDisturbanceFollowForm =
        forms[Math.max(0, following - 1)]!;
      const next: number | undefined = forms[following]?.form.start;
      const end: number = Math.min(input.end, next ?? Number.POSITIVE_INFINITY);
      const desired: AutoMovieCorePhysicalIcpPlannerTools.IState = value(t);
      const split: IPhysicalDisturbanceFollowSplitItem[] = decomposePhysicalDisturbanceForm(
        desired.velocity,
        addPhysicalDisturbanceForm(state.xi, desired.position, -1),
        omega,
      );
      const unconstrained: AutoMovieCorePhysicalIcpPlannerTools.IFloor = split.reduce(
        (
          sum: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
          term,
        ): AutoMovieCorePhysicalIcpPlannerTools.IFloor =>
          addPhysicalDisturbanceForm(sum, term.b, 1 + term.gain),
        addPhysicalDisturbanceForm(
          desired.position,
          desired.velocity,
          -1 / omega,
        ),
      );
      const local: AutoMovieCorePhysicalPlanarPolygon.IPoint = toPhysicalSupportSpanContactsLocal(
        unconstrained,
      );
      if (hold === undefined || hold.inside(local)) {
        const piece: AutoMovieCorePhysicalDisturbanceFollow.IPreparedPiece = preparePhysicalDisturbanceFollowPiece(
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
      const held: AutoMovieCorePhysicalIcpPlannerTools.IFloor = toPhysicalSupportSpanContactsWorld(
        hold.project(local),
      );
      const d: AutoMovieCorePhysicalIcpPlannerTools.IFloor = addPhysicalDisturbanceForm(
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
      const piece: AutoMovieCorePhysicalDisturbanceFollow.IPreparedPiece = preparePhysicalDisturbanceFollowPiece(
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
