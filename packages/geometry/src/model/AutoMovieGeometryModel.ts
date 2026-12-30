import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelDeclaration,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePartAssembly,
  IAutoMoviePartPoseRequest,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
} from "@automovie/interface";

import { holdsChoice as holdsChoiceInternal } from "../internal/family/holdsChoice";
import { drawModel } from "../internal/model-draw/drawModel";
import { modelCountSource } from "../internal/model-draw/modelCountSource";
import { modelForms } from "../internal/model-form/modelForms";
import { expandGarmentGroups as expandGarmentGroupsInternal } from "../internal/garment-cut/expandGarmentGroups";
import { assembleSceneModel } from "../internal/model-runtime/assembleSceneModel";
import { holdsGroupCondition } from "../internal/model-runtime/holdsGroupCondition";
import { installModel } from "../internal/model-runtime/installModel";
import { modelFills } from "../internal/model-runtime/modelFills";
import { modelFreedoms } from "../internal/model-runtime/modelFreedoms";
import { modelReshape } from "../internal/model-runtime/modelReshape";
import { modelResult } from "../internal/model-runtime/modelResult";
import { restExtent as restExtentInternal } from "../internal/model-runtime/restExtent";
import { visitCountedGroups } from "../internal/model-runtime/visitCountedGroups";
import { assemblePartModel } from "../internal/part-model/assemblePartModel";
import { boundRigFormChange as boundRigFormChangeInternal } from "../internal/part-model/boundRigFormChange";
import { drawPartForm } from "../internal/part-model/drawPartForm";
import { evaluateRigForm as evaluateRigFormInternal } from "../internal/part-model/evaluateRigForm";
import { findUnreadNames as findUnreadNamesInternal } from "../internal/part-model/findUnreadNames";
import { finishPartMass as finishMass } from "../internal/part-model/finishPartMass";
import { measureFormRowMass as measureFormRowMassInternal } from "../internal/part-model/measureFormRowMass";
import { evaluatePartExpression as evaluatePartExpressionInternal } from "../internal/part-model/evaluatePartExpression";
import { createPartGroupReader as createPartGroupReaderInternal } from "../internal/part-model/createPartGroupReader";
import { evaluatePartOpeningPassage as evaluatePartOpeningPassageInternal } from "../internal/part-model/evaluatePartOpeningPassage";
import { prepareOpeningBlockers as prepareBlockers } from "../internal/part-model/prepareOpeningBlockers";
import { preparePartOpeningPassage as preparePassage } from "../internal/part-model/preparePartOpeningPassage";
import { preparePartReader } from "../internal/part-model/preparePartReader";
import { prepareRigFormEvaluator as prepareRigFormEvaluatorInternal } from "../internal/part-model/prepareRigFormEvaluator";
import { realizePartAppearance as realizePartAppearanceInternal } from "../internal/part-model/realizePartAppearance";
import { resolvePartSpace as resolvePartSpaceInternal } from "../internal/part-model/resolvePartSpace";
import { scopePartAssembly as scopePartAssemblyInternal } from "../internal/part-model/scopePartAssembly";
import { scopePartResult as scopePartResultInternal } from "../internal/part-model/scopePartResult";
import type { IAutoMovieGeometryPartAppearanceOptions } from "./IAutoMovieGeometryPartAppearanceOptions";
import type { IAutoMovieGeometryPartCompiled } from "./IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartInput } from "./IAutoMovieGeometryPartInput";
import type { IAutoMovieGeometryPartSpaceCompiled } from "./IAutoMovieGeometryPartSpaceCompiled";
import type { IAutoMovieGeometryPartSpaceInput } from "./IAutoMovieGeometryPartSpaceInput";
import type { IAutoMovieGeometryUnreadNamesInput } from "./IAutoMovieGeometryUnreadNamesInput";

/** Model compilation and immutable pose readers for one compiler registry. */
export namespace AutoMovieGeometryModel {
  /** Find a named whole-count limit on a draw or its selected options. */
  export const countSource = modelCountSource;

  /**
   * Read the indexed bodies contributed by selected model groups, in declaration
   * order. Their own dimensions and member conditions still belong to binding.
   */
  export function visitModelGroups(
    groups: readonly IAutoMovieModelDeclaration.IGroup[],
    selectedChoices: Readonly<Record<string, string>>,
    tell: (finding: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>) => void,
    add: (body: IAutoMovieModelDeclaration.IGroupBody) => void,
  ): void {
    visitCountedGroups<IAutoMovieModelDeclaration.IGroupBody>(
      groups, "model.bind", tell, add, (group: IAutoMovieModelDeclaration.IGroup, path, condition) =>
        holdsChoiceInternal(selectedChoices, group.when, ({ finding }) => tell(finding("model.bind", path))) &&
        holdsGroupCondition(condition(group.enabled), "model.bind", path, tell),
    );
  }

  /** Name the panels, runs and ports of a garment before reading or cutting its chart. */
  export const expandGarmentGroups = expandGarmentGroupsInternal;

  /** Share the generated declarations between parents and children in one tree walk. */
  export const createPartGroupReader = createPartGroupReaderInternal;

  /** Expand one assembly's declared member groups before resolving its children. */
  export function expandPartGroups(
    assembly: IAutoMoviePartAssembly,
    tell: (finding: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>) => void,
  ): IAutoMoviePartAssembly {
    return createPartGroupReader()(assembly, tell);
  }

  /** Pass one thing through its declared shapes, vertices and sites together. */
  export const reshape = modelReshape;

  /** Add the physical products of an assembly whose input deferred mass. */
  export const finishPartMass = finishMass;

  /** Evaluate a changing rig form at a single control value into physical solids and mass. */
  export const evaluateRigForm = evaluateRigFormInternal;

  /** Bound surface travel of a changing rig form over a channel span and total variation. */
  export const boundRigFormChange = boundRigFormChangeInternal;

  /** Prepare a lazy, memoized solid evaluator for a link carrying changing rig forms. */
  export const prepareRigFormEvaluator = prepareRigFormEvaluatorInternal;

  /** Compute link-local mass properties for one row of a changing rig form without building a solid. */
  export const measureFormRowMass = measureFormRowMassInternal;

  /**
   * Compile a reusable part-model tree into immutable physical, kinematic and
   * provenance tables independently of authoring order.
   */
  export function assemblePart(
    input: IAutoMovieGeometryPartInput,
  ): ReturnType<typeof assemblePartModel> {
    return assemblePartModel(input);
  }

  /**
   * Find declared public controls, active sizes and articulated joints that no active
   * consumer reaches in one pass over the authored part-model tree before binding strips
   * draw metadata.
   */
  export function findUnreadNames(
    input: IAutoMovieGeometryUnreadNamesInput,
  ): ReturnType<typeof findUnreadNamesInternal> {
    return findUnreadNamesInternal(input);
  }

  /** Give a path-independent assembly a new root and provenance while sharing its local geometry. */
  export const scopePartAssembly = scopePartAssemblyInternal;

  /** Place a settled result when its findings can be stated at the new root. */
  export const scopePartResult = scopePartResultInternal;

  /**
   * Build the forms of one bound shape in its own frame, with their volume, centre and
   * moments, beside what of its statement could not be followed.
   */
  export function buildForms(
    ...input: Parameters<typeof modelForms>
  ): ReturnType<typeof modelForms> {
    return modelForms(...input);
  }

  /**
   * Draw one bound form of a leaf that reads no part under it, in its own frame.
   */
  export function drawForm(
    ...input: Parameters<typeof drawPartForm>
  ): ReturnType<typeof drawPartForm> {
    return drawPartForm(...input);
  }

  /**
   * Resolve the sizes of a draw with its options, laws, bands, limits and constraints.
   *
   * @param measured What a declaration that carries the draw has measured of itself.
   */
  export function resolveDraw(
    ...input: Parameters<typeof drawModel>
  ): ReturnType<typeof drawModel> {
    return drawModel(...input);
  }

  /**
   * Tell whether something stands under the options that are chosen.
   *
   * @param tell Hears of a test on an axis without a choice, and of tests that no choice meets together.
   */
  export function holdsChoice(
    ...input: Parameters<typeof holdsChoiceInternal>
  ): boolean {
    return holdsChoiceInternal(...input);
  }

  /**
   * Evaluate an expression of a part over bound values and their units.
   *
   * @param expectedUnit The unit that the place of the expression needs. Absent, any will do.
   * @returns The number, or a finding where a quantity is not bound or its unit does not fit.
   */
  export function evaluatePartExpression(
    expression: IAutoMovieModelDeclaration.IExpression<string>,
    values: Readonly<Record<string, number>>,
    units: Readonly<Record<string, string>>,
    expectedUnit?: string,
  ): IAutoMovieResult<
    number,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    number | null
  > {
    return modelResult("model.bind", (): number =>
      evaluatePartExpressionInternal(expression, values, units, expectedUnit));
  }

  /**
   * Prepare an immutable pose, solid and drive-inertia reader over one compiled
   * part-model record.
   */
  export function preparePart(
    compiled: IAutoMovieGeometryPartCompiled,
    request: IAutoMoviePartPoseRequest,
  ): ReturnType<typeof preparePartReader> {
    return preparePartReader(compiled, request);
  }

  /**
   * Count independently movable joint axes from the compiled laws and stated rig.
   */
  export function partFreedoms(
    compiled: IAutoMovieGeometryPartCompiled,
  ): IAutoMovieModelProducts["freedoms"] {
    return modelFreedoms(compiled.joints, compiled.laws, compiled.statedRig);
  }

  /**
   * Prepare the immutable space solids once for all openings in that space.
   */
  export function prepareOpeningBlockers(
    solids: readonly IAutoMoviePhysicalShape[],
  ): ReturnType<typeof prepareBlockers> {
    return prepareBlockers(solids);
  }

  /**
   * Read the free wall polygons for successive states of one installed opening.
   */
  export function preparePartOpeningPassage(
    opening: IAutoMovieGeometryPartSpaceCompiled.IOpening,
    extraBlockers?: readonly IAutoMoviePhysicalShape[],
  ): ReturnType<typeof preparePassage> {
    return preparePassage(opening, extraBlockers);
  }

  /**
   * Realize the display model of a compiled part-model honoring per-occurrence
   * detail intent and optional planar G0/G1 visual seams without altering physical
   * layout, mass, sites or collision solids.
   */
  export function realizePartAppearance(
    compiled: IAutoMovieGeometryPartCompiled,
    options?: IAutoMovieGeometryPartAppearanceOptions,
  ): ReturnType<typeof realizePartAppearanceInternal> {
    return realizePartAppearanceInternal(compiled, options);
  }

  /**
   * Weigh what lies in each room of a compiled part model whose contents state a density or
   * a mass, over the share that is full.
   */
  export function measurePartFills(
    compiled: { readonly scene: Parameters<typeof modelFills>[0] },
  ): IAutoMovieResult<
    IAutoMovieModelProducts["fills"],
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieModelProducts["fills"] | null
  > {
    return modelResult("model.output", (issues) => modelFills(compiled.scene, issues));
  }

  /**
   * Compile and resolve a reusable `IAutoMoviePartSpace` hierarchy, including nested
   * child spaces, wall opening installations and active staging replacement suppression.
   */
  export function resolvePartSpace(
    input: IAutoMovieGeometryPartSpaceInput,
  ): ReturnType<typeof resolvePartSpaceInternal> {
    return resolvePartSpaceInternal(input);
  }

  /**
   * Compute remaining passable 2D polygons in wall-plane metres (`+X` across, `+Y` up)
   * for one resolved opening at the requested control state and optional extra blockers.
   */
  export function evaluatePartOpeningPassage(
    opening: IAutoMovieGeometryPartSpaceCompiled.IOpening,
    state: Readonly<Record<string, number>>,
    extraBlockers?: readonly IAutoMoviePhysicalShape[],
  ): ReturnType<typeof evaluatePartOpeningPassageInternal> {
    return evaluatePartOpeningPassageInternal(opening, state, extraBlockers);
  }

  /**
   * Measure the axis-aligned rest bounding box of a model's parts in model coordinates.
   */
  export function restExtent(
    parts: readonly Pick<IAutoMovieModelPart, "geometry" | "transform">[],
  ): IAutoMovieModelProducts.IExtent {
    return restExtentInternal(parts);
  }

  /**
   * Assemble a generic generated model payload (parts, prebuilt meshes with skin/UV/morph
   * attributes, materials, rig, bone attachments, outputs and fits) through the shared
   * `assembleModel` kernel without requiring a compiler session.
   *
   * Handles any hierarchy, preserves vertex identity, skin weights and bone-local transforms,
   * validates rig and reference consistency in one pass without mass aggregation, and returns
   * a usable partial model beside ordered findings (or `null` when no readable part remains).
   */
  export function assembleModel(
    input: IAutoMovieCompilerModelProvider.IAssembly,
  ): ReturnType<typeof assembleSceneModel> {
    return assembleSceneModel(input);
  }

  /**
   * Register the reads of models in one session.
   *
   * @param providers Who calculates the products of declarations that this package does not
   *   know. Absent, only models and garments are read.
   */
  export function install(
    registry: IAutoMovieCompilerRegistry, providers: readonly IAutoMovieCompilerModelProvider[] = [],
  ): ReturnType<typeof installModel> {
    return installModel(registry, providers);
  }
}
