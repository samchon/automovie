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
import { layHumanFace } from "../profile-loft/face/layHumanFace";
import type { IHumanJawRig } from "../skin-rig/IHumanJawRig";
import { humanJawConstraint } from "../skin-rig/humanJawConstraint";
import { humanSkinFaceAxes } from "../skin-rig/humanSkinFaceAxes";
import { placeHumanJaw } from "../skin-rig/placeHumanJaw";
import { registerHumanSkinFace } from "../skin-rig/registerHumanSkinFace";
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
  { parameters, bind, jaw: registration }: Pick<IAutoMovieModelProducts.ISkinPreparation, "parameters" | "jaw"> & {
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
    // The skin itself reports what the head does not reach.
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const { mouth }: ReturnType<typeof registerHumanSkinFace> = registerHumanSkinFace(
      layHumanFace(joints, measures, head, notes),
      joints,
      humanBodyAnatomySexOf(parameters),
      head.face.mouth.dentition,
    );
    const jawNotes: IAutoMovieConstructionDiagnostic[] = [];
    const eye = (
      [left, up, forward]: AutoMovieVector3Tuple,
    ): AutoMovieVector3Tuple => [forward, up, -left];
    const jaw: IHumanJawRig = placeHumanJaw(
      mouth,
      eye(joints.rightEye!),
      eye(joints.leftEye!),
      registration,
      [z, y, -x],
      jawNotes,
    );
    const { flexion, abduction, twist } = humanSkinFaceAxes(jaw).jaw;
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
    if (!(error instanceof RangeError)) throw error;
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
