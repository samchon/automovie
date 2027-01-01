import type { IAutoMovieStagingValue } from "@automovie/interface";

import { readExcavatorAngles } from "./readExcavatorAngles";

/** The hinges of the machine for a place of its teeth at scale 1, and its swing where it is stated. */
export function poseExcavator(radius: number, height: number, pitch: number, swing?: number): readonly IAutoMovieStagingValue[] {
  const { boom, stick, bucket }: ReturnType<typeof readExcavatorAngles> = readExcavatorAngles(radius, height, pitch);
  return [
    { of: "boom", axis: "boom", value: boom }, { of: "stick", axis: "stick", value: stick }, { of: "bucket", axis: "bucket", value: bucket },
    ...(swing === undefined ? [] : [{ of: "swing", axis: "swing", value: swing }]),
  ];
}
