import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanForceExchangeSite } from "./humanForceExchangeSite";
import { humanForceExchangeStance } from "./humanForceExchangeStance";

/*
 * A throw's entry (tsukuri): how far the thrower's root moves so its
 * fulcrum region stands across the floor at the partner's region and down
 * at the partner's centre of mass, as the thrower's hips go below the
 * thrown body's in a hip or shoulder throw (Kano, Kodokan Judo, 1986). The
 * partner is read where the performance places it at the film second, the
 * fulcrum on the thrower's posture. The root only goes down: a fulcrum
 * already below the partner's centre is not raised.
 */
export function humanForceExchangeEntry(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    posture: IAutoMovieMotionHumanPosture;
    seconds: number;
    partner: string;
    fulcrum: AutoMovieHumanoidRegion;
    on: AutoMovieHumanoidRegion;
  },
): IAutoMovieVector3 {
  const reader: IAutoMovieMotionHumanPerformerReader = context.performer(
    props.partner,
  );
  const theirs: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    reader.bones(props.seconds);
  const region: IAutoMovieVector3 = humanForceExchangeSite(reader.body, theirs, {
    type: "region",
    region: props.on,
  });
  const centre: IAutoMovieVector3 = humanForceExchangeStance(reader.body, theirs).centre;
  const fulcrum: IAutoMovieVector3 = humanForceExchangeSite(
    context.body,
    poseBones(
      context.body,
      resolveHumanPosture(context.body, props.posture).pose,
    ),
    { type: "region", region: props.fulcrum },
  );
  return {
    x: region.x - fulcrum.x,
    y: Math.min(0, centre.y - fulcrum.y),
    z: region.z - fulcrum.z,
  };
}
