import type { IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { prepareHumanTrunkRegion } from "../../trunk-pose/prepareHumanTrunkRegion";
import { prepareExerciseKeyFrom } from "../../exercise-keys/prepareExerciseKeyFrom";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import { STRUGGLE } from "./STRUGGLE";
import { SINK } from "./SINK";
import { prepareKey as aquaticPosturePrepareKey } from "../../aquatic-support/aquatic-posture/prepareKey";
import { blend as aquaticPostureBlend } from "../../aquatic-support/aquatic-posture/blend";
import { PRESS } from "./PRESS";
import { translate as aquaticPostureTranslate } from "../../aquatic-support/aquatic-posture/translate";
import { BAND as AQUATIC_DISTRESS_BAND } from "./BAND";
import { UNDER } from "./UNDER";

/**
 * Stages upright aquatic distress and submersion.
 *
 * The lateral arm press and unsupported legs follow the behavior described by
 * Pia (1974), as summarized by Vittone and Pia in "It Doesn't Look Like They're
 * Drowning", US Coast Guard On Scene, Fall 2006. The press cycle and descent
 * timing are staging estimates.
 */

/**
 * Stage an upright distress press followed by submersion.
 *
 * The root stays at the entered horizontal position. The mouth bobs at the
 * water plane while both arms press laterally. The press lasts 20 to 60
 * seconds and defaults to 30. Submersion then lowers the body over two
 * seconds.
 *
 * @param context Entered body and posture, with an optional press duration.
 * @param water World height of the water plane in metres.
 * @returns The elapsed-time posture, opening `distress` and `relax` cues, the
 *   `submerge` cue at the end of the press, and the final `under` cue.
 * @throws {AutoMovieMotionHumanRefusal} For a press duration outside 20 to 60
 *   seconds.
 */
export function plan(
  context: AquaticPostureContext,
  water: number,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params } = context;
  const struggle: number = params.duration ?? STRUGGLE;
  AutoMovieMotionHumanRefusal.Bound.within("seconds", struggle, 20, 60);
  const end: number = struggle + SINK;
  const keyed: ReturnType<typeof aquaticPosturePrepareKey> =
    aquaticPosturePrepareKey(entry.posture);
  const from: ReturnType<typeof prepareExerciseKeyFrom> =
    prepareExerciseKeyFrom(body);
  function key(raise: number): IAutoMovieMotionHumanPosture {
    return keyed(
      from(
        { neck: 25 },
        { hip: 15, knee: 30, shoulder: 0, raise, elbow: 10 },
      ),
    );
  }
  const high: IAutoMovieMotionHumanPosture = key(85);
  const press: ReturnType<typeof aquaticPostureBlend> = aquaticPostureBlend(
    body,
    high,
    key(55),
  );
  const mouth: number =
    prepareHumanTrunkRegion({
      body,
      region: "mouth",
    })(high).point.y - high.root.y;
  const mouthHeight: number = water - mouth;
  return {
    end,
    contacts: [],
    events: [
      // A rescuer may take the swimmer at any point of the struggle.
      { name: "relax", time: 0 },
      { name: "distress", time: 0 },
      { name: "submerge", time: struggle },
      { name: "under", time: end },
    ],
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      t = Math.max(0, Math.min(end, t));
      const cycle: number = (t / PRESS) % 1;
      const down: number = Math.sin(Math.PI * cycle) ** 2;
      const shaped: IAutoMovieMotionHumanPosture = press(down);
      const sink: number = Math.max(0, (t - struggle) / SINK);
      return aquaticPostureTranslate(shaped, {
        ...entry.posture.root,
        y:
          mouthHeight +
          AQUATIC_DISTRESS_BAND * Math.cos(2 * Math.PI * cycle) -
          UNDER * Math.min(1, sink),
      });
    },
  };
}
