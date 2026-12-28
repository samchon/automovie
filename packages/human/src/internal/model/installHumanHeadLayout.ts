import type {
  AutoMovieVector3Tuple,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParts,
  IAutoMovieModelReader,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import type { IHumanHead } from "../profile-loft/face/IHumanHead";
import { floorHumanChin } from "../profile-loft/face/floorHumanChin";
import { layHumanHead } from "../profile-loft/face/layHumanHead";
import { prepareHumanFeatures } from "../profile-loft/face/prepareHumanFeatures";
import { prepareHumanHeadForm } from "../profile-loft/face/prepareHumanHeadForm";
import type { IHumanLimbForm } from "../profile-loft/limb/IHumanLimbForm";
import type { IHumanTrunk } from "../profile-loft/limb/IHumanTrunk";
import { layHumanTrunk } from "../profile-loft/limb/layHumanTrunk";
import { prepareHumanSections } from "../profile-loft/limb/prepareHumanSections";
import { readHumanJoint } from "../profile-loft/readHumanJoint";

/** Inputs shared by `human.jaw` and `human.skinSurface` for laying trunk and head once. */
export interface IHumanHeadLayoutKey {
  readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;
  readonly measures: IAutoMovieHumanBodyMeasures;
  readonly head: IAutoMovieHumanHeadIdentity;
  readonly accuracyMm: number;
  readonly features?: readonly IAutoMovieHumanParts.IFeature[];
  readonly trunkSections?: readonly IAutoMovieHumanParts.ISection[];
}

/** Laid trunk and head shared between jaw hinge derivation and skin construction. */
export interface IHumanHeadLayout {
  readonly features: ReturnType<typeof prepareHumanFeatures>;
  readonly featureNotes: readonly IAutoMovieConstructionDiagnostic[];
  readonly sectionNotes: readonly IAutoMovieConstructionDiagnostic[];
  readonly trunk: IHumanTrunk;
  readonly trunkNotes: readonly IAutoMovieConstructionDiagnostic[];
  readonly head: IHumanHead;
  readonly headNotes: readonly IAutoMovieConstructionDiagnostic[];
}

export namespace IHumanHeadLayout {
  /** Read or compute the laid trunk and head for one person's shared layout key. */
  export type Read = (input: IHumanHeadLayoutKey) => IHumanHeadLayout;
}

/**
 * Lay the trunk and head once for one person, returning the opaque runtime layout
 * with its diagnostics separated by stage so both `human.jaw` and `human.skinSurface`
 * preserve exact diagnostic ordering without repeating `layHumanTrunk` or `layHumanHead`.
 */
export function layHumanHeadLayout(
  input: IHumanHeadLayoutKey,
  factories?: IAutoMovieHumanPartFactories,
): IHumanHeadLayout {
  const { joints, measures, head, accuracyMm, features: selections, trunkSections } = input;
  const featureNotes: IAutoMovieConstructionDiagnostic[] = [];
  const features: ReturnType<typeof prepareHumanFeatures> = prepareHumanFeatures(
    selections,
    factories,
    joints,
    measures,
    head,
    accuracyMm,
    featureNotes,
  );
  const sectionNotes: IAutoMovieConstructionDiagnostic[] = [];
  const trunkForm: IHumanLimbForm | undefined = trunkSections?.length
    ? prepareHumanSections(
        joints,
        measures,
        undefined,
        trunkSections,
        factories,
        accuracyMm,
        sectionNotes,
      ).left.trunk
    : undefined;
  const floor: ReturnType<typeof floorHumanChin> = floorHumanChin(
    readHumanJoint(joints, "leftEye"),
    measures,
    head,
  );
  const trunkNotes: IAutoMovieConstructionDiagnostic[] = [];
  const trunk: IHumanTrunk = layHumanTrunk(
    joints,
    measures,
    trunkNotes,
    trunkForm,
    floor,
  );
  const headNotes: IAutoMovieConstructionDiagnostic[] = [];
  const laidHead: IHumanHead = layHumanHead(
    joints,
    measures,
    head,
    trunk.neck,
    headNotes,
    prepareHumanHeadForm(features),
  );
  return {
    features,
    featureNotes,
    sectionNotes,
    trunk,
    trunkNotes,
    head: laidHead,
    headNotes,
  };
}

/**
 * Register the shared opaque `human.headLayout` query so `human.jaw` (for `human.rig`)
 * and `human.skinSurface` (for `human.skin`) compute `layHumanTrunk` and `layHumanHead`
 * once per person per session.
 */
export function installHumanHeadLayout(
  registry: IAutoMovieCompilerRegistry,
  factories?: IAutoMovieHumanPartFactories,
): (current: IAutoMovieCompilerQueryContext) => IHumanHeadLayout.Read {
  const layout = registry.register<
    IHumanHeadLayoutKey,
    IHumanHeadLayout,
    IAutoMovieModelReader.Finding
  >({
    name: "human.headLayout",
    opaque: true,
    shareable: factories === undefined,
    execute: (_current, { input }) => ({
      success: true,
      value: layHumanHeadLayout(input, factories),
    }),
  });
  return (current) => (input) => {
    const result = layout(current, { input });
    if (!result.success)
      throw new RangeError(result.errors.map(({ reason }) => reason).join("; "));
    return result.value;
  };
}
