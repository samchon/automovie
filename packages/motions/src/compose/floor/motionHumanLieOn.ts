import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { carryHumanPosture } from "../../posture/internal/carryHumanPosture";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanSampledTrajectory } from "../../posture/internal/prepareHumanSampledTrajectory";
import { prepareHumanShapeBlend } from "../../posture/internal/prepareHumanShapeBlend";
import { lieOnSurfaceFits } from "./lieOnSurfaceFits";
import { lieOnSurfaceSite } from "./lieOnSurfaceSite";
import { lieOnSurfaceSeatKey } from "./lieOnSurfaceSeat";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import type { ILieOnSurfaceSeatKey } from "./lieOnSurfaceSeat";
import { LIE_DOWN_POSES_POSES } from "./lieDownPoses";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import type { IHumanMaterialContactFace } from "../../posture/internal/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../../posture/internal/IHumanMaterialContactSite";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../../posture/internal/HUMAN_MATERIAL_CONTACT_NORMAL";
import { humanMaterialContactPrepare } from "../../posture/internal/humanMaterialContactPrepare";
import { humanMaterialContactStill } from "../../posture/internal/humanMaterialContactStill";
import { humanMaterialContactPreparePosture } from "../../posture/internal/humanMaterialContactPreparePosture";
import type { IHumanPlan } from "../prepared/IHumanPlan";

/*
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
  const prepared: IHumanMaterialContactSite | undefined =
    humanMaterialContactPrepare(reader, surface.id, context.start);
  if (prepared === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "surface",
      value: surface.id,
      reason: "the site does not declare a lying face",
      fix: "use a dimensioned bed or bench surface",
    });
  const material: IHumanMaterialContactSite = humanMaterialContactStill(
    reader,
    prepared,
    context.start,
    context.start + props.phases.duration,
  );
  const face: IHumanMaterialContactFace = material.at(context.start);
  const bed: IAutoMovieRigidTransform = face.frame;
  const seat: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.compose(
    reader.frame(context.start),
    { position: edge.frame.translation, rotation: edge.frame.rotation },
  );
  lieOnSurfaceFits(body, surface, MARGIN);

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
  function offset(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(posture),
      body.rest.get("hips")!,
    );
  }
  const reach: number = body.measure.stature - body.rest.get("hips")!.y;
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
  const perched: ILieOnSurfaceSeatKey = lieOnSurfaceSeatKey(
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
  };
  const lateral: IKey = {
    pose: {
      ...LIE_DOWN_POSES_POSES[side === "left" ? "lateralLeft" : "lateralRight"],
      pitch: -2,
      roll,
    },
    yaw,
    hips: lyingHips,
    lying: true,
  };
  const supine: IKey = {
    pose: { ...LIE_DOWN_POSES_POSES.supine, pitch: -90, roll },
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
  if (props.at.length !== keys.length - 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "at",
      value: props.at.length,
      feasible: {
        kind: "range",
        minimum: keys.length - 1,
        maximum: keys.length - 1,
        unit: "",
        whole: true,
      },
      reason: `this route reaches ${keys.length - 1} postures after its entry, and ${props.at.length} arrival instants were named`,
      fix: "name one arrival instant per posture of the route",
    });
  const duration: number = props.phases.duration;
  const names: readonly Instant[] = [props.from, ...props.at];
  const times: number[] = names.map((name: Instant): number =>
    props.phases.at(name),
  );
  const progress: ((seconds: number) => number)[] = props.at.map(
    (name: Instant, i: number): ((seconds: number) => number) => {
      if (times[i + 1]! <= times[i]!)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "at",
          value: name,
          reason: "an arrival does not follow the previous posture",
          fix: "name the transition's arrivals in increasing time order",
        });
      return (seconds: number): number =>
        props.phases.share(names[i]!, name, seconds);
    },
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
  const exterior: (
    posture: IAutoMovieMotionHumanPosture,
    face: IHumanMaterialContactFace,
  ) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
    humanMaterialContactPreparePosture(body);
  const torso: (
    posture: IAutoMovieMotionHumanPosture,
    face: IHumanMaterialContactFace,
  ) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
    humanMaterialContactPreparePosture(
      body,
      new Set<AutoMovieHumanoidBone>(["hips", "spine", "chest"]),
    );
  const headContact: (
    posture: IAutoMovieMotionHumanPosture,
    face: IHumanMaterialContactFace,
  ) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined =
    humanMaterialContactPreparePosture(
      body,
      new Set<AutoMovieHumanoidBone>(["head"]),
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
  function posed(index: number, u: number): IAutoMovieMotionHumanPosture {
    const a: IKey = keys[index]!;
    const b: IKey = keys[index + 1]!;
    // The whole body turns on the shortest rotation between the keys' own
    // tilts, whatever chart each was written in.
    return {
      root: { x: 0, y: 0, z: 0 },
      ...humanPostureHeadingAngles(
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
          ? prepareHumanSampledTrajectory({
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
    while (index + 1 < progress.length && seconds > times[index + 1]!) ++index;
    const u: number = progress[index]!(seconds);
    const posture: IAutoMovieMotionHumanPosture = placed(index, u);
    const [a, b]: readonly [number, number] = heights[index]!;
    posture.root.y = risingHeight[index]?.(u)[0] ?? a + (b - a) * u;
    return posture;
  }
  const turned: number = times[1]! / duration;
  const support: IAutoMovieMotionHumanContactWindow.ISupport = {
    kind: "prop",
    subject: props.prop,
    point: props.edge,
  };
  const lateralRegion: AutoMovieHumanoidRegion =
    side === "left" ? "ribsLeft" : "ribsRight";
  const holdAt: number = times.at(-1)! / duration;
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
        Math.abs(bearing.clearance) <= HUMAN_FOOT_BEARING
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
            part: "leftFoot" | "rightFoot",
          ): IAutoMovieMotionHumanContactWindow => ({
            part,
            kind: "plant",
            from: holdAt,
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
  return {
    duration,
    events: [],
    contacts,
    posture: (seconds: number): IAutoMovieMotionHumanPosture => {
      const t: number = Math.min(duration, Math.max(0, seconds));
      return carryHumanPosture(
        staged(t),
        bed,
        material.at(context.start + t).frame,
      );
    },
    base: rise ? { kind: "seated" } : { kind: "lying" },
  };
}

/*
 * The room left past the body's head and to either side on the surface,
 * metres: provisional, missing the margin people keep from a bed's edges.
 */
const MARGIN: number = 0.05;

/*
 * How far behind the seat's edge the hips sit when rising onto it, metres:
 * provisional, missing the seated depth of a person perched on a bed's edge.
 */
const BEHIND: number = 0.15;

/*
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
