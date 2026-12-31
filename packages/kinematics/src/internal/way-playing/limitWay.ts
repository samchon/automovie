import type {
  AutoMovieStagingUnit,
  IAutoMovieResolvedBody,
  IAutoMovieRigCarrier,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { ILegRead } from "../leg-solving/ILegRead";
import type { IPasses } from "../leg-solving/IPasses";
import type { clockWay } from "../schedule-setting/clockWay";
import type { rigWeights } from "../target-solving/rigWeights";
import type { IWay } from "./IWay";
import { limitTrack } from "./limitTrack";
import { rigidFrameLink } from "./rigidFrameLink";
import { wayTracks } from "./wayTracks";

/**
 * List everything that moves along a way, each with the limits of the rig on it.
 *
 * The place comes first, because the limits of a pace count for it. A link that other
 * parts bear brings its own limits. A frame behind joints is held back by them, so where
 * the way shall be as fast as they let it, each joint follows as one more curve.
 */
export function limitWay(props: ILegRead & {
  readonly passes: IPasses;
  readonly way: IWay;
  readonly before: readonly IWay[];
  readonly laid: AutoMovieKinematicsPathLaying.ILaid;
  readonly momentOrder?: () => clockWay.IMomentOrder;
  readonly costs?: typeof rigWeights;
}): IAutoMovieStagingResult<Pick<IWay, "along" | "joints">> {
  const { staging, way, laid } = props;
  const tracks: AutoMovieKinematicsPathTiming.ITrack[] = [
    limitTrack(laid.place, {}, null),
  ];
  const link = rigidFrameLink(way.frame);
  if (link === null) return { success: true, value: { along: tracks } };

  const body: IAutoMovieResolvedBody = staging.bodies[link.body]!;
  const add = (
    curve: IAutoMovieStagedCurve | null,
    part: string,
    field: keyof IAutoMovieRigCarrier,
    kind: "speed" | "acceleration" | "braking",
    value: number | undefined,
    unit: AutoMovieStagingUnit,
  ): void => {
    if (curve === null || value === undefined) return;
    tracks.push(
      limitTrack(
        curve,
        { [kind]: value },
        { type: "limit", body: body.id, part, field, limit: { value, unit } },
      ),
    );
  };
  body.rig.carriers.forEach((carrier, number): void => {
    if (carrier.link !== link.link) return;
    const stated: IAutoMovieRigCarrier = body.rig.rig.carriers![number]!;
    add(laid.place, stated.link, "speed", "speed", stated.speed, "m/s");
    add(
      laid.place,
      stated.link,
      "acceleration",
      "acceleration",
      stated.acceleration,
      "m/s2",
    );
    add(laid.place, stated.link, "braking", "braking", stated.braking, "m/s2");
    add(laid.attitude, stated.link, "turn", "speed", stated.turn, "deg/s");
    add(
      laid.attitude,
      stated.link,
      "turnAcceleration",
      "acceleration",
      stated.turnAcceleration,
      "deg/s2",
    );
  });

  if (way.path.pace.type !== "fastest" || link.link === 0)
    return { success: true, value: { along: tracks } };
  const joints: ReturnType<typeof wayTracks> = wayTracks({
    ...props,
    body: link.body,
    momentOrder: props.momentOrder?.(),
  });
  return joints.success
    ? {
        success: true,
        value: { ...joints.value, along: [...tracks, ...joints.value.along] },
      }
    : joints;
}
