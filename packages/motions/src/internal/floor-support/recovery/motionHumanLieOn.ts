import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../../material-contact/geometry/HUMAN_MATERIAL_CONTACT_NORMAL";
import type { IHumanMaterialContactFace } from "../../material-contact/geometry/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../../material-contact/geometry/IHumanMaterialContactSite";
import type {
  IHumanMaterialContactSnapshot,
} from "../../material-contact/site/IHumanMaterialContactSnapshot";
import type {
  IHumanPreparedMaterialContactSite,
} from "../../material-contact/site/IHumanPreparedMaterialContactSite";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { prepareCarryHumanPosture } from "../../body-kinematics/prepareCarryHumanPosture";
import {
  prepareHumanMaterialContact,
} from "../../material-contact/site/prepareHumanMaterialContact";
import { prepareHumanMaterialContactPosture } from "../../material-contact/posture/prepareHumanMaterialContactPosture";
import { prepareHumanMaterialContactStill } from "../../material-contact/site/prepareHumanMaterialContactStill";
import { prepareHumanSampledTrajectory } from "../../posture-curves/sampling/prepareHumanSampledTrajectory";
import { prepareHumanShapeBlend } from "../../pose-shape-blend/prepareHumanShapeBlend";
import {
  readHumanMaterialContactSnapshot,
} from "../../material-contact/site/readHumanMaterialContactSnapshot";
import { prepareMotionIntervalLinear } from "../../phase-clock/prepareMotionIntervalLinear";
import type { IHumanPlan } from "../../action-preparation/IHumanPlan";
import { LIE_DOWN_POSES } from "./LIE_DOWN_POSES";
import { prepareLieOnSurfaceFits } from "./prepareLieOnSurfaceFits";
import type { ILieOnSurfaceSeatKey } from "./ILieOnSurfaceSeatKey";
import { prepareLieOnSurfaceSeatKey } from "./prepareLieOnSurfaceSeatKey";
import { lieOnSurfaceSite } from "./lieOnSurfaceSite";

/**
 * The base plan of a transition between sitting on a raised surface's long
 * edge and lying on it (`AutoMovieMotionHumanBase.lieOn`).
 *
 * Lying down, the trunk lowers onto the side that turns toward the head end
 * (the body's left on the edge whose left points there) while the legs swing
 * up onto the surface, then the body rolls onto its back; rising reverses the
 * route from lying to sitting on the edge, feet on the floor. The keys are the
 * floor's side-lying and supine postures (`lieDownPoses`, VanSant 1988
 * components) laid along the surface's length, the hips on its midline with
 * the head's room before them, the body turning on the shortest rotation
 * between the keys' tilts. Lying, the body rests on the surface's material
 * face: the root's height puts the lowest collider on it, the torso required
 * to bear on the face; between the edge and the side the hips travel on a
 * straight line. A moving surface carries the body with it.
 * Parameter context: The occurrence's context.
 * Parameter props: The phases, the prop's surface and edge, the position, the
 * direction, the start and the arrivals.
 * Returns: The base plan, lying or seated.
 * `base` on `edge` for a lie down not entered seated; `affordance` for a
 * surface or edge the prop does not declare, a surface with no lying face or
 * not level; the dimension's refusal for a surface shorter than the body and
 * `MARGIN` or narrower than the shoulders and twice `MARGIN`; `reach` on
 * `surface` when the torso misses it; `parameter` on `at` for a count of
 * arrivals the route does not have.
 */
export function motionHumanLieOn<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ILieOn<Instant>,
): IHumanPlan {
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const rise: boolean = props.rise === true;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const seatedEntry: boolean = context.entry.supports.some(
    (s: IAutoMovieMotionHumanEntryState.ISupport): boolean => s.kind === "seat",
  );
  if (!rise && !seatedEntry)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "edge",
      value: props.edge,
      reason: "lying down onto a raised surface starts seated on its edge",
      fix: "sit on the edge first",
    });
  const reader: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
  const surface: IAutoMovieAffordance = lieOnSurfaceSite(
    reader,
    props.surface ?? "surface",
    "surface",
  );
  const edge: IAutoMovieAffordance = lieOnSurfaceSite(
    reader,
    props.edge,
    "seat",
  );
  const { offset: film } = context;
  const { end } = props.phases;
  const openingMaterial: IHumanMaterialContactSnapshot =
    readHumanMaterialContactSnapshot(reader, film);
  const prepared: IHumanPreparedMaterialContactSite | undefined =
    prepareHumanMaterialContact(reader, surface.id)(film, openingMaterial);
  if (prepared === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "surface",
      value: surface.id,
      reason: "the site does not declare a lying face",
      fix: "use a dimensioned bed or bench surface",
    });
  const face: IHumanMaterialContactFace = prepared.opening();
  const material: IHumanMaterialContactSite = prepareHumanMaterialContactStill(
    reader,
    prepared,
  )(film, film + end, face);
  const bed: IAutoMovieRigidTransform = face.frame;
  const carry: ReturnType<typeof prepareCarryHumanPosture> =
    prepareCarryHumanPosture(bed);
  const seat: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(
    openingMaterial.frame,
  )({ position: edge.frame.translation, rotation: edge.frame.rotation });
  prepareLieOnSurfaceFits(body, MARGIN)(surface);

  // The head end lies along the surface's -Z; the body lies onto the side
  // that turns toward it.
  const head: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    bed.rotation,
    { x: 0, y: 0, z: -1 },
  );
  const out: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    seat.rotation,
    { x: 0, y: 0, z: 1 },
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
  const hipsRest: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.hips]!;
  function offset(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(posture),
      hipsRest,
    );
  }
  const reach: number = body.measure.stature - hipsRest.y;
  const lyingHips: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    bed.position,
    AutoMovieEngineVector3.scale(head, surface.depth! / 2 - MARGIN - reach),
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
          ...AutoMovieEngineVector3.scale(out, -BEHIND),
          y: entryHips.y - bed.position.y,
        },
      )
    : entryHips;
  const perched: ILieOnSurfaceSeatKey = prepareLieOnSurfaceSeatKey(body)(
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
  };
  const lateral: IKey = {
    pose: {
      ...(side === "left"
        ? LIE_DOWN_POSES.lateralLeft
        : LIE_DOWN_POSES.lateralRight),
      pitch: -2,
      roll,
    },
    yaw,
    hips: lyingHips,
    lying: true,
  };
  const supine: IKey = {
    pose: { ...LIE_DOWN_POSES.supine, pitch: -90, roll },
    yaw,
    hips: lyingHips,
    lying: true,
  };
  const position: "supine" | "lateral" = props.position ?? "supine";
  const lyingEntry: IKey = rise
    ? {
        pose: { pitch: entry.pitch, roll: entry.roll, joints: entry.joints },
        yaw: entry.yaw,
        hips: entryHips,
        lying: true,
      }
    : seated;
  const keys: readonly IKey[] = rise
    ? position === "supine"
      ? [lyingEntry, lateral, seated]
      : [lyingEntry, seated]
    : position === "supine"
      ? [seated, lateral, supine]
      : [seated, lateral];
  if (props.times.length !== keys.length - 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "at",
      value: props.times.length,
      feasible: {
        kind: "range",
        minimum: keys.length - 1,
        maximum: keys.length - 1,
        unit: "",
        whole: true,
      },
      reason: `this route reaches ${keys.length - 1} postures after its entry, and ${props.times.length} arrival instants were named`,
      fix: "name one arrival instant per posture of the route",
    });
  // Each stage's instants resolved once, where they enter.
  const opening: number = props.phases.time(props.start);
  const arrivals: number[] = props.times.map((name: Instant): number =>
    props.phases.time(name),
  );
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const clocks: IClock[] = arrivals.map((arrival: number, i: number): IClock => {
    const start: number = i === 0 ? opening : arrivals[i - 1]!;
    if (arrival <= start)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "at",
        value: props.times[i]!,
        reason: "an arrival does not follow the previous posture",
        fix: "name the transition's arrivals in increasing time order",
      });
    const progress: (t: number) => number = prepareMotionIntervalLinear(
      start,
      arrival,
    );
    return { start, ratio: (t: number): number => share(progress(t)) };
  });
  const contact = material.prepareContact();
  const exterior = prepareHumanMaterialContactPosture(
    body,
    material,
    body.colliders.bones,
    contact,
  );
  const torso = prepareHumanMaterialContactPosture(
    body,
    material,
    ["hips", "spine", "chest"],
    contact,
  );
  const headContact = prepareHumanMaterialContactPosture(
    body,
    material,
    ["head"],
    contact,
  );
  const vertical: number = AutoMovieEngineQuaternion.rotateVectorY(
    bed.rotation,
    HUMAN_MATERIAL_CONTACT_NORMAL,
  );
  if (vertical < 1 - 1e-12)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "surface",
      value: surface.id,
      reason: "the lying route requires a level receiving face",
      fix: "place the lying surface level",
    });
  function preparePosed(
    a: IKey,
    b: IKey,
  ): (ratio: number) => IAutoMovieMotionHumanPosture {
    // The whole body turns on the shortest rotation between the keys' own
    // tilts, whatever chart each was written in.
    const turn: (u: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(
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
      );
    const blend: (weight: number) => IAutoMovieMotionHumanPosture["joints"] =
      prepareHumanShapeBlend(a.pose.joints, b.pose.joints);
    return (ratio: number): IAutoMovieMotionHumanPosture => ({
      root: { x: 0, y: 0, z: 0 },
      ...humanPostureHeadingAngles(turn(ratio)),
      joints: blend(ratio),
      limbs: {},
    });
  }
  // Set the body against actual material within the face. A limb hanging
  // beyond its perimeter cannot raise the torso.
  function height(posture: IAutoMovieMotionHumanPosture): number {
    const held: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
      torso(posture, bed);
    const low: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
      exterior(posture, bed);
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
  function prepareStage(clock: IClock, i: number): IStage {
    const a: IKey = keys[i]!;
    const b: IKey = keys[i + 1]!;
    const posed: (ratio: number) => IAutoMovieMotionHumanPosture = preparePosed(
      a,
      b,
    );
    // A rise leaves from the height it lies at.
    const left: boolean = rise && i === 0;
    const first: IAutoMovieMotionHumanPosture = positioned(posed(0), a.hips);
    const from: number = a.lying && !left ? height(first) : first.root.y;
    const last: IAutoMovieMotionHumanPosture = positioned(posed(1), b.hips);
    const to: number = b.lying ? height(last) : last.root.y;
    const hips: (u: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(a.hips, b.hips);
    return {
      start: clock.start,
      ratio: clock.ratio,
      from,
      to,
      lying: a.lying && b.lying,
      left,
      placed: (ratio: number): IAutoMovieMotionHumanPosture =>
        positioned(posed(ratio), hips(ratio)),
    };
  }
  // The posture at a stage's time, its root at the stage's height.
  function prepareStaged(stage: IStage): (t: number) => IAutoMovieMotionHumanPosture {
    const { ratio, from, to, left, placed }: IStage = stage;
    const span: number = to - from;
    const rising: (ratio: number) => number = stage.lying
      ? first(
          prepareHumanSampledTrajectory({
            start: 0,
            end: 1,
            sample: (u: number): readonly number[] => [
              left && u === 0 ? from : height(placed(u)),
            ],
            tolerance: { kind: "absolute", absolute: 0.0005 },
            step: 1 / 120,
          }),
        )
      : (u: number): number => from + span * u;
    return (t: number): IAutoMovieMotionHumanPosture => {
      const u: number = ratio(t);
      const posture: IAutoMovieMotionHumanPosture = placed(u);
      return { ...posture, root: { ...posture.root, y: rising(u) } };
    };
  }
  const stages: IStage[] = clocks.map(prepareStage);
  const reads: ((t: number) => IAutoMovieMotionHumanPosture)[] = stages.map(
    prepareStaged,
  );
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      stages.length,
      (i: number): number => stages[i]!.start,
    );
  function staged(t: number): IAutoMovieMotionHumanPosture {
    return reads[Math.max(0, after(t) - 1)]!(t);
  }
  const turned: number = arrivals[0]! / end;
  const support: IAutoMovieMotionHumanContactWindow.ISupport = {
    kind: "prop",
    subject: props.prop,
    point: props.edge,
  };
  const lateralRegion: AutoMovieHumanoidRegion =
    side === "left" ? "ribsLeft" : "ribsRight";
  const holdAt: number = arrivals.at(-1)! / end;
  function materialContacts(
    start: number,
    until: number,
    region: AutoMovieHumanoidRegion,
    exact: boolean,
  ): IAutoMovieMotionHumanContactWindow[] {
    const value: IAutoMovieMotionHumanPosture = staged(start * end);
    const hull: IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
      torso(value, bed);
    const cap: IAutoMovieMotionHumanContactWindow.IMaterial | undefined = exact
      ? headContact(value, bed)
      : undefined;
    return [
      ...(near(hull)
        ? [
            {
              part:
                region === "upperBack" ? ("back" as const) : ("chest" as const),
              kind: "lie" as const,
              region,
              start,
              end: until,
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
              start,
              end: until,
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
        { part: "seat", kind: "seat", start: turned, end: 1, support },
        ...(perched.planted ? (["leftFoot", "rightFoot"] as const) : []).map(
          (
            part: "leftFoot" | "rightFoot",
          ): IAutoMovieMotionHumanContactWindow => ({
            part,
            kind: "plant",
            start: holdAt,
            end: 1,
            support: { kind: "ground" },
          }),
        ),
      ]
    : [
        { part: "seat", kind: "seat", start: 0, end: turned, support },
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
  return {
    end,
    events: [],
    contacts,
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const held: number = Math.min(end, Math.max(0, t));
      return carry(staged(held))(material.at(film + held).frame);
    },
    base: rise ? { kind: "seated" } : { kind: "lying" },
  };
}

/**
 * The room left past the body's head and to either side on the surface,
 * metres: provisional, missing the margin people keep from a bed's edges.
 */
const MARGIN: number = 0.05;

/**
 * How far behind the seat's edge the hips sit when rising onto it, metres:
 * provisional, missing the seated depth of a person perched on a bed's edge.
 */
const BEHIND: number = 0.15;

/**
 * Whether a material bears.
 */
function near(
  bearing: IAutoMovieMotionHumanContactWindow.IMaterial | undefined,
): bearing is IAutoMovieMotionHumanContactWindow.IMaterial {
  return (
    bearing !== undefined && Math.abs(bearing.clearance) <= HUMAN_FOOT_BEARING
  );
}

/**
 * The one value of a reader of one channel.
 */
function first(
  read: (ratio: number) => number[],
): (ratio: number) => number {
  return (ratio: number): number => read(ratio)[0]!;
}

/**
 * One stage's clock: where it starts, seconds, and its ratio at a time.
 */
interface IClock {
  start: number;
  ratio: (t: number) => number;
}

/**
 * One stage of the route: its clock, the root's heights at its two keys,
 * whether it lies at both, whether it leaves from the entry's lying height, and
 * its posture at a ratio.
 */
interface IStage extends IClock {
  from: number;
  to: number;
  lying: boolean;
  left: boolean;
  placed: (ratio: number) => IAutoMovieMotionHumanPosture;
}

/**
 * One key of the route: the body's tilt and joints, the heading they are
 * written under, the hips joint's world point and whether the body lies on
 * the surface there.
 */
interface IKey {
  pose: IAutoMovieMotionHumanLieDown.IPose;
  yaw: number;
  hips: IAutoMovieVector3;
  lying: boolean;
}
