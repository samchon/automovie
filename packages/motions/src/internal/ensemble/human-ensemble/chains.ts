import { AutoMovieEngineComposition } from "@automovie/engine";
import type { IAutoMovieMotionHumanEnsemble, IAutoMovieComposition } from "@automovie/interface";
import { AutoMovieMotionHumanChain } from "../../../chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import { stream as humanAttributeStream } from "../human-attribute/stream";
import { LAG as HUMAN_ENSEMBLE_LAG } from "./LAG";
import { RATE as INSTANCE_RATE } from "../../action-preparation/instance/RATE";
import { name as instanceName } from "../../action-preparation/instance/name";
import { prepare as instancePrepare } from "../../action-preparation/instance/prepare";

/*
 * A group of people as one subject: its members resolved from the group's
 * input, handed to a performance as performers and chains, and the seeded
 * choices an author makes over them.
 *
 * Nothing here writes motion: each member performs the vocabulary's actions the
 * author's `build` appends. Attributes shape how and when, never what: an
 * outcome such as five misfires is the author's count, and `pick` only chooses
 * which members it falls on. Every draw is keyed by the chain seed, the
 * ensemble, the member's index and the quantity, so adding a member leaves the
 * others' bodies, attributes and roles bit-identical; discipline replaces the
 * drawn proficiency on the axes `HUMAN_ATTRIBUTE_EFFECTS` names.
 */

/**
 * The members' chains in parallel, in index order: what `build` appends to
 * each fully performed member's empty chain. An instanced member performs the
 * `instance` law for `seconds` over its template, the lowest-index full
 * member of its block on the same body of the pool, lagging it by a whole
 * number of film frames drawn up to `LAG` seconds; templates come first in
 * the group, since an instance reads its template's placed path. Population
 * members are left out.
 * Parameter ensemble: The ensemble.
 * Parameter build: Appends a member's actions to its empty chain.
 * Parameter seconds: How long instanced members last; required when any member is
 * instanced.
 * Returns: The composition.
 * When an instanced member has no template, or no span
 * is given.
 */
export function chains(
  ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
  build: (
    member: IAutoMovieMotionHumanEnsemble.IMember,
    chain: AutoMovieMotionHumanChain,
  ) => AutoMovieMotionHumanChainCore,
  duration?: number,
): IAutoMovieComposition {
  const full: IAutoMovieMotionHumanEnsemble.IMember[] =
    ensemble.members.filter(
      (m: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
        m.detail === "full",
    );
  const instanced: IAutoMovieMotionHumanEnsemble.IMember[] =
    ensemble.members.filter(
      (m: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
        m.detail === "instanced",
    );
  return AutoMovieEngineComposition.parallel(
    ...full.map(
      (m: IAutoMovieMotionHumanEnsemble.IMember): IAutoMovieComposition =>
        build(m, AutoMovieMotionHumanChain.subject(m.subject)).node,
    ),
    ...instanced.map(
      (m: IAutoMovieMotionHumanEnsemble.IMember): IAutoMovieComposition => {
        const template: IAutoMovieMotionHumanEnsemble.IMember | undefined =
          full.find(
            (f: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
              f.pool === m.pool &&
              (f.slot?.block ?? 0) === (m.slot?.block ?? 0),
          );
        if (template === undefined || duration === undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "participant",
            performer: m.subject,
            axis: `${ensemble.input.id}.detail`,
            value: m.detail,
            reason:
              duration === undefined
                ? "an instanced member needs the span it lasts"
                : `no fully performed member of block ${m.slot?.block ?? 0} has ${m.subject}'s body`,
            fix: "give chains the span, and perform at least one member of each body and block in full",
          });
        const shift: number = Math.floor(
          humanAttributeStream(
            ensemble.input.seed,
            ensemble.input.id,
            m.index,
            "instance",
          ).float(0) *
            (Math.round(HUMAN_ENSEMBLE_LAG * INSTANCE_RATE) + 1),
        );
        return AutoMovieMotionHumanChain.subject(m.subject).play({
          name: instanceName,
          template: instancePrepare,
          reads: [template.subject],
          params: {
            of: template.subject,
            duration,
            shift,
          },
        }).node;
      },
    ),
  );
}
