import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { AutoMovieArchetypeEquineEncounterCue } from "../../animals/AutoMovieArchetypeEquineEncounterCue";
import { layerEquineExpressionArchetype } from "../equine-body-placement/layerEquineExpressionArchetype";
import type { AutoMovieArchetypeEquineExpressionCue } from "../../animals/AutoMovieArchetypeEquineExpressionCue";
import { afterEquineStanceArchetype } from "../equine-footing/afterEquineStanceArchetype";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";

import { EQUINE_ENCOUNTER_RESPONSE } from "./EQUINE_ENCOUNTER_RESPONSE";
import type { EquineEncounterPair } from "./EquineEncounterPair";
import { bittenEquineEncounter } from "./bittenEquineEncounter";
import { centerEquineEncounter } from "./centerEquineEncounter";
import { hoofEquineEncounter } from "./hoofEquineEncounter";
import { retreatedEquineEncounter } from "./retreatedEquineEncounter";

/** Stage an encounter. */
export function stageEquineEncounterArchetype<Id extends string, D extends string>(
  animals: EquineEncounterPair<AutoMovieArchetype<Id, D>>,
  horses: EquineEncounterPair<AutoMovieArchetypeEquineEncounterCue.IHorse<Id, D>>,
  acts: readonly AutoMovieArchetypeEquineEncounterCue.Act[],
): EquineEncounterPair<AutoMovieArchetypeRide.IRide<Id, D>> {
  const halts: EquineEncounterPair<AutoMovieArchetypeRide.ISample<Id, D>> = [
    horses[0].ride.at(horses[0].ride.duration),
    horses[1].ride.at(horses[1].ride.duration),
  ];
  function stanceOf(horse: 0 | 1): AutoMovieArchetypeRide.IRide<Id, D> {
    const me: AutoMovieArchetypeRide.ISample<Id, D> = halts[horse];
    const other: AutoMovieArchetypeRide.ISample<Id, D> =
      halts[horse === 0 ? 1 : 0];
    const rows: AutoMovieArchetypeEquineStanceCue.Cue[] = [];
    for (const act of acts) {
      if (act.horse !== horse) continue;
      if (act.kind === "strike") {
        rows.push({
          kind: "strike",
          side: act.side,
          from: act.from,
          entry: act.entry,
          hold: act.hold,
          exit: act.exit,
          ...hoofEquineEncounter(me, other, act.region, `${act.side}Fore`),
        });
      } else if (act.kind === "kick")
        rows.push({
          kind: "kick",
          from: act.from,
          entry: act.entry,
          hold: act.hold,
          exit: act.exit,
          hooves: {
            left: hoofEquineEncounter(me, other, act.region, "leftHind"),
            right: hoofEquineEncounter(me, other, act.region, "rightHind"),
          },
        });
    }
    return afterEquineStanceArchetype(
      animals[horse],
      horses[horse].ride,
      rows,
    );
  }
  const stances: EquineEncounterPair<AutoMovieArchetypeRide.IRide<Id, D>> = [
    stanceOf(0),
    stanceOf(1),
  ];
  // Both the aimed point and the obstacles read the other's visible base.
  // Keep the expression layers outside this pair so their reads stay acyclic.
  const placed: EquineEncounterPair<AutoMovieArchetypeRide.IRide<Id, D>> = [
    retreatedEquineEncounter(stances[0], horses[0].retreat),
    retreatedEquineEncounter(stances[1], horses[1].retreat),
  ];
  function stagedOf(horse: 0 | 1): AutoMovieArchetypeRide.IRide<Id, D> {
    const other: AutoMovieArchetypeRide.IRide<Id, D> =
      placed[horse === 0 ? 1 : 0];
    function head(t: number): IAutoMovieVector3 {
      return centerEquineEncounter(other.at(t), "head");
    }
    const cues: AutoMovieArchetypeEquineExpressionCue.Cue[] = [];
    function face(
      window: AutoMovieArchetypeEquineExpressionCue.IWindow,
    ): void {
      cues.push({ kind: "ear", side: "left", carriage: "pinned", ...window });
      cues.push({
        kind: "ear",
        side: "right",
        carriage: "pinned",
        ...window,
      });
      cues.push({
        kind: "attend",
        target: { kind: "track", at: head },
        ...window,
      });
    }
    for (const act of acts) {
      if (act.horse === horse && act.kind === "threat")
        face({ from: act.from, to: act.to, ease: act.ease });
      else if (act.horse === horse && act.kind === "bite") {
        const biter: AutoMovieArchetypeRide.ISample<Id, D> = halts[horse];
        cues.push({
          kind: "reach",
          act: "bite",
          gap: 0,
          from: act.from,
          to: act.to,
          ease: act.ease,
          target: {
            kind: "track",
            at: (t: number): IAutoMovieVector3 =>
              bittenEquineEncounter(biter, other.at(t), act.region),
          },
          around: {
            at: (t: number): AutoMovieArchetypeRide.IPose<Id, D> =>
              other.at(t),
          },
        });
      } else if (act.horse !== horse) {
        if (act.kind === "threat") continue;
        // The response follows the act's end, so the struck region holds still while it is touched and the attacker's limbs are down.
        const contact: number =
          act.kind === "bite"
            ? act.to
            : act.from + act.entry + act.hold + act.exit;
        face({
          from: contact,
          to: contact + EQUINE_ENCOUNTER_RESPONSE.duration,
          ease: EQUINE_ENCOUNTER_RESPONSE.ease,
        });
      }
    }
    const expressed: AutoMovieArchetypeRide.IRide<Id, D> =
      layerEquineExpressionArchetype(
        animals[horse],
        stances[horse],
        cues,
      );
    return retreatedEquineEncounter(expressed, horses[horse].retreat);
  }
  return [stagedOf(0), stagedOf(1)];
}
