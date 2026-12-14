import type { AutoMovieSkinJoint } from "@automovie/interface";

import { HUMAN_BODY_WEIGHTS_HM08 } from "./HUMAN_BODY_WEIGHTS_HM08";

/**
 * Select the palette columns replaced by the independent body transfer.
 * The destination keeps its own head mask, including the neck transition.
 */
export function humanBodyTransferColumns(
  palette: readonly AutoMovieSkinJoint[],
): boolean[] {
  const body: Set<AutoMovieSkinJoint> = new Set<AutoMovieSkinJoint>(
    HUMAN_BODY_WEIGHTS_HM08.palette,
  );
  body.delete("head");
  for (const side of ["left", "right"] as const)
    for (const segment of ["UpperArm", "LowerArm", "UpperLeg"] as const)
      body.add(`${side}${segment}Twist`);
  return palette.map((bone: AutoMovieSkinJoint): boolean => body.has(bone));
}
