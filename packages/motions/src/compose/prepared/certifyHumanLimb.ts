import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import { assembleHumanPosture } from "../../posture/internal/assembleHumanPosture";
import { HUMAN_KEY_FINEST } from "./HUMAN_KEY_FINEST";
import type { IHumanClearance } from "./IHumanClearance";
import type { IHumanLimbCertificate } from "./IHumanLimbCertificate";
import { clearsHumanSpan } from "./clearsHumanSpan";
import { joinHumanParts } from "./joinHumanParts";
import { measureHumanClearance } from "./measureHumanClearance";
import { prepareHumanPart } from "./prepareHumanPart";

/*
 * The first second a limb track is not certified clear of its own body over the
 * parts beneath, or none when the whole span is. It is clear over a step while
 * the bound on both parts' travel stays below the room read at its start, so
 * nothing between is read; a step that fails is halved, and one as narrow as a
 * key's finest span that still fails is the second returned.
 *
 * Ported from fcl's conservative advancement (ae86ecde,
 * `include/fcl/narrowphase/detail/conservative_advancement_func_matrix-inl.h`,
 * BSD-3) with the halving of controlled conservative advancement (Tang, Kim and
 * Manocha 2009).
 */
export function certifyHumanLimb(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanLimbCertificate,
): number | undefined {
  const beneath: readonly IAutoMovieMotionHumanPreparedPart[] = [
    ...(context.beneath ?? []),
    prepareHumanPart({
      tracks: [props.track],
      inputs: props.input === undefined ? [] : [props.input],
    }),
  ];
  const tracks: IAutoMovieMotionHumanPreparedPart["tracks"] =
    joinHumanParts(beneath).tracks;
  const under: (seconds: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath({ ...context, beneath });
  let seconds: number = props.from;
  while (seconds < props.to) {
    const posture: IAutoMovieMotionHumanPosture = under(seconds);
    const rooms: readonly IHumanClearance[] = measureHumanClearance(
      context.body,
      assembleHumanPosture(context.body, posture).pose,
      props.track.limb,
      props.touches,
    );
    let next: number = props.to;
    while (
      !clearsHumanSpan(
        {
          body: context.body,
          tracks,
          speeds: props.speeds,
          posture,
          from: seconds,
          to: next,
        },
        rooms,
      )
    ) {
      next = seconds + (next - seconds) / 2;
      if (next - seconds < HUMAN_KEY_FINEST) return seconds;
    }
    seconds = next;
  }
  return undefined;
}
