import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeEquineEncounterCue } from "../../animals/AutoMovieArchetypeEquineEncounterCue";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { UP } from "../world-axes/UP";
import { EQUINE_ENCOUNTER_REFINE } from "./EQUINE_ENCOUNTER_REFINE";
import type { IEquineEncounterBar } from "./IEquineEncounterBar";
import { barEquineEncounter } from "./barEquineEncounter";
import { surfaceEquineEncounter } from "./surfaceEquineEncounter";

/**
 * Where a bite's muzzle goes on a region so the head meets the surface
 * end-on.
 *
 * The reach (`EquineHeadReach`) puts the poll on the upper intersection of
 * the neck's circle about its root and the muzzle's about the target, in the
 * vertical plane through them. The target is the region's surface point
 * facing that poll at the foot of its perpendicular onto the bar, so the head
 * runs from the poll along the surface's inward normal. Each depends on the
 * other, so the pair is refined from the halted poll by
 * `EQUINE_ENCOUNTER_REFINE` closed-form passes.
 */
export function bittenEquineEncounter<Id extends string, D extends string>(
  biter: AutoMovieArchetypeRide.ISample<Id, D>,
  other: AutoMovieArchetypeRide.ISample<Id, D>,
  region: AutoMovieArchetypeEquineEncounterCue.Region,
): IAutoMovieVector3 {
  const neck: IEquineEncounterBar = barEquineEncounter(biter.archetype, "neck");
  const head: IEquineEncounterBar = barEquineEncounter(biter.archetype, "head");
  const root: IAutoMovieVector3 = AutoMovieArchetypeFrame.point(
    biter.placement,
    neck.from,
  );
  const link: number = AutoMovieEngineVector3.distance(neck.from, neck.to);
  const muzzle: number =
    AutoMovieEngineVector3.distance(head.from, head.to) +
    head.section.halfDepth;
  let poll: IAutoMovieVector3 = AutoMovieArchetypeFrame.point(
    biter.placement,
    head.from,
  );
  let target: IAutoMovieVector3 = poll;
  for (let pass: number = 0; pass < EQUINE_ENCOUNTER_REFINE; pass++) {
    target = surfaceEquineEncounter(other, region, poll, true).point;
    const span: number = AutoMovieEngineVector3.distance(root, target);
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(target, root),
      1 / span,
    );
    const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.addScaled(UP, along, -along.y),
    );
    const x: number =
      (link * link - muzzle * muzzle + span * span) / (2 * span);
    poll = AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.addScaled(root, along, x),
      up,
      Math.sqrt(Math.max(0, link * link - x * x)),
    );
  }
  return target;
}
