import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarry,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionManner,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBalance } from "../../authoring/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { HumanBound } from "../../law/internal/HumanBound";
import { loadedWalkPace } from "./loadedWalkPace";

/*
 * Walking to a floor point while carrying a load or pushing a wheeled one: a
 * bag in one hand, a box in both hands before the body, a child on the hip, or
 * a cart or stroller pushed by its handle.
 *
 * The walk is the travelling base (`AutoMovieMotionHumanBase.travel`), so
 * footfalls, pelvis and a free arm's swing are the gait's; a held load slows
 * it by its mass (`loadedWalkPace`), a pushed one rolls on its wheels. The
 * load is a share of the body's mass in [0, 0.25] (the issue's band). The
 * loaded hands reach their holds over the defaults key `carry.ramp`
 * (`AutoMovieMotionHumanReach`) and keep them, which stops their swing:
 *
 * - `oneHand`: the loaded arm hangs straight below its shoulder (the `hang`
 *   place) with the hand closed on the handle (Zhang, Ye and Wang 2010,
 *   Comput Methods Biomech Biomed Engin 13:339).
 * - `twoHands`: both palms press the sides of a box `carry.boxWidth` of the
 *   shoulders wide, at waist height `carry.boxReach` arm lengths before the
 *   hips (Chaffin et al. 2006's front load).
 * - `hip`: the hand of the hip side lies palm up under the child's seat,
 *   beside the thigh and `carry.hipAhead` arm lengths before the hip joint.
 * - `push`: both hands grip a handle at the elbow's height a forearm before
 *   the shoulders, the upper arms hanging (Hoozemans et al. 1998 on handle
 *   height in pushing).
 *
 * The body leans into the load (`AutoMovieMotionHumanBalance.leanInto`): a
 * held load hangs its mass from the holding hands and the trunk tips away from
 * it about the hips, sideways from a bag or a child, back from a box; a pushed
 * cart resists at its handle by its rolling resistance (`carry.rolling`)
 * times its weight, which tips the trunk forward into the push.
 * The holds ride the body's root frame, so a box keeps its width. The load is
 * not a prop yet, so no grip window is declared. Events: `held`, when the
 * loaded hands have their holds, and the walk's own (its footfalls, the
 * closing step `lastFootfall`, `arrive`). An overlay may take the head and, under a one-hand or
 * hip load, the free arm and hand (the plan's `yields`).
 *
 * Not yet: shoulder straps, backpacks, overhead and head loads, a level tray,
 * the child in the arms, on the shoulders or in a carrier, pulling a trolley or
 * a suitcase, the cart as a moving support, changing hands (`shiftLoad`) and
 * the load as a held prop (`AutoMovieMotionHumanCustody.carry`).
 */
export namespace carry {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "carry";

  /*
   * Cancel table: a carry ends into standing, putting down or handing over at
   * its last footfall.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: (["stand", "putDown", "handOver"] as const).map(
        (target: "stand" | "putDown" | "handOver"): IAutoMovieMotionHumanCut.IRow => ({
          target,
          window: { start: "lastFootfall", end: 1 },
          blend: 0.3,
        }),
      ),
    });

  /*
   * Plan a carry.
   * Parameter context: The action's context.
   * Returns: The plan.
   * Refuses (parameter, `load`) when the load's share lies outside
   * [0, 0.25]; the walk refuses a destination it cannot reach.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarry.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanCarry.IParams = context.params;
    const how: IAutoMovieMotionHumanCarry.How = p.kind;
    const loaded: AutoMovieHumanSide = p.hand ?? "right";
    // A tenth of the body's mass when the author names none, the contract's
    // default (`IAutoMovieMotionHumanCarry.IParams.load`).
    const load: number = p.load ?? 0.1;
    HumanBound.within("load", load, 0, 0.25, "of the body's mass");
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    function read(key: IAutoMovieMotionHumanDefault.Key): number {
      const numbered: IAutoMovieMotionHumanDefault.INumbered =
        AutoMovieMotionHumanDefaults.number(context, { key });
      uses.push(numbered.use);
      return numbered.value;
    }

    // The walk: to the point, facing along the way, slowed by a held load.
    const entry: IAutoMovieVector3 = context.entry.posture.root;
    const manner: IAutoMovieMotionManner = {
      ...p.manner,
      pace:
        (p.manner?.pace ?? 1) * (how === "push" ? 1 : loadedWalkPace(load)),
    };
    const route: IAutoMovieMotionHumanBase.IRoute = {
      target: {
        type: "world",
        transform: {
          position: p.to,
          rotation: heading(Math.atan2(p.to.x - entry.x, p.to.z - entry.z)),
        },
      },
      ...(p.pace === undefined ? {} : { pace: p.pace }),
      manner,
    };
    const routed: IAutoMovieMotionHumanBase.IRouted =
      AutoMovieMotionHumanBase.route(context, route);
    // The hold grows in over the ramp, never past half the walk's steps.
    const ramp: number = Math.min(read("carry.ramp"), routed.lastFootfall / 2);
    const phases: IAutoMovieMotionHumanPhases<Instant> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "lift", length: ramp, fixed: true, event: false },
          { name: "held", length: routed.seconds - ramp, fixed: true },
        ],
      });

    // The holds, each in the body's root frame.
    const holds: readonly IHold[] = places(context.body, how, loaded, read);
    const arms: IAutoMovieMotionHumanReach.IArm<Instant>[] = holds.map(
      (hold: IHold): IAutoMovieMotionHumanReach.IArm<Instant> => ({
        phases,
        side: hold.side,
        from: "start",
        stages: [
          {
            type: "goal",
            at: "held",
            goal: {
              effector: { type: "hand", side: hold.side, surface: hold.surface },
              target: hold.target,
              ...(hold.margin === undefined ? {} : { margin: hold.margin }),
              ...(hold.tolerance === undefined
                ? {}
                : { tolerance: hold.tolerance }),
            },
          },
        ],
        recourse: [],
        ...(hold.shape === undefined ? {} : { shape: hold.shape }),
      }),
    );
    // Two loaded hands reach together (left first, as `places` lists them).
    const reach: IAutoMovieMotionHumanAuthoring.IPart =
      arms.length === 2
        ? AutoMovieMotionHumanReach.both(context, {
            left: arms[0]!,
            right: arms[1]!,
          })
        : AutoMovieMotionHumanReach.arm(context, arms[0]!);

    // The lean into the load: its weight from the hands, or a cart's rolling
    // resistance against the push at the handle.
    const force: IAutoMovieMotionHumanBalance.Force =
      how === "push"
        ? {
            type: "force",
            newtons: {
              x: 0,
              y: 0,
              z:
                -read("carry.rolling") *
                load *
                context.body.profile.mass *
                AutoMovieEngineGravity.STANDARD,
            },
            at: between(holds),
          }
        : {
            type: "weight",
            share: load,
            at: holds.map((hold: IHold): IAutoMovieMotionFrameTarget => hold.target),
          };
    const lean: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanBalance.leanInto(context, {
        phases,
        force,
        from: "start",
        to: "end",
        by: "trunk",
      });

    // The head and an arm no load holds are the walk's to yield, as a walk's
    // own are: a one-hand or hip load leaves the other arm free.
    const free: readonly AutoMovieHumanSide[] =
      how === "oneHand" || how === "hip"
        ? [loaded === "left" ? "right" : "left"]
        : [];
    return AutoMovieMotionHumanAuthoring.act(context, {
      phases,
      base: AutoMovieMotionHumanBase.travel(context, {
        ...route,
        phases,
        from: "start",
        to: "end",
      }),
      parts: [reach, lean, AutoMovieMotionHumanAuthoring.part({ defaults: uses })],
      yields: [
        "head",
        ...free.flatMap(
          (side: AutoMovieHumanSide): AutoMovieMotionHumanChannelClaim[] => [
            `${side}Arm`,
            `${side}Hand`,
          ],
        ),
      ],
    });
  }
}

/*
 * The carry's instants.
 */
type Instant = "start" | "lift" | "held" | "end";

/*
 * One loaded hand's hold.
 */
interface IHold {
  side: AutoMovieHumanSide;
  surface: IAutoMovieMotionHumanHand.Surface;
  target: IAutoMovieMotionFrameTarget;
  shape?: IAutoMovieMotionHumanHand.Shape;
  margin?: IAutoMovieMotionGoal.Margin;
  tolerance?: IAutoMovieMotionGoal.ITolerance;
}

/*
 * The loaded hands' holds. A box's palms and a cart's grips lie in the body's
 * root frame (+X left, +Y up, +Z ahead), measured from the rest hips, so a
 * rigid load keeps its width as the body walks; a hanging bag's hand is the
 * `hang` place.
 */
function places(
  body: IAutoMovieMotionHumanBody,
  how: IAutoMovieMotionHumanCarry.How,
  loaded: AutoMovieHumanSide,
  read: (key: IAutoMovieMotionHumanDefault.Key) => number,
): IHold[] {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const arm: number = m.upperArm + m.forearm;
  const hips: IAutoMovieVector3 = body.rest.get("hips")!;
  function rested(bone: "UpperArm" | "UpperLeg", side: AutoMovieHumanSide): IAutoMovieVector3 {
    const at: IAutoMovieVector3 = body.rest.get(`${side}${bone}`)!;
    return { x: at.x - hips.x, y: at.y - hips.y, z: at.z - hips.z };
  }
  function rooted(
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieMotionFrameTarget {
    return { type: "offset", of: { type: "root" }, transform: { position, rotation } };
  }
  switch (how) {
    case "oneHand":
      return [
        {
          side: loaded,
          surface: "grip",
          target: { type: "place", name: "hang", side: loaded },
          shape: "fist",
          // The load pulls the arm straight: its whole length, no reserve. A
          // hanging bag swings a little about where it hangs: anywhere within
          // half a hand of it, wherever the walking thigh leaves room.
          margin: { type: "share", share: 1 },
          tolerance: {
            position: { type: "ball", radius: body.measure.handBreadth / 2 },
          },
        },
      ];
    case "twoHands": {
      const width: number = read("carry.boxWidth") * m.shoulderHalfWidth;
      const ahead: number = read("carry.boxReach") * arm;
      // Each palm on a side face, whose outward normal (+Y) points out to
      // that side.
      return SIDES.map((side: AutoMovieHumanSide): IHold => {
        const out: number = side === "left" ? 1 : -1;
        return {
          side,
          surface: "palm",
          target: rooted(
            { x: out * width, y: m.waistHeight - hips.y, z: ahead },
            turnZ(-90 * out),
          ),
        };
      });
    }
    case "push":
      // The handle's bar runs across (+X), its grip faces up.
      return SIDES.map((side: AutoMovieHumanSide): IHold => {
        const shoulder: IAutoMovieVector3 = rested("UpperArm", side);
        const out: number = side === "left" ? 1 : -1;
        return {
          side,
          surface: "grip",
          target: rooted(
            {
              x: shoulder.x + out * m.forearmRadius,
              y: shoulder.y - m.upperArm,
              z: shoulder.z + m.forearm,
            },
            IDENTITY,
          ),
          shape: "fist",
        };
      });
    case "hip": {
      // The seat's underside faces down onto the upturned palm, beside the
      // thigh's outer surface.
      const hip: IAutoMovieVector3 = rested("UpperLeg", loaded);
      const out: number = loaded === "left" ? 1 : -1;
      return [
        {
          side: loaded,
          surface: "palm",
          target: rooted(
            {
              x: hip.x + out * (m.thighRadius + m.hand / 2),
              y: hip.y,
              z: hip.z + read("carry.hipAhead") * arm,
            },
            turnZ(180),
          ),
        },
      ];
    }
  }
}

/*
 * The point midway between two handholds in the body's root frame: where a
 * handle bar held in both hands takes the cart's resistance.
 */
function between(holds: readonly IHold[]): IAutoMovieMotionFrameTarget {
  const at: IAutoMovieVector3[] = holds.map(
    (hold: IHold): IAutoMovieVector3 =>
      hold.target.type === "offset"
        ? hold.target.transform.position
        : { x: 0, y: 0, z: 0 },
  );
  return {
    type: "offset",
    of: { type: "root" },
    transform: {
      position: {
        x: at.reduce((sum: number, p: IAutoMovieVector3): number => sum + p.x, 0) / at.length,
        y: at.reduce((sum: number, p: IAutoMovieVector3): number => sum + p.y, 0) / at.length,
        z: at.reduce((sum: number, p: IAutoMovieVector3): number => sum + p.z, 0) / at.length,
      },
      rotation: IDENTITY,
    },
  };
}

/*
 * A turn about +Y by an angle in radians.
 */
function heading(radians: number): IAutoMovieQuaternion {
  return { x: 0, y: Math.sin(radians / 2), z: 0, w: Math.cos(radians / 2) };
}

/*
 * A turn about +Z by an angle in degrees.
 */
function turnZ(degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  return { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) };
}

/*
 * The sides.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/*
 * The identity turn.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
