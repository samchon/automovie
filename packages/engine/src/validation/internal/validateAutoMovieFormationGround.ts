import type {
  IAutoMovieFormationSlotPlacement,
  IAutoMovieSampledFormationMotion,
  IAutoMovieShotContract,
  IAutoMovieValidateFormationGround,
} from "@automovie/interface";
import {
  IAutoMovieDiagnostic,
  IAutoMovieFormationMotion,
  IAutoMovieFormationSlotMotion,
  IAutoMovieSpace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEnginePopulationFormation } from "../../populationRuntime/AutoMovieEnginePopulationFormation";
import { engineDiagnostic } from "./engineDiagnostic";
import { formationGroundEscape } from "./formationGroundEscape";
import { formationGroundMembers } from "./formationGroundMembers";
import { formationGroundSampleTimes } from "./formationGroundSampleTimes";
import { formationSlotGroundSampleTimes } from "./formationSlotGroundSampleTimes";
import type { IFormationMemberPoint } from "./IFormationMemberPoint";
import type { IFormationGroundEscape } from "./IFormationGroundEscape";
import type { IFormationCarry } from "./IFormationCarry";

/**
 * Sample actual placed members against authored space coverage and height,
 * reporting the first void or sink per formation.
 */
export function validateAutoMovieFormationGround(
  contract: Pick<IAutoMovieShotContract, "id">,
  value: IAutoMovieValidateFormationGround.IValue,
): IAutoMovieDiagnostic[] {
  const space: IAutoMovieSpace | null | undefined = value.scene.space;
  if (space === undefined || space === null) return [];
  const cues: readonly IAutoMovieFormationMotion[] =
    value.formationMotions ?? [];
  const slotCues: readonly IAutoMovieFormationSlotMotion[] =
    value.formationSlotMotions ?? [];
  const diagnostics: IAutoMovieDiagnostic[] = [];
  for (const formation of value.formations) {
    const own: IAutoMovieFormationMotion[] = cues.filter(
      (cue: IAutoMovieFormationMotion): boolean =>
        cue.formation === formation.id,
    );
    const ownSlots: IAutoMovieFormationSlotMotion[] = slotCues.filter(
      (cue: IAutoMovieFormationSlotMotion): boolean =>
        cue.formation === formation.id,
    );
    // The outermost members, carried as points through the same transform the
    // runtime places them with, plus every member a cue singles out. The
    // outermost set is keyed by slot so a member that is both is measured once,
    // and measured with its own cue rather than without it.
    const members: Map<number, IFormationMemberPoint> = new Map(
      formationGroundMembers(formation).map(
        (member: IFormationMemberPoint): [number, IFormationMemberPoint] => [
          member.slot,
          member,
        ],
      ),
    );
    for (const cue of ownSlots)
      for (const slot of cue.slots) {
        if (members.has(slot) || slot < 0 || slot >= formation.count) continue;
        members.set(slot, {
          slot,
          point: AutoMovieEnginePopulationFormation.formationSlotPosition(formation, slot),
        });
      }
    // How far out the furthest measured member sits, which is what turns an
    // angle a cue sweeps into the metres that member travels.
    const radius: number = Math.max(
      0,
      ...[...members.values()].map((member: IFormationMemberPoint): number =>
        Math.hypot(
          member.point.x - formation.anchor.x,
          member.point.z - formation.anchor.z,
        ),
      ),
    );
    const times: number[] = [
      ...new Set([
        ...own.flatMap((cue: IAutoMovieFormationMotion): number[] =>
          formationGroundSampleTimes(
            cue,
            radius,
            // How far the furthest member this gate measures travels between
            // the two arrangements. Read off the members it walks rather than
            // bounded by the layouts' radii, so the sampling density is the
            // density of what is actually being asked.
            cue.layout === undefined
              ? 0
              : Math.max(
                  0,
                  ...[...members.values()].map(
                    (member: IFormationMemberPoint): number => {
                      const target: IAutoMovieVector3 = AutoMovieEnginePopulationFormation.formationSlotPosition(
                        formation,
                        member.slot,
                        { layout: cue.layout!, progress: 1 },
                      );
                      return Math.hypot(
                        target.x - member.point.x,
                        target.z - member.point.z,
                      );
                    },
                  ),
                ),
          ),
        ),
        ...ownSlots.flatMap(formationSlotGroundSampleTimes),
      ]),
    ].sort((left: number, right: number): number => left - right);
    // Where it was staged is measured only when the unit is ever there: with no
    // cue it never moves, and with a cue starting after zero it stands still
    // until then. A cue starting at zero means the unit begins somewhere its
    // design bounds never describe, and measuring those would refuse a shot for
    // a position it never holds.
    //
    // Asked of the earliest sampled time itself. A unit with no cue has none,
    // which is the same answer as a cue that starts later, and reading it once
    // spares a fallback for a `times` that cannot be empty when `own` is not:
    // a branch nothing can reach is a branch nothing can test.
    const first: number = times[0];
    const resting: boolean = first === undefined || first > 0;
    // Walked rather than collected, and stopped at the first escape. A cue is
    // sampled up to the cap, so gathering every member at every sampled time
    // before taking the first would measure a unit hundreds of times over to
    // report the moment it already found.
    let escape: IFormationGroundEscape | null = null;
    for (const time of [...(resting ? [null] : []), ...times]) {
      // The rest pass is its own loop rather than a branch inside the moving
      // one. At rest no cue of either kind has begun, so the member is exactly
      // where its design put it and is read as the designed point rather than
      // through an identity transform that would only round it -- and asking
      // the question here is what tells the sampler below that it has a time.
      if (time === null) {
        for (const member of members.values()) {
          const off: IFormationCarry | null = formationGroundEscape(
            space,
            member.point,
          );
          if (off === null) continue;
          escape = { time, place: member.point, ...off };
          break;
        }
        if (escape !== null) break;
        continue;
      }
      const motion: IAutoMovieSampledFormationMotion =
        AutoMovieEnginePopulationFormation.sampleFormationMotion(
          own,
          formation.id,
          time,
        );
      for (const member of members.values()) {
        // Re-read where the design puts this member when a cue is re-forming
        // the unit: the arrangement itself is moving, so the point the cached
        // sweep found is where the member stood before the re-form began. Read
        // once per member per sampled time, and only when a re-form is under
        // way -- a unit that keeps its arrangement pays nothing.
        const designed: IAutoMovieVector3 =
          motion.reform === null
            ? member.point
            : AutoMovieEnginePopulationFormation.formationSlotPosition(formation, member.slot, motion.reform);
        const placed: IAutoMovieFormationSlotPlacement = AutoMovieEnginePopulationFormation.placeFormationSlot({
          position: designed,
          facingDeg: formation.facingDeg,
          anchor: formation.anchor,
          baseFacingDeg: formation.facingDeg,
          unit: motion,
          member: AutoMovieEnginePopulationFormation.sampleFormationSlotMotion(
            ownSlots,
            formation.id,
            member.slot,
            time,
          ),
        });
        // A member the shot has taken out is standing nowhere, so no surface
        // has to carry it. Refusing a shot for a member nobody can see is the
        // false refusal this gate exists never to make.
        if (placed.present === false) continue;
        const off: IFormationCarry | null =
          formationGroundEscape(space, placed.position);
        if (off === null) continue;
        escape = { time, place: placed.position, ...off };
        break;
      }
      if (escape !== null) break;
    }
    if (escape === null) continue;
    diagnostics.push(
      engineDiagnostic(
        contract.id,
        `formation:${formation.id}`,
        // Reported to the millimetre and the millisecond. A sampled interior
        // time and a turned member are both long fractions, and a diagnostic an
        // author reads to find a place on a field gains nothing from the digits
        // below that. Only the reading is rounded; the comparison above is not.
        `must stand on the space this shot staged, but ${
          escape.time === null
            ? "a member of it stands at"
            : `at ${AutoMovieEngineMath.roundToThousandths(escape.time)}s its cue takes a member of it to`
        } (${AutoMovieEngineMath.roundToThousandths(escape.place.x)}, ${AutoMovieEngineMath.roundToThousandths(escape.place.z)}) ${
          escape.carried === null
            ? "where no walkable surface carries it"
            : `at ${AutoMovieEngineMath.roundToThousandths(escape.place.y)}m, below the ${AutoMovieEngineMath.roundToThousandths(escape.carried)}m the surface there stands at`
        }`,
      ),
    );
  }
  return diagnostics;
}
