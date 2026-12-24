import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGaitFooting } from "./IGaitFooting";
import { readLeadFoot } from "./readLeadFoot";

/**
 * Read the level direction from the rear ankle to the lead one.
 *
 * @param props.heading Degrees the body faces, the answer of a level stance.
 * @param props.ankle The ankle from the sole's middle in the sole's frame.
 * @returns Degrees about +Y from +Z, or `null` when a foot has no place.
 */
export function readStanceHeading(props: {
  footing: IGaitFooting;
  heading: number;
  ankle: IAutoMovieVector3;
}): number | null {
  const { footing: { left, right }, heading, ankle } = props;
  if (!left.place || !right.place) return null;
  const lead: AutoMovieHumanSide | "level" | null = readLeadFoot(props);
  if (lead === "level") return heading;
  const line: IAutoMovieVector3 = V.subtract(
    Rigid.preparePoint(left.place)(ankle),
    Rigid.preparePoint(right.place)(ankle),
  );
  return V.heading(lead === "left" ? line : V.scale(line, -1));
}
