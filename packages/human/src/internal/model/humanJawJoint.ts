import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanBodyAnatomySexOf } from "../body-anatomy/body-anatomy/humanBodyAnatomySexOf";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { humanMouthArch } from "../head/mouth-arch/humanMouthArch";
import { humanMouthArchPlace } from "../head/mouth-arch/humanMouthArchPlace";
import { humanBiteClearance } from "../head/mouth-construction/humanBiteClearance";
import { humanToothLabialProfile } from "../head/mouth-construction/humanToothLabialProfile";
import { resolveHumanDentition } from "../head/mouth-prior/resolveHumanDentition";
import { humanMouthAccuracy } from "../head/mouth/humanMouthAccuracy";
import { measureHumanHead } from "../profile-loft/face/measureHumanHead";
import { HUMAN_HEAD_FORM } from "../profile-loft/limb/HUMAN_HEAD_FORM";
import { HUMAN_HEAD_SITES } from "../profile-loft/limb/HUMAN_HEAD_SITES";
import { placeHumanNeckMiddle } from "../profile-loft/limb/placeHumanNeckMiddle";
import { prepareHumanLimbTube } from "../profile-loft/limb/prepareHumanLimbTube";
import { noteHumanGirths } from "../profile-loft/noteHumanGirths";
import { readHumanJoint } from "../profile-loft/readHumanJoint";
import type { IHumanJawRig } from "../skin-rig/IHumanJawRig";
import { humanJawConstraint } from "../skin-rig/humanJawConstraint";
import { HUMAN_SKIN_FACE_AXES } from "../skin-rig/HUMAN_SKIN_FACE_AXES";
import { deriveHumanJawRig } from "../skin-rig/deriveHumanJawRig";
import { prepareHumanThinPlateSpline } from "../thin-plate-spline/prepareHumanThinPlateSpline";
import type { IHumanJawJoint } from "./IHumanJawJoint";
import { humanFinding } from "./humanFinding";
import { readHumanSkinJoints } from "./readHumanSkinJoints";

/**
 * Find the joint of a person's jaw that the prepared skin will have, without
 * building the skin.
 *
 * The head is laid from the same measures round the same bind stations, and the
 * teeth stand behind its lips as in the skin.
 *
 * @param producer Product that asks for the joint. The findings name it.
 */
export function humanJawJoint(
  { parameters, bind, construction }: Pick<
    IAutoMovieModelProducts.ISkinPreparation, "parameters" | "construction"
  > & {
    readonly bind: readonly IAutoMovieHumanSharedSkeleton.ILine[];
  },
  producer: string,
): IAutoMovieResult<IHumanJawJoint, ReturnType<typeof humanFinding>, null> {
  const read: ReturnType<typeof readHumanSkinJoints> = readHumanSkinJoints(
    bind,
    producer,
  );
  if (!read.success) return read;
  const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = read.value;
  const { x, y, z } = bind.flatMap(({ stations }) => stations).find((station) =>
    station.joints.includes("jaw"),
  )!.position;
  try {
    const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(
      parameters,
    );
    const head: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(
      parameters,
      measures,
    );
    // Locate stomion and labraleSuperius from the head landmarks and place only
    // the dental occlusion, skipping eyelid curves, lip-border Newton nets,
    // vestibule, oral cavity, and tongue crown slicing that the jaw hinge never reads.
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const { stomion, labraleSuperius } = locateJawLips(joints, measures, head, notes);
    const accuracy: number = humanMouthAccuracy(construction.accuracy);
    const sex: number = humanBodyAnatomySexOf(parameters) === "female" ? 1 : -1;
    const dentition = resolveHumanDentition(head.face.mouth.dentition, sex);
    const cant: number = Math.tan((dentition.occlusalCant * Math.PI) / 180);
    const labial: number = labraleSuperius[2] - dentition.upperLipThickness;
    const tip: number = stomion - dentition.incisorDisplay;
    const usual = dentition.upper.right.map(({ name, kind, ...own }, i) => {
      const other = dentition.upper.left[i]!;
      return {
        name,
        kind,
        width: (own.width + other.width) / 2,
        depth: (own.depth + other.depth) / 2,
        height: (own.height + other.height) / 2,
        neck: (own.neck + other.neck) / 2,
      };
    });
    const upperArch = humanMouthArch(usual, dentition.intermolarWidth, accuracy);
    const central = (at: number) =>
      humanMouthArchPlace(
        { right: usual.slice(0, 1), left: [] },
        upperArch,
        0,
        0,
        [at, tip],
        cant,
        0,
        "upper",
        accuracy,
      )[0]!;
    const probe = central(0);
    const offset: number = probe.neck[0] + probe.axis[0] * probe.crown.height;
    const profile: [number, number][] = humanToothLabialProfile(central(offset));
    const upperLipHeight: number = labraleSuperius[1] - stomion;
    const height: number = Math.max(
      profile.at(-1)![1],
      Math.min(profile[0]![1], stomion + upperLipHeight),
    );
    let k: number = 0;
    while (k + 2 < profile.length && profile[k + 1]![1] > height) ++k;
    const [x0, y0]: [number, number] = profile[k]!;
    const [x1, y1]: [number, number] = profile[k + 1]!;
    const start: number = labial - (x0 + ((x1 - x0) * (height - y0)) / (y1 - y0));
    const edge: [number, number] = [start + offset, tip];
    const teeth = [
      ...humanMouthArchPlace(dentition.upper, upperArch, 0, start, edge, cant, 0, "upper", accuracy),
      ...humanMouthArchPlace(dentition.lower, upperArch, dentition.overjet, start, edge, cant, dentition.overbite, "lower", accuracy),
    ];
    const drop: number = humanBiteClearance(teeth);
    for (const tooth of teeth) if (tooth.jaw === "lower") tooth.neck[1] -= drop;
    const jawJoint: AutoMovieVector3Tuple = joints.jaw!;
    const jawNotes: IAutoMovieConstructionDiagnostic[] = [];
    const jaw: IHumanJawRig = deriveHumanJawRig(
      { teeth, jaw: [jawJoint[2], jawJoint[1]], front: labraleSuperius[2], stomion },
      head,
      [z, y, -x],
      jawNotes,
    );
    const { flexion, abduction, twist } = HUMAN_SKIN_FACE_AXES.jaw;
    return {
      success: true,
      value: {
        pivot: { x, y, z },
        axes: { flexion: turn(flexion), abduction: turn(abduction), twist: turn(twist) },
        range: humanJawConstraint(jaw),
      },
      ...(jawNotes.length ? { warnings: jawNotes.map(({ contract, detail }) =>
        ({ ...humanFinding(producer, "reference", ["jaw"], contract, detail), severity: "warning" as const })) } : {}),
    };
  } catch (error) {
    if (error instanceof TypeError || !(error instanceof Error)) throw error;
    return {
      success: false,
      value: null,
      errors: [
        humanFinding(
          producer,
          "unsupported",
          ["jaw"],
          "a bind and measures that place the hinge of the jaw",
          error.message,
        ),
      ],
    };
  }
}

/** Forward, up and right become left, up and forward. */
function turn({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: 0 - z, y, z: x };
}

const METRES: number = 0.001;
const HELD: readonly number[] = [-0.1, 0.35, 0.8];
const ROUND: readonly number[] = [-90, -30, 30, 90];
const MAX_FORWARD_PITCH_DELTA: number = 0.25;

/** Locate stomion height and carried labraleSuperius without building face lookup nets. */
function locateJawLips(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
  measures: IAutoMovieHumanBodyMeasures,
  head: IAutoMovieHumanHeadIdentity,
  notes: IAutoMovieConstructionDiagnostic[],
): { readonly stomion: number; readonly labraleSuperius: AutoMovieVector3Tuple } {
  const neck: AutoMovieVector3Tuple = readHumanJoint(joints, "neck");
  const neckMiddle: AutoMovieVector3Tuple = placeHumanNeckMiddle(
    neck,
    readHumanJoint(joints, "atlas"),
  );
  const eye: AutoMovieVector3Tuple = readHumanJoint(joints, "leftEye");
  const inside = ({ up, ahead }: { readonly up: number; readonly ahead: number }): AutoMovieVector3Tuple =>
    [0, eye[1] + up * head.height, eye[2] + ahead * head.length];
  const tube = prepareHumanLimbTube(
    HUMAN_HEAD_FORM,
    [inside(HUMAN_HEAD_SITES.neck), inside(HUMAN_HEAD_SITES.neckMiddle), inside(HUMAN_HEAD_SITES.sella), inside(HUMAN_HEAD_SITES.crown)],
    [0, 0, 1],
    { ...measures, headCircumference: head.circumference },
    noteHumanGirths(notes, "head"),
  );
  const own = Object.fromEntries(
    Object.entries(HUMAN_HEAD_SITES.landmarks).map(([name, { place, direction }]) => [name, tube.at(place, direction)]),
  ) as Record<keyof typeof HUMAN_HEAD_SITES.landmarks, AutoMovieVector3Tuple>;
  const { goals, stomion } = measureHumanHead(own, eye, measures, head);
  const pairs: [AutoMovieVector3Tuple, AutoMovieVector3Tuple][] = Object.entries(goals)
    .map(([name, goal]) => [own[name as keyof typeof own], goal!]);
  pairs.push([[HUMAN_HEAD_SITES.eye * head.length, eye[1], eye[2]], eye]);
  // Match layHumanHead's cervical anchor rings so the TPS matches the prepared skin identically.
  const cervPitch: number = AutoMovieGeometryMath.atan2(
    neckMiddle[2] - neck[2],
    Math.max(1e-3, neckMiddle[1] - neck[1]),
  );
  const cranPitch0: number = AutoMovieGeometryMath.atan2(
    tube.frame(0).along[2],
    tube.frame(0).along[1],
  );
  const safePitch: number = Math.max(
    Math.min(0, cranPitch0),
    Math.min(cervPitch, cranPitch0 + MAX_FORWARD_PITCH_DELTA),
  );
  const cosP: number = AutoMovieGeometryMath.cos(safePitch);
  const sinP: number = AutoMovieGeometryMath.sin(safePitch);
  const mentonY: number = goals.menton![1];
  const gonionY: number = goals.gonion![1];
  for (const place of HELD) {
    const cFrame = tube.frame(place);
    const oy: number = neck[1] + place * (neckMiddle[1] - neck[1]);
    const oz: number = neck[2] + place * (neckMiddle[2] - neck[2]);
    const ring: [AutoMovieVector3Tuple, AutoMovieVector3Tuple][] = [];
    for (const turn of ROUND) {
      const raw: AutoMovieVector3Tuple = tube.at(place, turn);
      const dx: number = raw[0] - cFrame.origin[0];
      const dy: number = raw[1] - cFrame.origin[1];
      const dz: number = raw[2] - cFrame.origin[2];
      const localSide: number = dx * cFrame.side[0] + dy * cFrame.side[1] + dz * cFrame.side[2];
      const localFront: number = dx * cFrame.front[0] + dy * cFrame.front[1] + dz * cFrame.front[2];
      const targetPoint: AutoMovieVector3Tuple = [
        Math.abs(turn) === 90 ? 0 : localSide,
        oy - localFront * sinP,
        oz + localFront * cosP,
      ];
      if (turn > -90 && targetPoint[1] >= mentonY) continue;
      if (turn === -90 && targetPoint[1] >= gonionY) continue;
      ring.push([[Math.abs(turn) === 90 ? 0 : raw[0], raw[1], raw[2]], targetPoint]);
    }
    if (ring.length >= 3) pairs.push(...ring);
  }
  const source: AutoMovieVector3Tuple[] = [];
  const target: AutoMovieVector3Tuple[] = [];
  for (const [from, to] of pairs)
    for (const side of Math.abs(from[0]) < 1e-6 ? [1] : [1, -1]) {
      source.push([side * METRES * from[0], METRES * from[1], METRES * from[2]]);
      target.push([side * METRES * to[0], METRES * to[1], METRES * to[2]]);
    }
  const { map } = prepareHumanThinPlateSpline(source, target, 3);
  const ls: AutoMovieVector3Tuple = own.labraleSuperius;
  const [lx, ly, lz] = map(V.scale(ls, METRES), [0, 0, 0]);
  return { stomion, labraleSuperius: [lx! / METRES, ly! / METRES, lz! / METRES] };
}
