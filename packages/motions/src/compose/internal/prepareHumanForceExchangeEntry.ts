import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareHumanForceExchangeSite } from "../../internal/force-exchange/prepareHumanForceExchangeSite";
import { prepareHumanForceExchangeStance } from "../../internal/force-exchange/prepareHumanForceExchangeStance";

/*
 * A throw's entry (tsukuri): how far the thrower's root moves so its
 * fulcrum region stands across the floor at the partner's region and down
 * at the partner's centre of mass, as the thrower's hips go below the
 * thrown body's in a hip or shoulder throw (Kano, Kodokan Judo, 1986). The
 * partner is read where the performance places it at the film second, the
 * fulcrum on the thrower's posture. The root only goes down: a fulcrum
 * already below the partner's centre is not raised.
 */
export function prepareHumanForceExchangeEntry(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    partner: string;
    fulcrum: AutoMovieHumanoidRegion;
    on: AutoMovieHumanoidRegion;
  },
): (posture: IAutoMovieMotionHumanPosture, t: number) => IAutoMovieVector3 {
  const reader: IAutoMovieMotionHumanPerformerReader = context.performer(
    props.partner,
  );
  const regionOn: ReturnType<typeof prepareHumanForceExchangeSite> =
    prepareHumanForceExchangeSite(reader.body, {
      type: "region",
      region: props.on,
    });
  const stance: ReturnType<typeof prepareHumanForceExchangeStance> =
    prepareHumanForceExchangeStance(reader.body);
  const fulcrumOn: ReturnType<typeof prepareHumanForceExchangeSite> =
    prepareHumanForceExchangeSite(context.body, {
      type: "region",
      region: props.fulcrum,
    });
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
  );
  const partner: (t: number) => IAutoMovieResolvedBones = reader.prepareBones();
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieVector3 => {
    const theirs: IAutoMovieResolvedBones = partner(t);
    const region: IAutoMovieVector3 = regionOn(theirs);
    const centre: IAutoMovieVector3 = stance(theirs).centre;
    const fulcrum: IAutoMovieVector3 = fulcrumOn(read(resolve(posture).pose));
    return {
      x: region.x - fulcrum.x,
      y: Math.min(0, centre.y - fulcrum.y),
      z: region.z - fulcrum.z,
    };
  };
}
