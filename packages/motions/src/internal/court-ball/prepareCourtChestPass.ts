import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { COURT_CONTEST_CUTS } from "./COURT_CONTEST_CUTS";
import type { AutoMovieMotionHumanCourt } from "../../sport/AutoMovieMotionHumanCourt";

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
  const arms: IAutoMovieMotionHumanPreparedPart[] = CHEST_PASS_SIDES.map(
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
    transform: { position: at, rotation: PASS_IDENTITY },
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
      ...CHEST_PASS_SIDES.map(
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

/** The two arms of a chest pass, including the free support arm. */
const CHEST_PASS_SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Pose keys from the planted chest row in `ballCourtHand.ts` at 4a1f3b0d. */
const CHEST_PASS_KEYS = {
  ready: { height: -0.2, forward: 0.31, spread: 0 },
  stroke: { height: -0.25, forward: 0.76, spread: 0 },
  strokeEnd: { height: -0.25, forward: 0.84, spread: 0.06 },
};

/** The heading axes at the displayed shoulders' midpoint. */
const CHEST_PASS_FRAME: IAutoMovieMotionFrameTarget = {
  type: "between",
  a: { type: "place", name: "shoulder", side: "left" },
  b: { type: "place", name: "shoulder", side: "right" },
  axes: "root",
};

/** The neutral facing of the aim and ball-centre frames. */
const PASS_IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Admit a held sphere whose centre is also a named reach effector. */
function chestPassSphere(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): IAutoMoviePhysicalShapeSphere {
  if (
    !AutoMovieMotionHumanFrame.affords(context, {
      prop: subject,
      ball: true,
      sites: ["grip"],
      time: 0,
    })
  )
    throw unsuitablePassBall(subject);
  const sphere: IAutoMoviePhysicalShapeSphere | undefined =
    AutoMovieMotionHumanCustody.rigidSphere(context.prop(subject).prop, "grip");
  if (sphere === undefined) throw unsuitablePassBall(subject);
  return sphere;
}

/** Explain which ball the chest pass can deliver. */
function unsuitablePassBall(subject: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "prop",
    value: subject,
    reason: "the chest pass needs a held, drag-free sphere gripped at its centre",
    fix: "take hold of a sports ball with a grip site at its collider centre",
  });
}

/** Place the ball's centre or a palm on the selected shoulder-relative key. */
function chestPassGoal(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  radius: number,
  key: keyof typeof CHEST_PASS_KEYS,
  grip?: IChestPassGrip,
): IAutoMovieMotionHumanEffectorGoal {
  const { height, forward, spread } = CHEST_PASS_KEYS[key];
  const palm: IAutoMovieQuaternion = CHEST_PASS_PALMS[grip?.side ?? side][key === "strokeEnd"
    ? "follow"
    : "push"];
  return {
    effector:
      grip === undefined
        ? { type: "hand", side }
        : { type: "held", prop: grip.prop, site: "grip" },
    target: {
      type: "offset",
      of: CHEST_PASS_FRAME,
      transform: {
        position: AutoMovieMotionHumanFrame.armOffset(
          context, side, { x: grip === undefined ? spread : 0, y: height, z: forward }, grip === undefined ? radius : 0,
        ),
        rotation: grip === undefined ? palm : grip.rotation(palm),
      },
    },
    track: "live",
  };
}

/** A shared grip attitude expressed in the lead hand's entered palm axes. */
interface IChestPassGrip {
  prop: string;
  side: AutoMovieHumanSide;
  rotation: (palm: IAutoMovieQuaternion) => IAutoMovieQuaternion;
}

/** Keep the palm side-on through release and turn it in the follow-through. */
const CHEST_PASS_PALMS: Readonly<Record<AutoMovieHumanSide, Readonly<Record<"push" | "follow", IAutoMovieQuaternion>>>> = {
  left: {
    push: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    follow: { x: 0.5, y: 0, z: 0.5, w: Math.SQRT1_2 },
  },
  right: {
    push: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
    follow: { x: 0.5, y: 0, z: -0.5, w: Math.SQRT1_2 },
  },
};
