import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParts,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanBodyAnatomySexOf } from "../body-anatomy/body-anatomy/humanBodyAnatomySexOf";
import type { IHumanHeadLandmarks } from "../head/IHumanHeadLandmarks";
import type { IHumanSkeletonLaw } from "../head/IHumanSkeletonLaw";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { humanHeadJointsOf } from "../head/head-joints/humanHeadJointsOf";
import type { IHumanHeadMidline } from "../head/head-landmarks/IHumanHeadMidline";
import { humanHeadLandmarksOf } from "../head/head-landmarks/humanHeadLandmarksOf";
import { humanHeadMidlineOf } from "../head/head-landmarks/humanHeadMidlineOf";
import { humanMouthAccuracy } from "../head/mouth/humanMouthAccuracy";
import { placeHumanMouthTeeth } from "../head/mouth/placeHumanMouthTeeth";
import type { IHumanHead } from "../profile-loft/face/IHumanHead";
import { floorHumanChin } from "../profile-loft/face/floorHumanChin";
import { layHumanHead } from "../profile-loft/face/layHumanHead";
import { prepareHumanFeatures } from "../profile-loft/face/prepareHumanFeatures";
import { prepareHumanHeadForm } from "../profile-loft/face/prepareHumanHeadForm";
import { prepareHumanLipProfile } from "../profile-loft/face/prepareHumanLipProfile";
import { HUMAN_SECTION_PARTS } from "../profile-loft/limb/HUMAN_SECTION_PARTS";
import type { IHumanLimbForm } from "../profile-loft/limb/IHumanLimbForm";
import { layHumanTrunk } from "../profile-loft/limb/layHumanTrunk";
import { prepareHumanSections } from "../profile-loft/limb/prepareHumanSections";
import { readHumanJoint } from "../profile-loft/readHumanJoint";
import { HUMAN_SKIN_FACE_AXES } from "../skin-rig/HUMAN_SKIN_FACE_AXES";
import type { IHumanJawRig } from "../skin-rig/IHumanJawRig";
import { deriveHumanJawRig } from "../skin-rig/deriveHumanJawRig";
import { humanJawConstraint } from "../skin-rig/humanJawConstraint";
import type { IHumanJawJoint } from "./IHumanJawJoint";
import { humanFinding } from "./humanFinding";
import type { IHumanHeadLayout } from "./IHumanHeadLayout";
import type { installHumanJawIncisors } from "./installHumanJawIncisors";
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
  factories?: IAutoMovieHumanPartFactories,
  readLayout?: IHumanHeadLayout.Read,
  readIncisors: installHumanJawIncisors.Read = placeHumanMouthTeeth,
  analytic: boolean = false,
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
    // The head stands on the skin's own neck, without drawing the eyes or mouth.
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const profiles: IAutoMovieConstructionDiagnostic[] = [];
    const selections: NonNullable<Parameters<typeof prepareHumanFeatures>[0]> = parameters.design?.parts?.features ??
      [];
    const sections: readonly IAutoMovieHumanParts.ISection[] = parameters.design?.parts?.sections?.filter(
      ({ region }) => HUMAN_SECTION_PARTS[region] === "trunk",
    ) ?? [];
    const sectionNotes: IAutoMovieConstructionDiagnostic[] = [];
    let features: ReturnType<typeof prepareHumanFeatures>;
    let laid: IHumanHead | undefined;
    let stomion: number;
    let labraleSuperius: AutoMovieVector3Tuple;
    const accuracyMm: number = 1000 * construction.accuracy;
    if (
      analytic &&
      selections.length === 0 &&
      sections.length === 0 &&
      !needsLipContact(head.face.mouth.dentition?.missing)
    ) {
      // Closed-form facial midline placement: stomion matches the skin layout
      // bit-for-bit and labraleSuperius agrees to ~1e-13 mm, avoiding full trunk
      // and head lofting when no custom part builders or missing-incisor lip
      // contacts are needed.
      const landmarks: { readonly stomion: number; readonly labraleSuperius: AutoMovieVector3Tuple } =
        analyticLipLandmarks(joints, measures, head);
      stomion = landmarks.stomion;
      labraleSuperius = landmarks.labraleSuperius;
    } else if (readLayout !== undefined) {
      const shared: IHumanHeadLayout = readLayout({
        joints,
        measures,
        head,
        accuracyMm,
        ...(selections.length ? { features: selections } : {}),
        ...(sections.length ? { trunkSections: sections } : {}),
      });
      features = shared.features?.(profiles);
      profiles.push(...shared.featureNotes);
      sectionNotes.push(...shared.sectionNotes);
      notes.push(...shared.headNotes);
      laid = shared.head;
      stomion = laid.stomion;
      labraleSuperius = laid.landmarks.labraleSuperius;
    } else {
      features = prepareHumanFeatures(
        selections,
        factories,
        joints,
        measures,
        head,
        accuracyMm,
        profiles,
      );
      const trunk: IHumanLimbForm | undefined = sections.length
        ? prepareHumanSections(joints, measures, undefined, sections, factories, accuracyMm, sectionNotes).left.trunk
        : undefined;
      const floor: ReturnType<typeof floorHumanChin> = floorHumanChin(
        readHumanJoint(joints, "leftEye"),
        measures,
        head,
        undefined,
        undefined,
        readHumanJoint(joints, "rightEye"),
      );
      laid = layHumanHead(
        joints,
        measures,
        head,
        layHumanTrunk(joints, measures, [], trunk, floor).neck,
        notes,
        prepareHumanHeadForm(features),
        undefined,
        accuracyMm,
      );
      stomion = laid.stomion;
      labraleSuperius = laid.landmarks.labraleSuperius;
    }
    const accuracy: number = humanMouthAccuracy(construction.accuracy);
    const sex: number = humanBodyAnatomySexOf(parameters) === "female" ? 1 : -1;
    const { teeth } = readIncisors(
      {
        ...(head.face.mouth.dentition ? { dentition: head.face.mouth.dentition } : {}),
        sex,
        accuracy,
        stomion,
        labrale: labraleSuperius[2],
        upper: labraleSuperius[1] - stomion,
      },
      notes,
    );
    const jawJoint: AutoMovieVector3Tuple = joints.jaw!;
    const jawNotes: IAutoMovieConstructionDiagnostic[] = [];
    let contact: number | undefined;
    const jaw: IHumanJawRig = deriveHumanJawRig(
      {
        teeth, jaw: [jawJoint[2], jawJoint[1]], stomion,
        // Only a missing incisal edge calls for the actual lip contact.
        // Both jaws meet at the same point when neither has an edge.
        get front(): number {
          if (contact === undefined) {
            const headLayout: IHumanHead = laid ?? (readLayout !== undefined
              ? readLayout({ joints, measures, head, accuracyMm }).head
              : layHumanHead(
                  joints,
                  measures,
                  head,
                  layHumanTrunk(
                    joints,
                    measures,
                    [],
                    undefined,
                    floorHumanChin(
                      readHumanJoint(joints, "leftEye"),
                      measures,
                      head,
                      undefined,
                      undefined,
                      readHumanJoint(joints, "rightEye"),
                    ),
                  ).neck,
                  notes,
                  prepareHumanHeadForm(features),
                  undefined,
                  accuracyMm,
                ));
            contact = prepareHumanLipProfile(headLayout, head, features).contact(0)[1];
          }
          return contact;
        },
      },
      head,
      [z, y, -x],
      jawNotes,
    );
    const { flexion, abduction, twist } = HUMAN_SKIN_FACE_AXES.jaw;
    const warnings: ReturnType<typeof humanFinding>[] = [
      ...sectionNotes.map(({ node, contract, detail }) => {
        const index: number = parameters.design!.parts!.sections!.findIndex((
          { region },
        ) => region === node);
        return humanFinding(producer, "reference", ["parameters", "design", "parts", "sections", index], contract, detail);
      }),
      ...profiles.map((
        { node, contract, detail }: IAutoMovieConstructionDiagnostic,
      ): ReturnType<typeof humanFinding> => {
        const index: number = selections.findIndex((
          { region }: typeof selections[number],
        ): boolean => region === node);
        return humanFinding(producer, "reference", ["parameters", "design", "parts", "features", index], contract, detail);
      }),
      ...notes.map(({ node, contract, detail }) => humanFinding(producer, "reference", [node], contract, detail)),
      ...jawNotes.map((
        { contract, detail }: IAutoMovieConstructionDiagnostic,
      ): ReturnType<typeof humanFinding> => humanFinding(producer, "reference", ["jaw"], contract, detail)),
    ];
    return {
      success: true,
      value: {
        pivot: { x, y, z },
        axes: {
          flexion: turn(flexion),
          abduction: turn(abduction),
          twist: turn(twist),
        },
        range: humanJawConstraint(jaw),
      },
      ...(warnings.length ? { warnings: warnings.map((
        note: ReturnType<typeof humanFinding>,
      ): ReturnType<typeof humanFinding> => ({ ...note, severity: "warning" as const })) } : {}),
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

/** Whether both upper or both lower central incisors are missing, requiring lip contact. */
function needsLipContact(missing?: readonly string[]): boolean {
  if (!missing || missing.length < 2) return false;
  let upper: number = 0;
  let lower: number = 0;
  for (const name of missing) {
    if (name === "upper.left.centralIncisor" || name === "upper.right.centralIncisor") ++upper;
    else if (name === "lower.left.centralIncisor" || name === "lower.right.centralIncisor") ++lower;
  }
  return upper >= 2 || lower >= 2;
}

/** Closed-form stomion and labraleSuperius in the same eye-aligned frame as `layHumanHead`. */
function analyticLipLandmarks(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
  measures: IAutoMovieHumanBodyMeasures,
  head: IAutoMovieHumanHeadIdentity,
): { readonly stomion: number; readonly labraleSuperius: AutoMovieVector3Tuple } {
  const left: AutoMovieVector3Tuple = readHumanJoint(joints, "leftEye");
  const right: AutoMovieVector3Tuple = readHumanJoint(joints, "rightEye");
  const midline: IHumanHeadMidline = humanHeadMidlineOf(measures, head);
  const skeleton: IHumanSkeletonLaw.IHead = humanHeadJointsOf(measures, head, midline);
  const points: IHumanHeadLandmarks = humanHeadLandmarksOf(measures, head, skeleton, midline);
  const eyeY: number = (left[1] + right[1]) / 2;
  const eyeZ: number = (left[2] + right[2]) / 2;
  const depth: number = (skeleton.eyes.left.centre[0] + skeleton.eyes.right.centre[0]) / 2;
  const browY: number = eyeY + points.glabella[1] - skeleton.eyes.left.centre[1];
  const browZ: number = eyeZ + points.glabella[0] - depth;
  const height: number = browY + points.nasion[1] - points.glabella[1];
  const ahead: number = browZ + points.nasion[0] - points.glabella[0];
  return {
    stomion: height + points.stomion[1] - points.nasion[1],
    labraleSuperius: [
      0,
      height + points.labraleSuperius[1] - points.nasion[1],
      ahead + points.labraleSuperius[0] - points.nasion[0],
    ],
  };
}
