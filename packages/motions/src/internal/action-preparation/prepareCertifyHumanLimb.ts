import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import {
  prepareAssembleHumanPosture,
} from "../../posture/internal/prepareAssembleHumanPosture";
import { HUMAN_KEY_FINEST } from "./HUMAN_KEY_FINEST";
import type { IHumanClearance } from "../../compose/prepared/IHumanClearance";
import type { IHumanLimbCertificate } from "./IHumanLimbCertificate";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { prepareMeasureHumanClearance } from "./prepareMeasureHumanClearance";
import { prepareUnresolvedHumanSpanTravel } from "../prepared-motion-travel/prepareUnresolvedHumanSpanTravel";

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
export function prepareCertifyHumanLimb(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanLimbCertificate,
): (
  track: IAutoMovieMotionHumanPreparedLimb,
) => (start: number, end: number) => number | undefined {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const under: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  const inputs: readonly IAutoMovieMotionHumanPreparedInput[] =
    props.input === undefined ? [] : [props.input];
  const clearance: IHumanClearance = prepareMeasureHumanClearance(
    body,
    props.limb,
    props.touches,
  );
  return (
    track: IAutoMovieMotionHumanPreparedLimb,
  ): ((start: number, end: number) => number | undefined) => {
    const beneath: readonly IAutoMovieMotionHumanPreparedPart[] = [
      ...under,
      prepareHumanPart({ tracks: [track], inputs }),
    ];
    const unresolved: ReturnType<typeof prepareUnresolvedHumanSpanTravel> =
      prepareUnresolvedHumanSpanTravel(
        body,
        clearance,
        props.speeds,
        joinHumanParts(beneath).tracks,
      );
    const read: (t: number) => IAutoMovieMotionHumanPosture =
      prepareHumanBeneath({ ...context, beneath });
    return (start: number, end: number): number | undefined => {
      let t: number = start;
      while (t < end) {
        const posture: IAutoMovieMotionHumanPosture = read(t);
        const rooms: readonly number[] = clearance.rooms(
          assemble(posture).pose,
        );
        let next: number = end;
        while (unresolved({ posture, start: t, end: next }, rooms) !== null) {
          next = t + (next - t) / 2;
          if (next - t < HUMAN_KEY_FINEST) return t;
        }
        t = next;
      }
      return undefined;
    };
  };
}
