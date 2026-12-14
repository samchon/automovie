import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieInteractionEvent,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanPerformanceInstant } from "../../performance-layers/readHumanPerformanceInstant";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { readHumanBlastImpulse } from "../readHumanBlastImpulse";
import type { IPersonResult } from "./IPersonResult";
import type { ITargetReaders } from "./ITargetReaders";

/**
 * The blasts' hits.
 */
export function blasts(
  self: IHumanPerformanceState,
  targets: ITargetReaders,
): IAutoMovieInteractionEvent[] {
  const out: IAutoMovieInteractionEvent[] = [];
  for (const blast of self.blasts) {
    const instant = readHumanPerformanceInstant(self, blast.time);
    if (!instant.success) {
      for (const finding of instant.errors)
        self.diagnostics?.push({
          ...finding,
          location: { ...finding.location, point: blast.point },
        });
      continue;
    }
    const t: number = instant.value;
    for (const { performer } of self.people) {
      const { subject } = performer;
      const struck: IPersonResult = targets.nearest(
        subject,
        t,
        blast.point,
        blast.point,
      );
      if (struck.distance > blast.radius) continue;
      const away: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        struck.point,
        blast.point,
      );
      const reach: number = AutoMovieCoreVector3.length(away);
      const along: IAutoMovieVector3 =
        reach > 0
          ? AutoMovieCoreVector3.scale(away, 1 / reach)
          : struck.normal;
      out.push({
        id: `blast:${blast.id}:${subject}`,
        kind: "hit",
        source: "impactOutput",
        time: t,
        actor: null,
        target: subject,
        object: blast.id,
        point: struck.point,
        actionIndex: null,
        reaction: null,
        bone: struck.bone,
        region: struck.region,
        normal: struck.normal,
        impulse: AutoMovieCoreVector3.scale(
          along,
          readHumanBlastImpulse(blast, reach),
        ),
      });
    }
  }
  return out;
}
