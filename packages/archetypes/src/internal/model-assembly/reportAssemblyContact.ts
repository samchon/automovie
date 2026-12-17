import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAssemblyContactEvidence } from "./IAssemblyContactEvidence";
import type { IAssemblyContactMeasurement } from "./IAssemblyContactMeasurement";
import type { IAssemblyContactRelation } from "./IAssemblyContactRelation";

/** Return owned witnesses in declaration order, including for reverse requests. */
export function reportAssemblyContact(
  relation: IAssemblyContactRelation,
  evidence: IAssemblyContactEvidence,
  reversed: boolean,
  proxies: string[],
): IAssemblyContactMeasurement {
  const { contact, gap, features, resolution } = evidence;
  const { distance, normal, pointA, pointB } = contact;
  const margin: number = relation.type === "join"
    ? distance + relation.inset
    : distance - relation.minimum;
  const ambiguous: boolean = (distance !== 0 &&
    Math.abs(distance) <= resolution) ||
    (margin !== 0 && Math.abs(margin) <= resolution);
  function copy(p: IAutoMovieVector3): IAutoMovieVector3 {
    return { ...p };
  }
  return {
    relation,
    status: "measured",
    resolution,
    verdict: ambiguous
      ? "ambiguous"
      : relation.type === "join"
        ? distance > 0
          ? "missing"
          : distance < -relation.inset
            ? "overlap"
            : "join"
        : distance < 0
          ? "overlap"
          : distance < relation.minimum
            ? "shortfall"
            : "clear",
    candidate: gap <= (relation.type === "join" ? 0 : relation.minimum),
    contact: {
      distance,
      normal: reversed
        ? { x: -normal.x, y: -normal.y, z: -normal.z }
        : copy(normal),
      pointA: copy(reversed ? pointB : pointA),
      pointB: copy(reversed ? pointA : pointB),
    },
    features: [
      features[reversed ? 1 : 0].map(copy),
      features[reversed ? 0 : 1].map(copy),
    ],
    proxies,
  };
}
