import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanForceResponse,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolveBalanceOutcome,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanForce } from "../../authoring/AutoMovieMotionHumanForce";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A partner's response to a pull through grips, the outcomes of `perturb` a
 * sustained force decides: `resist`, `yield` and `thrown`, each the force
 * owner's answer (`AutoMovieMotionHumanForce.respond`, `pivot`) over a stand.
 *
 * The pull is the sustained forces on the performer open at the action's
 * start, or the first to open within the action, answered from its onset, the
 * body standing until then, as a pull through grips begins only once they close
 * (the grip, kumikata, comes before kuzushi, tsukuri and kake: Kano, Kodokan
 * Judo, Kodansha 1986).
 *
 * - **resist**: the counter-lean, held until the pull ends, at least until it
 *   is full (`braced`).
 * - **yield**: the draw along the pull until the base breaks (`kuzushi`, the
 *   plan's end).
 * - **thrown**: the draw to `kuzushi`, then the turn over the thrower's fulcrum
 *   (`fulcrum`, a region of `partner`) and the flight to `land`, where the
 *   composition cuts into the fall or the breakfall.
 */
export namespace HumanForceResponse {
  /*
   * Plan the response.
   * Parameter context: The action's context, `perturb`'s.
   * Parameter chosen: The author's outcome.
   * Parameter outcome: The engine's balance outcome of the impulses at the
   * start, which `perturb` computed.
   * Returns: The plan.
   * A `parameter` refusal on `outcome` when an impulse at the start already
   * fells the body that is asked to resist, and the force owner's refusals; a
   * `participant` refusal on `fulcrum` for a throw with no thrower or fulcrum.
   */
  export function prepare(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanForceResponse.IParams>,
    chosen: IAutoMovieMotionHumanForceResponse.Outcome,
    outcome: IAutoMovieResolveBalanceOutcome.IOutcome,
  ): IAutoMovieMotionHumanPrepared {
    // An impulse at the start that already fells the body leaves nothing to
    // resist the pull with.
    if (chosen === "resist" && outcome.outcome === "fall")
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "outcome",
        value: chosen,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: outcome.bounds.step,
          unit: "N s",
        },
        reason:
          "an impulse at the start fells the body, which cannot then resist the pull",
        fix: "give a smaller impulse, or let the body fall",
      });
    const pivot: IAutoMovieMotionHumanForce.IFulcrum | undefined =
      chosen === "thrown" ? fulcrum(context) : undefined;
    const read: IAutoMovieMotionHumanForce.IResponse =
      AutoMovieMotionHumanForce.response(context, {
        start: 0,
        outcome: chosen === "resist" ? "resist" : "drawn",
        ...(pivot === undefined ? {} : { pivot }),
      });

    // The answer's phases: the pull's own instants.
    const answer: number =
      chosen === "resist" ? Math.max(read.ends, read.braced) : read.broken;
    const phases: IAutoMovieMotionHumanPhases<ResponseInstant> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "answer", length: answer, fixed: true },
          ...(pivot === undefined
            ? []
            : [
                {
                  name: "throw" as const,
                  length: read.land! - read.broken,
                  fixed: true,
                },
              ]),
        ],
      });
    const parts: IAutoMovieMotionHumanPreparedPart[] = [
      AutoMovieMotionHumanForce.respond(context, {
        phases,
        start: "start",
        end: pivot === undefined ? "end" : "throw",
        outcome: chosen === "resist" ? "resist" : "drawn",
      }),
      ...(pivot === undefined
        ? []
        : [
            AutoMovieMotionHumanForce.pivot(context, {
              phases,
              start: "start",
              ...pivot,
            }),
          ]),
    ];
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.stand(context, { phases }),
      parts,
    });
  }

  /*
   * The thrower and its fulcrum a throw names; refused when either is absent.
   */
  function fulcrum(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanForceResponse.IParams>,
  ): IAutoMovieMotionHumanForce.IFulcrum {
    const by: string | undefined = context.params.partner;
    const region = context.params.fulcrum;
    if (by === undefined || region === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "fulcrum",
        value: region ?? null,
        reason:
          "a throw turns the body over the thrower's fulcrum, and no thrower and fulcrum region are named",
        fix: "name the thrower (partner) and the region of theirs the body turns over (fulcrum)",
      });
    return {
      by,
      fulcrum: region,
      ...(context.params.on === undefined ? {} : { on: context.params.on }),
    };
  }
}

/*
 * The response's instants.
 */
type ResponseInstant = "start" | "answer" | "throw" | "end";
