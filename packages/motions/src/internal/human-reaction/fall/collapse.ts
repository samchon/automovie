import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCollapse,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../../authoring/AutoMovieMotionHumanAuthoring";
import {
  AutoMovieMotionHumanBase,
} from "../../../authoring/AutoMovieMotionHumanBase";
import {
  AutoMovieMotionHumanCut,
} from "../../../authoring/AutoMovieMotionHumanCut";
import {
  AutoMovieMotionHumanPhases,
} from "../../../authoring/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanTrunk,
} from "../../../authoring/AutoMovieMotionHumanTrunk";
import {
  AutoMovieMotionHumanVariation,
} from "../../../authoring/AutoMovieMotionHumanVariation";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { requireHumanValidation } from "../../human-refusal-diagnostics/requireHumanValidation";
import type { CollapseInstant } from "./collapse/CollapseInstant";
import { HANDS } from "./collapse/HANDS";
import { LANDED } from "./collapse/LANDED";
import { SAG } from "./collapse/SAG";
import { SETTLE } from "./collapse/SETTLE";
import { SIZE } from "./collapse/SIZE";
import { away } from "./collapse/away";
import { braced } from "./collapse/braced";
import { folded } from "./collapse/folded";
import { route } from "./collapse/route";
import { HumanMotionBound } from "../../human-refusal-diagnostics/HumanMotionBound";

/**
 * A collapse's act: the sag, the fall along the direction's route, the hold.
 *
 * The arms protect the fall onto the floor, and the body is then held down.
 *
 * @param context The authored direction, tone, side, target, sag and hold.
 * @returns The act.
 * @throws When the sag or the hold is negative.
 */
export function collapse(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCollapse.IParams>,
): IAutoMovieMotionHumanPrepared {
  const p: IAutoMovieMotionHumanCollapse.IParams = context.params;
  const direction: IAutoMovieMotionHumanCollapse.Direction =
    p.direction ?? "forward";
  const sag: number = HumanMotionBound.least(
    "sag",
    p.sag ?? 0,
    0,
    "s",
  );
  const hold: number = HumanMotionBound.least(
    "hold",
    p.hold ?? 1,
    0,
    "s",
  );
  const phases: IAutoMovieMotionHumanPhases<CollapseInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      names: { knees: "stroke" },
      phases: [
        { name: "sagging", length: sag, event: false },
        {
          name: "sag",
          length: { type: "range", range: LANDED },
          fixed: true,
        },
        {
          name: "knees",
          length: { type: "range", range: HANDS },
          fixed: true,
        },
        {
          name: "hands",
          length: { type: "range", range: SETTLE },
          fixed: true,
          event: false,
        },
        { name: "down", length: hold, still: true },
      ],
    });
  const side: AutoMovieHumanSide = p.side ?? away(context);
  const size: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: SIZE });
  return requireHumanValidation(AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base:
      direction === "inPlace"
        ? AutoMovieMotionHumanBase.entered(context, { phases })
        : AutoMovieMotionHumanBase.lieDown(context, {
            phases,
            start: "sag",
            route: route(direction, side),
          }),
    decisive: "knees",
    physical: true,
    physicalWindow: { start: 0, end: phases.time("down") },
    accepts: AutoMovieMotionHumanCut.table({
      rows: [{ target: "any", window: "anytime", blend: "reflex" }],
    }),
    parts: [
      prepareHumanPart({ variations: [size.use] }),
      ...(sag > 0
        ? [
            AutoMovieMotionHumanTrunk.crouch(context, {
              phases,
              start: "start",
              end: "knees",
              rise: phases.time("sag"),
              fall: phases.time("knees") - phases.time("sag"),
              depth: {
                type: "knee",
                degrees: SAG.knee * size.value,
                heels: "flat",
              },
              pitch: SAG.pitch * size.value,
            }),
          ]
        : []),
      ...(direction === "inPlace" ? [folded(context, phases)] : []),
      ...((p.tone ?? "limp") === "protective" && direction !== "inPlace"
        ? [braced(context, phases, direction, side, size.value)]
        : []),
    ],
  }));
}
