import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBodyTerms } from "../body-solve/IBodyTerms";
import { LONGEST_STEP } from "../human-gait/LONGEST_STEP";
import type { IBearing } from "./IBearing";
import type { IStanceLive } from "./IStanceLive";
import type { IStanceMeasure } from "./IStanceMeasure";
import type { IStancePlaces } from "./IStancePlaces";
import type { ISupportInput } from "./ISupportInput";
import type { ITrunkHold } from "./ITrunkHold";
import { footPoint } from "./footPoint";
import { holdTerms } from "./holdTerms";
import { twistSpan } from "./twistSpan";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Publish one bearing as a contact, with what its declaration leaves open.
 *
 * A foot or a hand that lands on no declared place may slide as far as its limb
 * steps and turn as far as its limb twists. One that has a place but no heading may
 * turn there. A pivoting foot turns freely.
 *
 * @param landing The body as the bearing starts.
 * @param patch The measured surface of a body that lies still.
 */
export function publishBearing(props: {
  input: ISupportInput;
  measure: IStanceMeasure | undefined;
  places: IStancePlaces;
  item: IBearing;
  landing: Pick<IStanceLive, "second" | "left" | "posture" | "bones" | "root">;
  patch: Reader.IContact["material"];
}): { contact: Reader.IContact; terms: IBodyTerms | undefined; point: IAutoMovieVector3 } {
  const { input: { row: { performer, action, interval }, rig, bones, entry }, measure, places, item, landing, patch } = props;
  const { part, region, start, end, limb } = item;
  const { feet, levels, hands, trunk, kept, floor } = places;
  const before: Reader.IContact | undefined = item.inherited ??
    (start === interval.start ? entry.find((contact: Reader.IContact): boolean => contact.part === part) : undefined);
  const later: boolean = start > interval.start && !kept.has(item);
  const side: AutoMovieHumanSide = part.startsWith("left") ? "left" : "right";

  let point: IAutoMovieVector3 = ORIGIN;
  let socket: Reader.IContact["socket"];
  let material: Reader.IContact["material"] = item.material ?? patch;
  let support: Reader.IContact["support"] | undefined = item.support ?? before?.support;
  let bone: IAutoMovieRigidTransform | undefined;
  let face: IAutoMovieRigidTransform | undefined;
  let limits: { slide: number; twist: AutoMovieHumanoidBone } | undefined;
  const level: IAutoMovieRigidTransform | undefined = levels.get(item);
  const hand = hands.get(item);
  const hold: ITrunkHold | undefined = trunk.get(item);
  if (level) {
    const name: ReturnType<typeof footPoint> = footPoint(item);
    const local: IAutoMovieVector3 = name === "sole" ? ORIGIN : measure!.feet[side][name];
    point = Rigid.preparePoint(level)(local);
    socket = name === "sole" ? { type: "point", point: Rigid.prepareLocalPoint(measure!.feet[side].ankle)(ORIGIN) } : name;
    bone = feet!.ankle(item, landing);
    face = { position: point, rotation: level.rotation };
    limits = { slide: LONGEST_STEP * measure!.body.hipHeight, twist: `${side}UpperLeg` };
  } else if (hand) {
    point = hand.face.position;
    if (item.site.startsWith("palmBearing")) socket = { type: "point", point: hand.contact };
    bone = hand.goal;
    face = hand.face;
    limits = { slide: armLength(bones, side), twist: `${side}LowerArm` };
  } else if (hold) {
    point = hold.face.position;
    if (hold.shin) {
      support = { kind: "ground", frame: hold.face, point: ORIGIN };
      material = readShin(hold.shin, landing, hold.face);
    }
  }
  const contact: Reader.IContact = item.inherited ? { ...item.inherited, end } : {
    performer, action, part, region, start, end, counterpart: null,
    support: support ?? { kind: "ground", height: later ? floor : point.y },
    kind: item.grip ? "grip" : item.pivot ? "pivot" : level ? "plant" : part === "seat" ? "seat" : part === "back" ? "lie" : "bear",
    socket, material, load: before?.load };
  let terms: IBodyTerms | undefined;
  if (bone && face && limits && limb && (later || item.pivot)) {
    const open: boolean = item.frame === undefined;
    const span: number = item.pivot ? 180 : twistSpan(rig, limits.twist);
    terms = holdTerms({ id: JSON.stringify([performer, action, part, start]), bone, face,
      ...(later && open && { slide: limits.slide }),
      ...((item.pivot || !item.headed) && { turn: { min: -span, max: span } }) });
  }
  return { contact, terms, point };
}

/** The measured points of a shin that lie on the floor. */
function readShin(
  shin: NonNullable<ITrunkHold["shin"]>, { root, bones }: Pick<IStanceLive, "root" | "bones">, face: IAutoMovieRigidTransform,
): Reader.IContact["material"] {
  const placed: IAutoMovieRigidTransform = Rigid.prepareCompose(root)(shin.read(bones));
  const world: (point: IAutoMovieVector3) => IAutoMovieVector3 = Rigid.preparePoint(placed);
  const local: (point: IAutoMovieVector3) => IAutoMovieVector3 = Rigid.prepareLocalPoint(face);
  const patch: IAutoMovieVector3[] = shin.patch.map((point: IAutoMovieVector3): IAutoMovieVector3 =>
    local({ ...world(point), y: face.position.y }));
  return { bone: shin.bone, point: ORIGIN, normal: { x: 0, y: 1, z: 0 }, clearance: shin.lowest(placed) - face.position.y,
    patch: patch.length ? Math3.prepareConvexHull2D()([ORIGIN, ...patch]) : undefined };
}

function armLength(bones: ISupportInput["bones"], side: AutoMovieHumanSide): number {
  const [shoulder, elbow, wrist] = (["UpperArm", "LowerArm", "Hand"] as const).map((name) =>
    bones[Index[`${side}${name}`]]!.worldPosition);
  return V.distance(shoulder!, elbow!) + V.distance(elbow!, wrist!);
}
