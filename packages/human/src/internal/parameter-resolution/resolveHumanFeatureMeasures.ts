import type {
  AutoMovieBodySide,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanError,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
  IAutoMovieHumanParts,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { resolveHumanEyeGlobe } from "../head/eye-globe/resolveHumanEyeGlobe";
import { humanHeadJointsOf } from "../head/head-joints/humanHeadJointsOf";
import { humanHeadLandmarksOf } from "../head/head-landmarks/humanHeadLandmarksOf";
import { humanFeatureFactory } from "../profile-loft/face/humanFeatureFactory";
import { HUMAN_PARAMETER_FIELDS } from "./HUMAN_PARAMETER_FIELDS";
import { humanParameterError } from "./humanParameterError";
import { readHumanParameterGroup } from "./readHumanParameterGroup";

/**
 * Resolve dimensions that determine joint centres before creating the skeleton.
 * Detached readers use the resulting head. Only the author replay runs these
 * builders again. An arch consumes the selected jaw before individual crowns.
 */
export function resolveHumanFeatureMeasures(
  source: IAutoMovieHumanParameters,
  keepJawWidth: boolean,
  findings: IAutoMovieHumanError[],
  fixed: boolean,
  factories?: IAutoMovieHumanPartFactories,
): IAutoMovieHumanParameters {
  const rows: IAutoMovieHumanParts["features"] = source.design?.parts?.features;
  if (!rows?.length) return source;
  let head: IAutoMovieHumanHeadIdentity = source.head;
  let measurements: IAutoMovieHumanBodyMeasures | undefined;
  function draw<K extends "jaw" | "teeth" | "globe">(
    region: K,
    side: AutoMovieBodySide | undefined,
    anatomical: () => IAutoMovieHumanPartFactories.IFeatureParts[K],
    apply: (profile: IAutoMovieHumanPartFactories.IFeatureParts[K]) => IAutoMovieHumanHeadIdentity,
  ): void {
    const index: number = rows!.findIndex(
      (row: IAutoMovieHumanParts.IFeature): boolean => row.region === region && (!row.side || row.side === side),
    );
    if (index < 0) return;
    const selection: IAutoMovieHumanParts.IFeature = rows![index]!;
    if (selection.factory === "anatomical") return;
    const path: string = "$.design.parts.features." + index;
    const builder: IAutoMovieHumanPartFactories.IFeatureBuilder<K> = humanFeatureFactory(
      region,
      selection.factory,
      factories,
    )!;
    measurements ??= humanBodyAnatomyResolve(source);
    const profile: IAutoMovieHumanPartFactories.IFeatureParts[K] = builder.prepare({
      selection,
      side,
      measurements,
      identity: head,
      frame: undefined,
      sites: undefined,
      anatomical,
      report: (
        { contract, detail }: IAutoMovieConstructionDiagnostic,
      ): void => {
        findings.push(humanParameterError("constraint", path, contract, detail));
      },
    });
    const candidate: IAutoMovieHumanHeadIdentity = apply(profile);
    const errors: IAutoMovieHumanError[] = [];
    const { fields, check } = HUMAN_PARAMETER_FIELDS.head;
    const proposed: ReturnType<typeof readHumanParameterGroup> = readHumanParameterGroup(
      candidate,
      fields,
      path,
      false,
      errors,
      check,
    );
    if (errors.length || !proposed) {
      findings.push(...errors);
      return;
    }
    const next: IAutoMovieHumanHeadIdentity = proposed as unknown as IAutoMovieHumanHeadIdentity;
    try {
      if (side) resolveHumanEyeGlobe(next.face.eyeGlobe?.[side]);
      const joints: ReturnType<typeof humanHeadJointsOf> = humanHeadJointsOf(
        measurements,
        next,
      );
      if (fixed && region !== "teeth") {
        const before: typeof joints = humanHeadJointsOf(measurements, head);
        const prior: typeof joints.jaw = side
          ? before.eyes[side].centre
          : before.jaw;
        const after: typeof prior = side
          ? joints.eyes[side].centre
          : joints.jaw;
        if (
          prior.some((value: number, i: number): boolean => value !== after[i])
        ) {
          findings.push(
            humanParameterError(
              "constraint",
              path,
              "a profile on the observed joints",
              "The profile would move a measured joint. Kept the measured profile.",
            ),
          );
          return;
        }
      }
      if (region === "jaw") humanHeadLandmarksOf(measurements, next, joints);
      head = next;
    } catch (error) {
      if (error instanceof TypeError || !(error instanceof Error)) throw error;
      findings.push(
        humanParameterError(
          "constraint",
          path,
          "compatible facial landmarks",
          error.message,
        ),
      );
    }
  }
  draw("jaw", undefined, (): IAutoMovieHumanPartFactories.IFeatureParts["jaw"] => ({
    mandibularWidth: head.mandibularWidth, jawAheadOfTragion: head.jawAheadOfTragion,
    jawBelowTragion: head.jawBelowTragion, submentalInclination: head.submentalInclination,
    pogonionAboveMenton: head.pogonionAboveMenton, pogonionAheadOfGlabella: head.pogonionAheadOfGlabella,
    intermolarWidth: head.face.mouth.dentition?.intermolarWidth,
  }), ({ intermolarWidth, mandibularWidth, jawAheadOfTragion, jawBelowTragion,
    submentalInclination, pogonionAboveMenton, pogonionAheadOfGlabella }: IAutoMovieHumanPartFactories.IFeatureParts["jaw"]): IAutoMovieHumanHeadIdentity => {
    if (keepJawWidth && mandibularWidth !== head.mandibularWidth)
      findings.push(humanParameterError("constraint", "$.design.parts.features." +
        rows.findIndex(({ region }: IAutoMovieHumanParts.IFeature): boolean => region === "jaw"), "the selected jaw width",
      "The stated width takes precedence over the jaw profile.", mandibularWidth));
    const { face } = head;
    return {
      ...head, mandibularWidth: keepJawWidth ? head.mandibularWidth : mandibularWidth,
      jawAheadOfTragion, jawBelowTragion, submentalInclination, pogonionAboveMenton, pogonionAheadOfGlabella,
      face: intermolarWidth === undefined ? face : { ...face, mouth: {
        ...face.mouth, dentition: { ...face.mouth.dentition, intermolarWidth },
      } },
    };
  });
  draw(
    "teeth",
    undefined,
    (): IAutoMovieHumanPartFactories.IFeatureParts["teeth"] => head.face.mouth.dentition ?? {},
    (
      dentition: IAutoMovieHumanPartFactories.IFeatureParts["teeth"],
    ): IAutoMovieHumanHeadIdentity => ({
      ...head,
      face: { ...head.face, mouth: { ...head.face.mouth, dentition } },
    }),
  );
  for (const side of ["left", "right"] as const)
    draw("globe", side, (): IAutoMovieHumanPartFactories.IFeatureParts["globe"] => head.face.eyeGlobe?.[side] ?? {}, (
      eye: IAutoMovieHumanPartFactories.IFeatureParts["globe"],
    ): IAutoMovieHumanHeadIdentity => ({
      ...head, face: { ...head.face, eyeGlobe: { ...head.face.eyeGlobe ?? { left: {}, right: {} }, [side]: eye } },
    }));
  return head === source.head ? source : Object.freeze({ ...source, head });
}
