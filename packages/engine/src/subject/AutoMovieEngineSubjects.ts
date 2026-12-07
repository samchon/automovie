import {
  IAutoMovieBuildingUnit,
  IAutoMovieCompiledInstanceSet,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieSubjectArtifact,
  IAutoMovieSubjectBox,
  IAutoMovieSubjectDescription,
  IAutoMovieSubjectReviewUnit,
  IAutoMovieSubjectReviewViewpoint,
  IAutoMovieVector3,
  type IAutoMovieBuiltEnvironment,
  type IAutoMovieCurrentSubjectReviewObservation,
  type IAutoMovieDescribeSubject,
  type IAutoMovieSubjectContribution,
  type IAutoMovieSubjectDiff,
  type IAutoMovieSubjectMemberSummary,
  type IAutoMovieSubjectReviewCoverage,
  type IAutoMovieSubjectReviewCurrentContext,
  type IAutoMovieSubjectReviewTarget,
} from "@automovie/interface";

import {
  AutoMovieEngineSubjectDiffDefaultTolerance,
} from "../constants/AutoMovieEngineSubjectDiffDefaultTolerance";
import { mergeContributions as mergeContributionsInternal } from "../internal/subject-contributions/mergeContributions";
import { address as addressInternal } from "../internal/subject-description/address";
import { createPartIndex as createPartIndexInternal } from "../internal/subject-description/createPartIndex";
import { describe as describeInternal } from "../internal/subject-description/describe";
import { describeBuilding as describeBuildingInternal } from "../internal/subject-description/describeBuilding";
import { describeInstance as describeInstanceInternal } from "../internal/subject-description/describeInstance";
import { describeInstanceSet as describeInstanceSetInternal } from "../internal/subject-description/describeInstanceSet";
import { describeSpace as describeSpaceInternal } from "../internal/subject-description/describeSpace";
import { memberSummary as memberSummaryInternal } from "../internal/subject-description/memberSummary";
import { foldReviewCoverage as foldReviewCoverageInternal } from "../internal/subject-review/foldReviewCoverage";
import { resolveReviewUnit as resolveReviewUnitInternal } from "../internal/subject-review/resolveReviewUnit";
import { describeAll as describeAllInternal } from "../internal/subject-revision/describeAll";
import { diff as diffInternal } from "../internal/subject-revision/diff";

/** Address, describe, compare and compose subjects in compiled shots. */
export namespace AutoMovieEngineSubjects {
  /**
   * Return the stable address of a subject kind and its ids.
   *
   * Forms: `prototype:<model>`, `prototype-part:<model>/<part>`,
   * `element:<node>`, `element-part:<node>/<part>`, `instance-set:<set>`,
   * `space:<environment>/<space>` and `building:<environment>/<building>`. Ids
   * are not escaped, so an id containing `/` can collide with another address.
   *
   * @param subject The subject kind followed by the ids that name it, in the
   *   order the address spells them.
   * @returns The subject's address.
   */
  export function address(...subject: AddressParts): string {
    return addressInternal(...subject);
  }

  /** A subject kind followed by the ids that name it. */
  export type AddressParts =
    | [kind: "prototype", model: string]
    | [kind: "prototype-part", model: string, part: string]
    | [kind: "element", node: string]
    | [kind: "element-part", node: string, part: string]
    | [kind: "instance-set", set: string]
    | [kind: "space", environment: string, space: string]
    | [kind: "building", environment: string, building: string];

  /** Page subject member addresses in render-id order. */
  export function memberSummary(
    ids: readonly string[],
    offset: number,
  ): IAutoMovieSubjectMemberSummary {
    return memberSummaryInternal(ids, offset);
  }

  /** Index model parts by their complete prototype-part address. */
  export function createPartIndex(
    models: ReadonlyMap<string, IAutoMovieModel>,
  ): (modelId: string, address: string) => IAutoMovieModelPart | undefined {
    return createPartIndexInternal(models);
  }

  /** Describe one building unit in a built environment. */
  export function describeBuilding(
    environment: IAutoMovieBuiltEnvironment,
    building: IAutoMovieBuildingUnit,
    boxes: readonly (readonly IAutoMovieSubjectBox[] | undefined)[],
    revision: string,
    memberOffset: number,
  ): IAutoMovieSubjectDescription {
    return describeBuildingInternal(
      environment,
      building,
      boxes,
      revision,
      memberOffset,
    );
  }

  /** Describe one compiled instance set. */
  export function describeInstanceSet(
    set: IAutoMovieCompiledInstanceSet,
    models: ReadonlyMap<string, IAutoMovieModel>,
    space: string | null,
    revision: string,
    memberOffset: number,
  ): IAutoMovieSubjectDescription {
    return describeInstanceSetInternal(
      set,
      models,
      space,
      revision,
      memberOffset,
    );
  }

  /** Regenerate and describe one compact instance-set member. */
  export function describeInstance(
    set: IAutoMovieCompiledInstanceSet,
    slot: number,
    models: ReadonlyMap<string, IAutoMovieModel>,
    space: string | null,
    revision: string,
    points: (model: IAutoMovieModel) => readonly IAutoMovieVector3[],
  ): IAutoMovieSubjectDescription {
    return describeInstanceInternal(set, slot, models, space, revision, points);
  }

  /** Describe one logical space in a built environment. */
  export function describeSpace(
    environment: IAutoMovieBuiltEnvironment,
    space: IAutoMovieBuiltEnvironment["spaces"][number],
    revision: string,
    memberOffset: number,
  ): IAutoMovieSubjectDescription {
    return describeSpaceInternal(environment, space, revision, memberOffset);
  }

  /** Describe one stored or regenerable subject by its stable address. */
  export function describe(
    artifact: IAutoMovieSubjectArtifact,
    subjectId: string,
    props?: IAutoMovieDescribeSubject.IProps,
  ): IAutoMovieSubjectDescription {
    return describeInternal(artifact, subjectId, props);
  }

  /** List directly stored subjects, sorted by stable address. */
  export function describeAll(
    artifact: IAutoMovieSubjectArtifact,
  ): IAutoMovieSubjectDescription[] {
    return describeAllInternal(artifact);
  }

  /** Compare two subject inventories without rendering either artifact. */
  export function diff(
    beforeArtifact: IAutoMovieSubjectArtifact,
    afterArtifact: IAutoMovieSubjectArtifact,
    tolerance: number = AutoMovieEngineSubjectDiffDefaultTolerance,
  ): IAutoMovieSubjectDiff {
    return diffInternal(beforeArtifact, afterArtifact, tolerance);
  }

  /** Fold current observation receipts against a resolved review unit. */
  export function foldReviewCoverage(
    unit: IAutoMovieSubjectReviewUnit,
    current: IAutoMovieSubjectReviewCurrentContext,
    viewpoints: readonly IAutoMovieSubjectReviewViewpoint[],
    observations: readonly IAutoMovieCurrentSubjectReviewObservation[],
  ): IAutoMovieSubjectReviewCoverage {
    return foldReviewCoverageInternal(unit, current, viewpoints, observations);
  }

  /** Merge contributions in their authored order. */
  export function mergeContributions(
    contributions: readonly IAutoMovieSubjectContribution[],
  ): IAutoMovieSubjectContribution {
    return mergeContributionsInternal(contributions);
  }

  /** Resolve a review unit with its inspection-owned description. */
  export function resolveReviewUnit(
    artifact: IAutoMovieSubjectArtifact,
    target: IAutoMovieSubjectReviewTarget,
  ): IAutoMovieSubjectReviewUnit {
    return resolveReviewUnitInternal(artifact, target);
  }
}
