import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePhysicalShapeSphere,
} from "@automovie/interface";
import type {
  AutoMovieMotionHumanCourt,
} from "../../sport/AutoMovieMotionHumanCourt";
import { SIDES } from "../reference-frames/SIDES";
import { IDENTITY } from "../reference-frames/IDENTITY";
import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import {
  AutoMovieMotionHumanBase,
} from "../../authoring/AutoMovieMotionHumanBase";
import {
  AutoMovieMotionHumanCustody,
} from "../../authoring/AutoMovieMotionHumanCustody";
import {
  AutoMovieMotionHumanEntry,
} from "../../authoring/AutoMovieMotionHumanEntry";
import {
  AutoMovieMotionHumanFrame,
} from "../../authoring/AutoMovieMotionHumanFrame";
import {
  AutoMovieMotionHumanHand,
} from "../../authoring/AutoMovieMotionHumanHand";
import {
  AutoMovieMotionHumanLook,
} from "../../authoring/AutoMovieMotionHumanLook";
import {
  AutoMovieMotionHumanPhases,
} from "../../authoring/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanReach,
} from "../../authoring/AutoMovieMotionHumanReach";
import {
  AutoMovieMotionHumanTrunk,
} from "../../authoring/AutoMovieMotionHumanTrunk";
import {
  AutoMovieMotionHumanRefusal,
} from "../../law/AutoMovieMotionHumanRefusal";
import { COURT_CONTEST_CUTS } from "./COURT_CONTEST_CUTS";
import { chestPassSphere } from "./prepare-court-chest-pass/chestPassSphere";
import { chestPassGoal } from "./prepare-court-chest-pass/chestPassGoal";
import type { IChestPassGrip } from "./prepare-court-chest-pass/IChestPassGrip";

/** Prepare a planted chest push and release toward the requested world target. */
export function prepareCourtChestPass(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCourt.IChestPass>,
): IAutoMovieMotionHumanPrepared {
  const { prop, at, flightDuration = 0.42, manner } = context.params;
  if (context.carrier !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "over",
      value: context.carrier.name,
      reason: "the chest pass uses two planted feet throughout the delivery",
      fix: "place the pass on standing footing",
    });
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  AutoMovieMotionHumanEntry.held(context, { prop, axis: "prop" });
  const sphere: IAutoMoviePhysicalShapeSphere = chestPassSphere(
    context,
    prop,
  );
  const carrying: readonly AutoMovieHumanSide[] =
    AutoMovieMotionHumanEntry.holding(context, prop);
  const lead: AutoMovieHumanSide = carrying[0]!;
  const heldGrip: IChestPassGrip = {
    prop,
    side: lead,
    rotation: AutoMovieMotionHumanCustody.preparePalmGrip(
      context,
      prop,
      "grip",
      lead,
    ),
  };
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "preparation", length: 0.37, event: false },
      { name: "ready", length: 0, still: true },
      { name: "strokeStart", length: 0.24 },
      { name: "stroke", length: 0.22 },
      { name: "strokeEnd", length: 0.85, still: true },
      { name: "relax", length: 0.34 },
    ],
    manner,
  });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const crouch: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanTrunk.crouch(context, {
      phases,
      start: "start",
      end: "end",
      rise: phases.time("ready"),
      fall: AutoMovieMotionHumanPhases.span(phases, "relax", "end"),
      depth: AutoMovieMotionHumanFrame.distance(context, "stature", 0.025),
      pitch: 6,
    });
  const crouched: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base, crouch]);
  const arms: IAutoMovieMotionHumanPreparedPart[] = SIDES.map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedPart => {
      const held: boolean = carrying.includes(side);
      if (!held)
        AutoMovieMotionHumanEntry.free(context, { side, axis: "prop" });
      const grip: IChestPassGrip | undefined = held ? heldGrip : undefined;
      return AutoMovieMotionHumanReach.arm(crouched, {
        phases,
        side,
        // Fit the bilateral chest-level push with each elbow outside its palm.
        elbow: { type: "forearmLevel" },
        stages: [
          {
            type: "goal",
            goal: chestPassGoal(context, side, sphere.radius, "ready", grip),
            start: "ready",
            touch: true,
          },
          {
            type: "goal",
            goal: chestPassGoal(context, side, sphere.radius, "stroke", grip),
            start: "stroke",
            touch: true,
          },
          {
            type: "goal",
            goal: chestPassGoal(context, side, sphere.radius, "strokeEnd"),
            start: "strokeEnd",
            end: "relax",
          },
        ],
        back: "end",
        recourse: [],
      });
    },
  );
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: at, rotation: IDENTITY },
  };
  const launch: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanCustody.launch(
      AutoMovieMotionHumanAuthoring.over(crouched, arms),
      {
        phases,
        prop,
        sides: carrying,
        time: "stroke",
        aim: {
          type: "target",
          target,
          duration: flightDuration,
          tolerance: 0,
        },
      },
    );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [
      crouch,
      ...arms,
      ...SIDES.map(
        (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedPart =>
          AutoMovieMotionHumanHand.shape(context, {
            phases,
            side,
            shape: "flat",
            start: carrying.includes(side) ? "stroke" : "start",
          }),
      ),
      AutoMovieMotionHumanLook.at(crouched, {
        phases,
        start: "start",
        end: "end",
        target,
        recruit: "head",
        track: "frozen",
      }),
      launch,
    ],
    decisive: "stroke",
    interrupts: COURT_CONTEST_CUTS,
  });
}
