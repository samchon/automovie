import type { IAutoMovieMotionHumanGrapple, AutoMovieHumanSide, AutoMovieHumanoidRegion } from "@automovie/interface";

import { is as grappleSumoIs } from "../grapple-sumo/is";
import { regions as grappleSumoRegions } from "../grapple-sumo/regions";
import type { IRow as IGrappleStancesRow } from "./IRow";
import { rows as grappleStancesRows } from "./rows";
import { regions as clinchRegions } from "../../../phase-clock/clinch/regions";

/**
 * Resolve visible reach sites relative to the partner.
 */
export function regions(
  kind: IAutoMovieMotionHumanGrapple.Kind,
  side: AutoMovieHumanSide,
): Readonly<Partial<Record<AutoMovieHumanSide, AutoMovieHumanoidRegion>>> {
  if (grappleSumoIs(kind)) return grappleSumoRegions(kind);
  const grip: IGrappleStancesRow["grip"] = grappleStancesRows[kind].grip;
  switch (grip) {
    case "collarSleeve": {
      const paired: ReturnType<typeof clinchRegions> = clinchRegions(
        "collarSleeve",
        side,
      );
      return { left: paired.left.region, right: paired.right.region };
    }
    case "oneLeg":
      return side === "right"
        ? { right: "thighFrontLeft" }
        : { left: "thighFrontRight" };
    case "bothLegs":
      return { left: "thighFrontRight", right: "thighFrontLeft" };
    case "shoulders":
      return { left: "shoulderRight", right: "shoulderLeft" };
    case "mat":
      return side === "right"
        ? { left: "shoulderRight" }
        : { right: "shoulderLeft" };
  }
}
