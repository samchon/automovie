import type {
  IAutoMovieResolvedStaging,
  IAutoMovieRigCarrier,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import type { IWay } from "./IWay";
import { rigidFrameLink } from "./rigidFrameLink";

/** The greatest speed of a bank that the rig of the way's link allows, or `null` when it states none. */
export function rollLimit(
  staging: IAutoMovieResolvedStaging,
  { frame }: Pick<IWay, "frame">,
): IAutoMovieStagingOpponentLimit | null {
  const link = rigidFrameLink(frame);
  if (link === null) return null;
  const { id, rig } = staging.bodies[link.body]!;
  const number: number = rig.carriers.findIndex(
    (carrier) => carrier.link === link.link,
  );
  const stated: IAutoMovieRigCarrier | undefined = rig.rig.carriers?.[number];
  if (stated?.roll === undefined) return null;
  return {
    type: "limit",
    body: id,
    part: stated.link,
    field: "roll",
    limit: { value: stated.roll, unit: "deg/s" },
  };
}
