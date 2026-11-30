import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieAffordance,
  IAutoMovieMotionClock,
  IAutoMovieMotionClockPhase,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanLieOnSurface,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../compose/internal/AutoMovieMotionHumanBase";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { motionClock } from "../../compose/internal/motionClock";
import { motionManner } from "../../compose/internal/motionManner";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";
import { HumanPropFrame } from "../../perform/internal/HumanPropFrame";
import { HumanFoot } from "../../posture/internal/HumanFoot";
import { HumanMaterialContact } from "../../posture/internal/HumanMaterialContact";
import { carryHumanPosture } from "../../posture/internal/carryHumanPosture";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanSampledCourse } from "../../posture/internal/prepareHumanSampledCourse";
import { prepareHumanShapeBlend } from "../../posture/internal/prepareHumanShapeBlend";
import { LieOnSurfaceData } from "./LieOnSurfaceData";
import { lieDownPoses } from "../../compose/floor/lieDownPoses";
import { lieOnSurfaceFits } from "./lieOnSurfaceFits";
import { lieOnSurfaceSeat } from "./lieOnSurfaceSeat";
import { lieOnSurfaceSite } from "./lieOnSurfaceSite";

/*
 * Lie on a raised support. Entered seated on a bed's or a sofa's long edge, the
 * trunk lowers onto the side that turns toward the head end (the body's left on
 * the edge whose left points there) while the legs swing up onto the surface,
 * then the body rolls onto its back; `rise` reverses the route from lying to
 * sitting on the edge, feet on the floor. The keys are `lieDown`'s side-lying
 * and supine postures (VanSant 1988 components, provisional angles) laid along
 * the surface's length, the hips on its midline with the head's room before
 * them. Lying, the root rests the body's lowest collision shape on the surface
 * (`knockdown.rest` raised to it); between the edge and the side the hips
 * travel on a straight line. A surface shorter than the body and `MARGIN`, or
 * narrower than the shoulders and twice `MARGIN`, is refused with the
 * dimension, as is a lie not entered seated.
 */
export const lieOnSurface: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLieOnSurface> =
  {
    name: "lieOnSurface",
    interrupts: {
      any: [
        { window: { start: "settled", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    plan: planLieOnSurface,
  };

/*
 * Lie on a raised support. Entered seated on a bed's or a sofa's long edge, the
 * trunk lowers onto the side that turns toward the head end (the body's left on
 * the edge whose left points there) while the legs swing up onto the surface,
 * then the body rolls onto its back; `rise` reverses the route from lying to
 * sitting on the edge, feet on the floor. The keys are `lieDown`'s side-lying
 * and supine postures (VanSant 1988 components, provisional angles) laid along
 * the surface's length, the hips on its midline with the head's room before
 * them. Lying, the root rests the body's lowest collision shape on the surface
 * (`knockdown.rest` raised to it); between the edge and the side the hips
 * travel on a straight line. A surface shorter than the body and `MARGIN`, or
 * narrower than the shoulders and twice `MARGIN`, is refused with the
 * dimension, as is a lie not entered seated.
 */
function planLieOnSurface(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLieOnSurface>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanLieOnSurface = context.params;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const hold: number = p.hold ?? 0;
  HumanBound.least("hold", hold, 0, "s");
  const rise: boolean = p.rise === true;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const seatedEntry: boolean = context.entry.supports.some(
    (s: IAutoMovieMotionHumanEntryState.ISupport): boolean => s.kind === "seat",
  );
  if (!rise && !seatedEntry)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "edge",
      value: p.edge,
      reason: "lying down onto a raised surface starts seated on its edge",
      fix: "sit on the edge first",
    });
  const reader: IAutoMovieMotionHumanPropReader = context.prop(p.prop);
  const surface: IAutoMovieAffordance = lieOnSurfaceSite(
    reader,
    p.surface ?? "surface",
    "surface",
  );
  const edge: IAutoMovieAffordance = lieOnSurfaceSite(reader, p.edge, "seat");
  const prepared: HumanMaterialContact.ISite | undefined =
    HumanMaterialContact.prepare(reader, surface.id, context.start);
  if (prepared === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "surface",
      value: surface.id,
      reason: "the site does not declare a lying face",
      fix: "use a dimensioned bed or bench surface",
    });
  // Bound after narrowing: the hoisted `materialContacts` below reads it.
  const material: HumanMaterialContact.ISite = prepared;
  const face: HumanMaterialContact.IFace = material.at(context.start);
  const bed: IAutoMovieRigidTransform = face.frame;
  const seat: IAutoMovieRigidTransform = HumanPropFrame.compose(
    reader.frame(context.start),
    frame(edge),
  );
  lieOnSurfaceFits(body, surface, LieOnSurfaceData.MARGIN);

  // The head end lies along the surface's -Z; the body lies onto the side that turns toward it.
  const head: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    bed.rotation,
    {
      x: 0,
      y: 0,
      z: -1,
    },
  );
  const out: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    seat.rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  const yaw: number = (Math.atan2(out.x, out.z) * 180) / Math.PI;
  const left: IAutoMovieVector3 = {
    x: Math.cos((yaw * Math.PI) / 180),
    y: 0,
    z: -Math.sin((yaw * Math.PI) / 180),
  };
  const side: AutoMovieHumanSide =
    AutoMovieEngineVector3.dot(left, head) >= 0 ? "left" : "right";
  const roll: number = side === "left" ? -90 : 90;
  function offset(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(posture),
      body.rest.get("hips")!,
    );
  }
  const reach: number = body.measure.stature - body.rest.get("hips")!.y;
  const lyingHips: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    bed.position,
    AutoMovieEngineVector3.scale(
      head,
      surface.depth! / 2 - LieOnSurfaceData.MARGIN - reach,
    ),
  );
  const entryHips: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    entry.root,
    offset(entry),
  );
  const along: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(
      rise ? entryHips : lyingHips,
      seat.position,
    ),
    head,
  );
  const seatedHips: IAutoMovieVector3 = rise
    ? AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          seat.position,
          AutoMovieEngineVector3.scale(head, along),
        ),
        {
          ...AutoMovieEngineVector3.scale(out, -LieOnSurfaceData.BEHIND),
          y: entryHips.y - bed.position.y,
        },
      )
    : entryHips;
  const perched: lieOnSurfaceSeat.IKey = lieOnSurfaceSeat.key(
    body,
    seatedHips.y,
    0,
  );
  const seated: IKey = {
    pose: rise
      ? perched.pose
      : { pitch: entry.pitch, roll: entry.roll, joints: entry.joints },
    yaw: rise ? yaw : entry.yaw,
    hips: seatedHips,
    lying: false,
    event: "seated",
  };
  const lateral: IKey = {
    pose: {
      ...lieDownPoses.POSES[side === "left" ? "lateralLeft" : "lateralRight"],
      pitch: -2,
      roll,
    },
    yaw,
    hips: lyingHips,
    lying: true,
    event: "lateral",
  };
  const supine: IKey = {
    pose: { ...lieDownPoses.POSES.supine, pitch: -90, roll },
    yaw,
    hips: lyingHips,
    lying: true,
    event: "supine",
  };
  const position: IAutoMovieMotionHumanLieOnSurface.Position =
    p.position ?? "supine";
  const lyingEntry: IKey = rise
    ? {
        pose: {
          pitch: entry.pitch,
          roll: entry.roll,
          joints: entry.joints,
        },
        yaw: entry.yaw,
        hips: entryHips,
        lying: true,
        event: position,
      }
    : seated;
  const keys: readonly IKey[] = rise
    ? position === "supine"
      ? [lyingEntry, lateral, seated]
      : [lyingEntry, seated]
    : position === "supine"
      ? [seated, lateral, supine]
      : [seated, lateral];
  const phases: IAutoMovieMotionClockPhase[] = [
    { name: rise ? "sitUp" : "lowering", seconds: LieOnSurfaceData.PHASE },
    ...keys.slice(1, -1).map(
      (k: IKey): IAutoMovieMotionClockPhase => ({
        name: k.event,
        seconds: LieOnSurfaceData.PHASE,
      }),
    ),
    { name: keys.at(-1)!.event, seconds: 0 },
    { name: "settled", seconds: hold },
  ];
  const clock: IAutoMovieMotionClock = motionManner.time(
    motionClock.sequence(phases),
    motionManner(context, p.manner),
    { holds: ["settled"] },
  );
  const progress: ReturnType<typeof motionClock.prepare>[] = keys
    .slice(1)
    .map(
      (_k: IKey, i: number): ReturnType<typeof motionClock.prepare> =>
        motionClock.prepare(clock, phases[i]!.name, phases[i + 1]!.name),
    );
  const blends: ((weight: number) => IAutoMovieMotionHumanPosture["joints"])[] =
    keys
      .slice(1)
      .map(
        (
          k: IKey,
          i: number,
        ): ((weight: number) => IAutoMovieMotionHumanPosture["joints"]) =>
          prepareHumanShapeBlend(keys[i]!.pose.joints, k.pose.joints),
      );
  const exterior: ReturnType<typeof HumanMaterialContact.preparePosture> =
    HumanMaterialContact.preparePosture(body);
  const torso: ReturnType<typeof HumanMaterialContact.preparePosture> =
    HumanMaterialContact.preparePosture(
      body,
      new Set<AutoMovieHumanoidBone>(["hips", "spine", "chest"]),
    );
  const headContact: ReturnType<typeof HumanMaterialContact.preparePosture> =
    HumanMaterialContact.preparePosture(
      body,
      new Set<AutoMovieHumanoidBone>(["head"]),
    );
  const vertical: number = AutoMovieEngineQuaternion.rotateVectorY(
    bed.rotation,
    HumanMaterialContact.NORMAL,
  );
  if (vertical < 1 - 1e-12)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "surface",
      value: surface.id,
      reason: "the lying route requires a level receiving face",
      fix: "place the lying surface level",
    });
  function posed(index: number, u: number): IAutoMovieMotionHumanPosture {
    const a: IKey = keys[index]!;
    const b: IKey = keys[index + 1]!;
    // The whole body turns on the shortest rotation between the keys' own tilts, whatever chart each was written in.
    return {
      root: { x: 0, y: 0, z: 0 },
      ...humanPostureHeading.angles(
        AutoMovieEngineQuaternion.slerp(
          humanPostureHeading({
            yaw: a.yaw,
            pitch: a.pose.pitch,
            roll: a.pose.roll,
          }),
          humanPostureHeading({
            yaw: b.yaw,
            pitch: b.pose.pitch,
            roll: b.pose.roll,
          }),
          u,
        ),
      ),
      joints: blends[index]!(u),
      limbs: {},
    };
  }
  // Set the body against actual material within the face. A limb hanging
  // beyond its perimeter cannot raise the torso.
  function height(posture: IAutoMovieMotionHumanPosture): number {
    const held: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
      torso(posture, face);
    const low: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
      exterior(posture, face);
    if (held === undefined || low === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "surface",
        value: surface.id,
        reason: "the lying torso misses the surface",
        fix: "move closer to the center of a wider bed",
      });
    return posture.root.y - low.clearance;
  }
  function positioned(
    posture: IAutoMovieMotionHumanPosture,
    hips: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPosture {
    return {
      ...posture,
      root: AutoMovieEngineVector3.subtract(hips, offset(posture)),
    };
  }
  function atKey(index: number, u: number): number {
    const key: IKey = keys[index + u]!;
    const posture: IAutoMovieMotionHumanPosture = positioned(
      posed(index, u),
      key.hips,
    );
    return key.lying && !(rise && index === 0 && u === 0)
      ? height(posture)
      : posture.root.y;
  }
  const heights: readonly [number, number][] = progress.map(
    (_, index: number): [number, number] => [atKey(index, 0), atKey(index, 1)],
  );
  function placed(index: number, u: number): IAutoMovieMotionHumanPosture {
    return positioned(
      posed(index, u),
      AutoMovieEngineVector3.lerp(keys[index]!.hips, keys[index + 1]!.hips, u),
    );
  }
  const risingHeight: readonly (((share: number) => number[]) | undefined)[] =
    progress.map(
      (_, index: number): ((share: number) => number[]) | undefined =>
        keys[index]!.lying && keys[index + 1]!.lying
          ? prepareHumanSampledCourse({
              from: 0,
              to: 1,
              sample: (u: number): readonly number[] => [
                rise && index === 0 && u === 0
                  ? heights[index]![0]
                  : height(placed(index, u)),
              ],
              tolerance: { kind: "absolute", absolute: 0.0005 },
              step: 1 / 120,
            })
          : undefined,
    );
  function staged(seconds: number): IAutoMovieMotionHumanPosture {
    let index: number = 0;
    let u: number = progress[0]!.progress(seconds);
    for (let i: number = 1; i < progress.length; ++i)
      if (progress[i]!.progress(seconds) > 0) {
        index = i;
        u = progress[i]!.progress(seconds);
      }
    const posture: IAutoMovieMotionHumanPosture = placed(index, u);
    const [a, b]: readonly [number, number] = heights[index]!;
    posture.root.y = risingHeight[index]?.(u)[0] ?? a + (b - a) * u;
    return posture;
  }
  const duration: number = clock.duration;
  const lying: IAutoMovieMotionHumanPrimitive = {
    channels: [
      "root",
      "trunk",
      "head",
      "leftLeg",
      "rightLeg",
      "leftArm",
      "rightArm",
    ],
    reads: [],
    from: 0,
    to: duration,
    write: (
      _: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): IAutoMovieMotionHumanPosture =>
      carryHumanPosture(
        staged(seconds),
        bed,
        material.at(context.start + seconds).frame,
      ),
  };
  const turned: number = clock.at(phases[1]!.name) / duration;
  const support: IAutoMovieMotionHumanContactWindow.Support = {
    kind: "prop",
    subject: p.prop,
    point: p.edge,
  };
  const lateralRegion: AutoMovieHumanoidRegion =
    side === "left" ? "ribsLeft" : "ribsRight";
  const holdAt: number = clock.at(keys.at(-1)!.event) / duration;
  function materialContacts(
    from: number,
    to: number,
    region: AutoMovieHumanoidRegion,
    exact: boolean,
  ): IAutoMovieMotionHumanContactWindow[] {
    const value: IAutoMovieMotionHumanPosture = staged(from * duration);
    const hull: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
      torso(value, face);
    const cap: IAutoMovieMotionHumanContactWindow.IMaterial | undefined = exact
      ? headContact(value, face)
      : undefined;
    function near(
      bearing: IAutoMovieMotionHumanContactWindow.IMaterial | undefined,
    ): bearing is IAutoMovieMotionHumanContactWindow.IMaterial {
      return (
        bearing !== undefined &&
        Math.abs(bearing.clearance) <= HumanFoot.BEARING
      );
    }
    return [
      ...(near(hull)
        ? [
            {
              part:
                region === "upperBack" ? ("back" as const) : ("chest" as const),
              kind: "lie" as const,
              region,
              from,
              to,
              support: material.support,
              ...(exact ? { material: hull } : {}),
            },
          ]
        : []),
      ...(near(cap)
        ? [
            {
              part: "head" as const,
              kind: "bear" as const,
              region: "headBack" as const,
              from,
              to,
              support: material.support,
              material: cap,
            },
          ]
        : []),
    ];
  }
  const contacts: IAutoMovieMotionHumanContactWindow[] = rise
    ? [
        ...materialContacts(
          0,
          turned,
          position === "supine" ? "upperBack" : lateralRegion,
          false,
        ),
        { part: "seat", kind: "seat", from: turned, to: 1, support },
        ...(perched.planted ? (["leftFoot", "rightFoot"] as const) : []).map(
          (
            part: PlanLieOnSurfaceContactsPart,
          ): IAutoMovieMotionHumanContactWindow => ({
            part,
            kind: "plant",
            from: clock.at(keys.at(-1)!.event) / duration,
            to: 1,
            support: { kind: "ground" },
          }),
        ),
      ]
    : [
        { part: "seat", kind: "seat", from: 0, to: turned, support },
        ...(holdAt > turned
          ? materialContacts(turned, holdAt, lateralRegion, false)
          : []),
        ...materialContacts(
          holdAt,
          1,
          position === "supine" ? "upperBack" : lateralRegion,
          true,
        ),
      ];
  const planned: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: AutoMovieMotionHumanBase.still(duration, entry, contacts),
    clock,
    contact: "settled",
    primitives: [lying],
  });
  return {
    ...planned,
    base: rise ? { kind: "seated" } : { kind: "lying" },
  };
}
/*
 * An affordance's local frame.
 */
function frame(a: IAutoMovieAffordance): IAutoMovieRigidTransform {
  return { position: a.frame.translation, rotation: a.frame.rotation };
}

/*
 * One key of the route: the body's tilt and joints, the hips' world point and
 * the event that names its arrival.
 */
interface IKey {
  /*
   * The tilt and the joints.
   */
  pose: IAutoMovieMotionHumanLieDown.IPose;

  /*
   * The heading the tilt is written under, degrees.
   */
  yaw: number;

  /*
   * The hips joint's world point.
   */
  hips: IAutoMovieVector3;

  /*
   * Whether the body lies on the surface at this key.
   */
  lying: boolean;

  /*
   * The arrival's event name.
   */
  event: string;
}

/*
 * The alternatives of `PlanLieOnSurfaceContactsPart`'s site.
 */
type PlanLieOnSurfaceContactsPart = "leftFoot" | "rightFoot";
