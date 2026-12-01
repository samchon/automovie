import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieMotionHumanSurface,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanMountPush } from "../../lexicon/internal/HumanMountPush";
import { hipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanFootSole } from "../../posture/internal/prepareHumanFootSole";
import { HumanSupportCarry } from "./HumanSupportCarry";
import { HumanSupportFrame } from "./HumanSupportFrame";
import { HumanSupportStepData } from "./HumanSupportStepData";
import { HumanSupportStepPlants } from "./HumanSupportStepPlants";
import { planWalk } from "../../compose/locomotion/walk";

/*
 * Step from one support to another, either of which may move: from a fixed
 * landing onto an escalator tread or a walkway band, or off it onto the
 * landing. The walk (`walk`) is planned on the support left as it stood at the
 * step's start, at the height the entry's soles bear on and with the entry's
 * speed taken against that support's, and that support carries it. Each new
 * footprint bears on the support whose surface holds the foot where it lands,
 * and the entry's footprints on the support left; a new footprint is slid along
 * the surface, the least it takes, to lie wholly on the moving support that
 * bears it or wholly off the one beside it, so no foot straddles an edge, along
 * its own length where it crosses the edge head-on so it keeps its lane, and
 * one on a fixed landing bears at the height it stands at. A footprint on the
 * support arrived on is the point of it that the support brings to its aimed
 * place as the last foot lands: the foot meets it where it is at touchdown and
 * it carries the foot from then on, so the foot never slides on the moving
 * surface. A swinging foot moves on a minimum-jerk blend of the supports of the
 * plants it leaves and lands on, its toes turned down rather than its ankle
 * bent past a weightless ankle's reach (`HumanMountPush.tip`), and the pelvis
 * on the feet that bear it, easing between them; a support that turns about the
 * vertical turns the feet it bears and the body with them. The walk aims where
 * the arrival point will be when the last foot lands, so the rider compensates
 * for the supports' travel.
 * Parameter context: The standing entry, the arrival point and the two supports.
 * Returns: The walk with each foot and the pelvis carried by its support.
 * When the walk refuses its path, or on `to` when the
 * arrival lies a step above or below the floor the step leaves.
 */
export function HumanSupportStep(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ISupportStepParams>,
): IAutoMovieMotionHumanActionPlan {
  const { to, from, onto }: IAutoMovieMotionHumanSurface.ISupportStepParams =
    context.params;

  /*
   * Resolve the current displayed material frame when the plant named one.
   */
  function prepareFrame(
    prop: string,
    site?: string,
  ): (t: number) => IAutoMovieRigidTransform {
    const reader: IAutoMovieMotionHumanPropReader = context.prop(prop);
    return (t: number): IAutoMovieRigidTransform => {
      const seconds: number = context.start + t;
      return (
        (site === undefined ? undefined : reader.site?.(site, seconds)) ??
        reader.frame(seconds)
      );
    };
  }

  // A point moved by a support's motion from a second of the step to another;
  // the ground keeps it.
  const prepareMoved: HumanSupportStepPlants.PrepareMoved = (
    prop: string | undefined,
    start: number,
    site?: string,
  ): ((end: number, point: IAutoMovieVector3) => IAutoMovieVector3) => {
    if (prop === undefined)
      return (_end: number, point: IAutoMovieVector3): IAutoMovieVector3 =>
        point;
    const frameAt: (t: number) => IAutoMovieRigidTransform = prepareFrame(
      prop,
      site,
    );
    const a: IAutoMovieRigidTransform = frameAt(start);
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      a.rotation,
    );
    return (end: number, point: IAutoMovieVector3): IAutoMovieVector3 => {
      if (start === end) return point;
      const b: IAutoMovieRigidTransform = frameAt(end);
      return AutoMovieEngineVector3.add(
        b.position,
        AutoMovieEngineQuaternion.rotateVector(
          b.rotation,
          AutoMovieEngineQuaternion.rotateVector(
            inverse,
            AutoMovieEngineVector3.subtract(point, a.position),
          ),
        ),
      );
    };
  };

  // How far a support turns about the vertical from a second of the step to
  // another, degrees; the ground does not turn.
  function prepareTurnOf(
    prop: string | undefined,
    start: number,
    site?: string,
  ): (end: number) => number {
    if (prop === undefined) return (): number => 0;
    const frameAt: (t: number) => IAutoMovieRigidTransform = prepareFrame(
      prop,
      site,
    );
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      frameAt(start).rotation,
    );
    return (end: number): number => {
      if (start === end) return 0;
      const delta: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        frameAt(end).rotation,
        inverse,
      );
      return (
        (2 * Math.atan2(delta.y, delta.w)) / AutoMovieEngineQuaternion.DEG2RAD
      );
    };
  }

  // The floor gait is planned at the height the entry stands at, lowered
  // to the floor and raised back. Off the ground that is an ankle's height
  // under the entry's standing ankles, where the walk's own stance puts
  // its floor; on the ground it is the ground's declared height, its 0 when
  // none is declared.
  const standing: number =
    (context.entry.feet.left.ankle.y + context.entry.feet.right.ankle.y) / 2 -
    context.body.measure.ankleHeight;
  const ground: IAutoMovieMotionHumanContactWindow.ISupport =
    HumanSupportFrame.contact(context, "leftFoot");
  const level: number =
    ground.kind === "ground" &&
    Math.abs(standing - (ground.height ?? 0)) < context.body.measure.ankleHeight
      ? (ground.height ?? 0)
      : standing;
  // A support step is level: an arrival above or below the floor the walk
  // leaves by more than a tread's thickness is a step up or down, the
  // swing clearing the edge and landing at the surface's height, which a
  // one-tread climb plans (`climbStairs`).
  HumanSupportStep.admitRise(to.y - level, onto);
  const lower: IAutoMovieMotionHumanSupportCarry.ICarry = translate(-level);
  const raise: IAutoMovieMotionHumanSupportCarry.ICarry = translate(level);
  const entry: IAutoMovieMotionHumanEntryState = context.entry;
  // The walk is planned on the support left, so the entry's speed is read
  // against it: a rider standing on a moving tread is at rest on it, and a
  // walk handed the tread's own speed would start as if already walking,
  // its first swing sweeping the toe along the tread.
  const carried: IAutoMovieVector3 =
    from === undefined
      ? { x: 0, y: 0, z: 0 }
      : HumanSupportFrame.prepareAt(context, {
          kind: "prop",
          subject: from,
        })(context.start).velocity;
  const lowered: IAutoMovieMotionHumanEntryState = {
    ...entry,
    velocity: {
      ...entry.velocity,
      linear: AutoMovieEngineVector3.subtract(entry.velocity.linear, carried),
    },
    posture: HumanSupportCarry.posture(lower, entry.posture),
    pose:
      entry.pose.root === undefined || entry.pose.root === null
        ? entry.pose
        : {
            ...entry.pose,
            root: {
              ...entry.pose.root,
              translation: lower.point(entry.pose.root.translation),
            },
          },
    feet: {
      left: { ...entry.feet.left, ankle: lower.point(entry.feet.left.ankle) },
      right: {
        ...entry.feet.right,
        ankle: lower.point(entry.feet.right.ankle),
      },
    },
  };
  function planned(target: IAutoMovieVector3): IAutoMovieMotionHumanActionPlan {
    const floor: IAutoMovieMotionHumanActionPlan = planWalk({
      ...context,
      params: { to: lower.point(target) },
      entry: lowered,
    });
    return {
      ...floor,
      posture: (
        ...args: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>
      ): IAutoMovieMotionHumanPosture =>
        HumanSupportCarry.posture(raise, floor.posture(...args)),
    };
  }
  function touchdowns(plan: IAutoMovieMotionHumanActionPlan): number {
    return Math.max(
      0,
      ...plan.contacts
        .filter(
          (window: IAutoMovieMotionHumanContactWindow): boolean =>
            window.kind === "plant",
        )
        .map(
          (window: IAutoMovieMotionHumanContactWindow): number =>
            window.from * plan.duration,
        ),
    );
  }

  // How far the entry's soles sit from the declared surface they stand on,
  // which the feet keep when they arrive on a fixed landing.
  const feet: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
    context.entry.feet.left.ankle,
    context.entry.feet.right.ankle,
    0.5,
  );
  const fromSurfaces: ((t: number) => HumanSupportStepPlants.ISurface[]) | undefined =
    from === undefined
      ? undefined
      : HumanSupportStepPlants.prepareSurfaces(context, from);
  const ontoSurfaces: ((t: number) => HumanSupportStepPlants.ISurface[]) | undefined =
    onto === undefined
      ? undefined
      : HumanSupportStepPlants.prepareSurfaces(context, onto);
  const settled: number =
    fromSurfaces === undefined
      ? 0
      : level -
        (fromSurfaces(0).find((s: HumanSupportStepPlants.ISurface): boolean =>
          HumanSupportStepPlants.holds(s, { ...feet, y: level }),
        )?.origin.y ?? level);
  // Each foot's plants and the support each bears on
  // (`HumanSupportStepPlants.prepareAssign`).
  const assign: ReturnType<typeof HumanSupportStepPlants.prepareAssign> =
    HumanSupportStepPlants.prepareAssign({
      context,
      prepareMoved,
      fromSurfaces,
      ontoSurfaces,
      soles: {
        left: prepareHumanFootSole(context.body, "left"),
        right: prepareHumanFootSole(context.body, "right"),
      },
      level,
      settled,
    });
  // The first touchdown on the support arrived on: from then the feet that
  // follow are placed in the world as the support left stood at that
  // second, so the strides off it keep their planned lengths.
  function arriving(
    plants: Record<AutoMovieHumanSide, HumanSupportStepPlants.IPlant[]>,
    land: number,
  ): number {
    return Math.min(
      land,
      ...HumanSupportStepData.SIDES.flatMap(
        (side: AutoMovieHumanSide): number[] =>
          plants[side]
            .filter(
              (plant: HumanSupportStepPlants.IPlant): boolean => plant.arrived,
            )
            .map((plant: HumanSupportStepPlants.IPlant): number => plant.down),
      ),
    );
  }

  // Aim where the arrival point will be when the last foot lands, in the
  // frame of the support left as it stood when the first foot left it.
  let walked: IAutoMovieMotionHumanActionPlan = planned(to);
  let land: number = touchdowns(walked);
  let leave: number = land;
  let plants: Record<AutoMovieHumanSide, HumanSupportStepPlants.IPlant[]> =
    assign(walked, land, leave);
  for (let pass: number = 0; pass < 2; ++pass) {
    leave = arriving(plants, land);
    walked = planned(
      prepareMoved(from, leave)(0, prepareMoved(onto, 0)(land, to)),
    );
    land = touchdowns(walked);
    plants = assign(walked, land, leave);
  }
  const duration: number = walked.duration;
  const fromStart: ReturnType<HumanSupportStepPlants.PrepareMoved> =
    prepareMoved(from, 0);
  const ontoLand: ReturnType<HumanSupportStepPlants.PrepareMoved> =
    prepareMoved(onto, land);
  const fromStartTurn: (end: number) => number = prepareTurnOf(from, 0);
  const ontoLandTurn: (end: number) => number = prepareTurnOf(onto, land);
  const leaveTurn: number = fromStartTurn(leave);

  // Where a planned point is at a second while a plant bears it: on the
  // support left, carried by it from the start; on the support arrived on,
  // its place as the support left stood when the first foot left it, the
  // point the support arrived on brings there as the last foot lands:
  // where it is at touchdown until then, carried by it after.
  function prepareBore(
    plant: HumanSupportStepPlants.IPlant,
    previous: HumanSupportStepPlants.IPlant | undefined,
  ): IBore {
    const down: number = plant.down;
    const siteProp: string | undefined = plant.arrived ? onto : from;
    // Meet the deck at touchdown, then travel in that material frame.
    const siteMoved: ReturnType<HumanSupportStepPlants.PrepareMoved> | undefined =
      plant.site === undefined
        ? undefined
        : prepareMoved(siteProp, down, plant.site);
    const siteTurn: ((end: number) => number) | undefined =
      plant.site === undefined
        ? undefined
        : prepareTurnOf(siteProp, down, plant.site);
    const beforeTouchdown: number =
      plant.site === undefined
        ? 0
        : plant.arrived
          ? ontoLandTurn(down) + leaveTurn
          : fromStartTurn(down);
    return {
      plant,
      start: plant.window.from * duration,
      end: plant.window.to * duration,
      gap:
        previous === undefined ? 0 : plant.window.from - previous.window.to,
      borne: (t: number, point: IAutoMovieVector3): IAutoMovieVector3 => {
        const shifted: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          point,
          plant.shift,
        );
        if (siteMoved !== undefined) {
          const touchdown: IAutoMovieVector3 = plant.arrived
            ? ontoLand(down, fromStart(leave, shifted))
            : fromStart(down, shifted);
          return siteMoved(plant.arrived ? Math.max(t, down) : t, touchdown);
        }
        return plant.arrived
          ? ontoLand(Math.max(t, down), fromStart(leave, shifted))
          : fromStart(t, shifted);
      },
      turned: (t: number): number => {
        const end: number = plant.arrived ? Math.max(t, down) : t;
        if (siteTurn === undefined)
          return plant.arrived
            ? ontoLandTurn(end) + leaveTurn
            : fromStartTurn(end);
        return beforeTouchdown + siteTurn(end);
      },
    };
  }
  const bores: Record<AutoMovieHumanSide, IBore[]> = {
    left: plants.left.map(
      (plant: HumanSupportStepPlants.IPlant, k: number): IBore =>
        prepareBore(plant, plants.left[k - 1]),
    ),
    right: plants.right.map(
      (plant: HumanSupportStepPlants.IPlant, k: number): IBore =>
        prepareBore(plant, plants.right[k - 1]),
    ),
  };

  // One foot's carry at a second: its plant's, or between two plants a
  // minimum-jerk blend from the one it leaves to the one it lands on.
  function carry(
    side: AutoMovieHumanSide,
    t: number,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const list: IBore[] = bores[side];
    if (list.length === 0) return fromStart(t, point);
    const ratio: number = t / duration;
    for (let k: number = 0; k < list.length; ++k) {
      const bore: IBore = list[k]!;
      if (ratio < bore.plant.window.from) {
        if (k === 0) return bore.borne(t, point);
        const before: IBore = list[k - 1]!;
        const weight: number = AutoMovieEngineMotionSampling.minimumJerkShare(
          (ratio - before.plant.window.to) / bore.gap,
        );
        return AutoMovieEngineVector3.lerp(
          before.borne(t, point),
          bore.borne(t, point),
          weight,
        );
      }
      if (ratio <= bore.plant.window.to) return bore.borne(t, point);
    }
    return list[list.length - 1]!.borne(t, point);
  }
  // How much a foot bears at a second: fully in a plant, easing to nothing
  // over `EASE` seconds from its plant's edges as it swings.
  function bearing(side: AutoMovieHumanSide, t: number): number {
    let nearest: number = Infinity;
    for (const bore of bores[side]) {
      if (t >= bore.start && t <= bore.end) return 1;
      nearest = Math.min(
        nearest,
        Math.abs(t - bore.start),
        Math.abs(t - bore.end),
      );
    }
    return Math.max(0, 1 - nearest / HumanSupportStepData.EASE);
  }
  // The body goes with the feet that bear it: the stance foot's support in
  // single support, both shares in double support, so a stance leg is never
  // stretched by the other foot's support moving.
  function body(t: number, point: IAutoMovieVector3): IAutoMovieVector3 {
    const left: number = bearing("left", t);
    const right: number = bearing("right", t);
    return AutoMovieEngineVector3.lerp(
      carry("left", t, point),
      carry("right", t, point),
      left + right === 0 ? 0.5 : right / (left + right),
    );
  }

  // How far a plant's support has turned the foot by a second, and one
  // foot's turn blended between its plants as its carry is.
  function spin(side: AutoMovieHumanSide, t: number): number {
    const list: IBore[] = bores[side];
    if (list.length === 0) return fromStartTurn(t);
    const ratio: number = t / duration;
    for (let k: number = 0; k < list.length; ++k) {
      const bore: IBore = list[k]!;
      if (ratio < bore.plant.window.from) {
        if (k === 0) return bore.turned(t);
        const before: IBore = list[k - 1]!;
        const weight: number = AutoMovieEngineMotionSampling.minimumJerkShare(
          (ratio - before.plant.window.to) / bore.gap,
        );
        return (
          before.turned(t) + (bore.turned(t) - before.turned(t)) * weight
        );
      }
      if (ratio <= bore.plant.window.to) return bore.turned(t);
    }
    return list[list.length - 1]!.turned(t);
  }

  // A ground plant bears at the height it stands at: a landing need not be
  // the scene's floor.
  function supportOf(
    plant: HumanSupportStepPlants.IPlant,
  ): IAutoMovieMotionHumanContactWindow.ISupport {
    const prop: string | undefined = plant.arrived ? onto : from;
    return prop === undefined
      ? { kind: "ground", height: plant.floor }
      : {
          kind: "prop",
          subject: prop,
          ...(plant.site === undefined ? {} : { point: plant.site }),
        };
  }
  // The support each planted contact bears on, at the contact's own place.
  const supports: IAutoMovieMotionHumanContactWindow.ISupport[] = [];
  for (const side of HumanSupportStepData.SIDES)
    for (const plant of plants[side]) supports[plant.index] = supportOf(plant);
  const turnUp: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(HumanSupportStepData.UP);
  // Each carried goal with the side of its foot, none for an arm.
  const goals: IGoal[] = HumanSupportStepData.LIMBS.map(
    (name: AutoMovieHumanLimb): IGoal => ({
      name,
      side: name === "leftLeg" ? "left" : name === "rightLeg" ? "right" : undefined,
    }),
  );
  return {
    ...walked,
    contacts: walked.contacts.map(
      (
        window: IAutoMovieMotionHumanContactWindow,
        index: number,
      ): IAutoMovieMotionHumanContactWindow =>
        supports[index] === undefined
          ? window
          : { ...window, support: supports[index] },
    ),
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = walked.posture(t);
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
      for (const { name, side } of goals) {
        const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[name];
        if (goal === undefined) continue;
        function moves(point: IAutoMovieVector3): IAutoMovieVector3 {
          return side === undefined ? body(t, point) : carry(side, t, point);
        }
        limbs[name] = {
          ...goal,
          point: moves(goal.point),
          bend: moves(goal.bend),
          ...(side === undefined || goal.rotation === undefined
            ? {}
            : {
                rotation: AutoMovieEngineQuaternion.multiply(
                  turnUp(spin(side, t)),
                  goal.rotation,
                ),
              }),
        };
      }
      // A turning support turns the feet it bears and the body with them.
      const out: IAutoMovieMotionHumanPosture = {
        ...posture,
        root: body(t, posture.root),
        yaw: posture.yaw + (spin("left", t) + spin("right", t)) / 2,
        limbs,
      };
      // A swinging foot, carried onto a support at another height or slid
      // along it, turns its toes down rather than bend its ankle past what
      // a weightless ankle reaches, easing in and out with its plants.
      const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipJoints(
        context.body,
        out.root,
        humanPostureHeading(out),
        out.joints.hips,
      );
      for (const side of HumanSupportStepData.SIDES) {
        const leg: IAutoMovieHumanLimbGoal | undefined = limbs[`${side}Leg`];
        const free: number = 1 - bearing(side, t);
        if (leg !== undefined && free > 0)
          limbs[`${side}Leg`] = HumanMountPush.tip(
            context.body,
            side,
            hips[side],
            leg,
            free,
          );
      }
      return out;
    },
  };
}

/*
 * A plant as the step carries it: its window in seconds of the step, the ratios
 * between it and the plant before, and the readers of its point's place and its
 * support's turn at a second.
 */
interface IBore {
  plant: HumanSupportStepPlants.IPlant;
  start: number;
  end: number;
  gap: number;
  borne(t: number, point: IAutoMovieVector3): IAutoMovieVector3;
  turned(t: number): number;
}

/*
 * A carried goal: its limb and the side of its foot, none for an arm.
 */
interface IGoal {
  name: AutoMovieHumanLimb;
  side: AutoMovieHumanSide | undefined;
}

/*
 * Admission of the height between two nominally level supports.
 */
export namespace HumanSupportStep {
  /*
   * Require a rise within the walked step's bearing interval.
   */
  export function admitRise(rise: number, onto: string | undefined): void {
    if (Math.abs(rise) > HumanSupportStepPlants.BEARING)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "to",
        value: rise,
        feasible: {
          kind: "range",
          minimum: -HumanSupportStepPlants.BEARING,
          maximum: HumanSupportStepPlants.BEARING,
          unit: "m",
        },
        reason: `the arrival lies ${rise.toFixed(3)} m ${rise > 0 ? "above" : "below"} the floor the step leaves: a step ${rise > 0 ? "up" : "down"}, not a level step`,
        fix: `walk to the support's edge, then climb onto it with climbStairs: count 1, riser ${Math.abs(rise).toFixed(3)}, direction ${rise > 0 ? "up" : "down"}${onto === undefined ? "" : `, on ${onto}`}`,
      });
  }
}

/*
 * A vertical translation of a plan.
 * Parameter dy: The rise, metres.
 * Returns: The carry.
 */
function translate(dy: number): IAutoMovieMotionHumanSupportCarry.ICarry {
  return {
    point: (p: IAutoMovieVector3): IAutoMovieVector3 => ({ ...p, y: p.y + dy }),
    turn: { x: 0, y: 0, z: 0, w: 1 },
    yaw: 0,
  };
}

