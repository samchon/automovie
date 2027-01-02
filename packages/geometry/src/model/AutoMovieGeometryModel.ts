import type {
  IAutoMovieCompiledModel,
  IAutoMovieRigidTransform,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelDeclaration,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieModelPublication,
  IAutoMovieModelReader,
  IAutoMoviePreparedModelReader,
  IAutoMoviePartAssembly,
  IAutoMoviePartPoseRequest,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
} from "@automovie/interface";

import * as transformMassPropertiesModule from "../internal/physical-inertia/transformMassProperties";
import * as holdsChoiceModule from "../internal/family/holdsChoice";
import { prepareCompiledPart } from "../internal/model-compiler/prepareCompiledPart";
import { readPartCarrier } from "../internal/model-compiler/readPartCarrier";
import { publishCompiledPart } from "../internal/model-compiler/publishCompiledPart";
import { drawModel } from "../internal/model-draw/drawModel";
import { modelCountSource } from "../internal/model-draw/modelCountSource";
import { modelForms } from "../internal/model-form/modelForms";
import { joinCourse } from "../internal/model-lines/joinCourse";
import { layCourse } from "../internal/model-lines/layCourse";
import * as expandGarmentGroupsModule from "../internal/garment-cut/expandGarmentGroups";
import { assembleSceneModel } from "../internal/model-runtime/assembleSceneModel";
import { holdsGroupCondition } from "../internal/model-runtime/holdsGroupCondition";
import { installModel } from "../internal/model-runtime/installModel";
import { modelFills } from "../internal/model-runtime/modelFills";
import { modelFreedoms } from "../internal/model-runtime/modelFreedoms";
import { modelReshape } from "../internal/model-runtime/modelReshape";
import { modelResult } from "../internal/model-runtime/modelResult";
import * as restExtentModule from "../internal/model-runtime/restExtent";
import { visitCountedGroups } from "../internal/model-runtime/visitCountedGroups";
import { assemblePartModel } from "../internal/part-model/assemblePartModel";
import * as boundRigFormChangeModule from "../internal/part-model/boundRigFormChange";
import { drawPartForm } from "../internal/part-model/drawPartForm";
import * as evaluateRigFormModule from "../internal/part-model/evaluateRigForm";
import * as findUnreadNamesModule from "../internal/part-model/findUnreadNames";
import * as finishPartMassModule from "../internal/part-model/finishPartMass";
import * as measureFormRowMassModule from "../internal/part-model/measureFormRowMass";
import * as evaluatePartExpressionModule from "../internal/part-model/evaluatePartExpression";
import * as createPartGroupReaderModule from "../internal/part-model/createPartGroupReader";
import * as evaluatePartOpeningPassageModule from "../internal/part-model/evaluatePartOpeningPassage";
import * as prepareOpeningBlockersModule from "../internal/part-model/prepareOpeningBlockers";
import * as preparePartOpeningPassageModule from "../internal/part-model/preparePartOpeningPassage";
import { preparePartReader } from "../internal/part-model/preparePartReader";
import * as prepareSlotExtentModule from "../internal/part-model/prepareSlotExtent";
import * as slotSpansModule from "../internal/part-model/slotSpans";
import * as prepareRigFormEvaluatorModule from "../internal/part-model/prepareRigFormEvaluator";
import * as realizePartAppearanceModule from "../internal/part-model/realizePartAppearance";
import * as resolvePartSpaceModule from "../internal/part-model/resolvePartSpace";
import * as scopePartAssemblyModule from "../internal/part-model/scopePartAssembly";
import * as scopePartResultModule from "../internal/part-model/scopePartResult";
import type { IAutoMovieGeometryLineCourse } from "./IAutoMovieGeometryLineCourse";
import type { IAutoMovieGeometryLineInput } from "./IAutoMovieGeometryLineInput";
import type { IAutoMovieGeometryModelSweep } from "./IAutoMovieGeometryModelSweep";
import type { IAutoMovieGeometryPartAppearanceOptions } from "./IAutoMovieGeometryPartAppearanceOptions";
import type { IAutoMovieGeometryPartCompiled } from "./IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartInput } from "./IAutoMovieGeometryPartInput";
import type { IAutoMovieGeometryPartSpaceCompiled } from "./IAutoMovieGeometryPartSpaceCompiled";
import type { IAutoMovieGeometryPartSpaceInput } from "./IAutoMovieGeometryPartSpaceInput";
import type { IAutoMovieGeometryUnreadNamesInput } from "./IAutoMovieGeometryUnreadNamesInput";

/** Model compilation and immutable pose readers for one compiler registry. */
export namespace AutoMovieGeometryModel {
  /**
   * Place a materialized centre and its symmetric tensor in a parent frame.
   * Translation moves the centre only. The moment reference moves with it.
   * @throws RangeError when a transformed entry cannot be represented.
   */
  export function transformMassProperties(
    properties: IAutoMovieCompiledModel.IMassProperties,
    shift: IAutoMovieRigidTransform,
  ): IAutoMovieCompiledModel.IMassProperties {
    return transformMassPropertiesModule.transformMassProperties(properties, shift);
  }

  /** Read a mount from the carrier provider of this request, if the provider has one. */
  export function carry(
    service: IAutoMovieCompilerModel,
    selection: Parameters<NonNullable<IAutoMovieCompilerModelProvider.IView["carry"]>>[0],
    request: IAutoMovieCompilerModelProvider.ICarrying,
  ): ReturnType<typeof readPartCarrier> {
    return readPartCarrier(service, selection, request);
  }

  /** Keep an assembled part model with its occurrence data in this installed service. */
  export function publishPart(
    service: IAutoMovieCompilerModel,
    compiled: IAutoMovieGeometryPartCompiled,
    revision: number,
  ): IAutoMovieModelPublication {
    return publishCompiledPart(service, compiled, revision);
  }

  /** Prepare the requested pose and model operations on one assembled revision. */
  export function preparePartModel(
    service: IAutoMovieCompilerModel | undefined,
    compiled: IAutoMovieGeometryPartCompiled,
    request: IAutoMoviePreparedModelReader.IPartRequest,
    revision: number,
  ): ReturnType<typeof prepareCompiledPart> {
    return prepareCompiledPart(service, compiled, request, revision);
  }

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
        holdsChoiceModule.holdsChoice(selectedChoices, group.when, ({ finding }) => tell(finding("model.bind", path))) &&
        holdsGroupCondition(condition(group.enabled), "model.bind", path, tell),
    );
  }

  /** Name the panels, runs and ports of a garment before reading or cutting its chart. */
  export const expandGarmentGroups = expandGarmentGroupsModule.expandGarmentGroups;

  /**
   * Share generated declarations between parents and children in one tree walk.
   *
   * The optional debit receives each dense ordinal count before expansion,
   * or one per visited sparse ordinal or count-only body. A refusal aborts
   * the expansion without caching a partial declaration.
   */
  export const createPartGroupReader = createPartGroupReaderModule.createPartGroupReader;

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
  export const finishPartMass = finishPartMassModule.finishPartMass;

  /** Evaluate a changing rig form at a single control value into physical solids and mass. */
  export const evaluateRigForm = evaluateRigFormModule.evaluateRigForm;

  /** Bound surface travel of a changing rig form over a channel span and total variation. */
  export const boundRigFormChange = boundRigFormChangeModule.boundRigFormChange;

  /** Prepare a lazy, memoized solid evaluator for a link carrying changing rig forms. */
  export const prepareRigFormEvaluator = prepareRigFormEvaluatorModule.prepareRigFormEvaluator;

  /** Compute link-local mass properties for one row of a changing rig form without building a solid. */
  export const measureFormRowMass = measureFormRowMassModule.measureFormRowMass;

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
  ): ReturnType<typeof findUnreadNamesModule.findUnreadNames> {
    return findUnreadNamesModule.findUnreadNames(input);
  }

  /** Give a path-independent assembly a new root and provenance while sharing its local geometry. */
  export const scopePartAssembly = scopePartAssemblyModule.scopePartAssembly;

  /** Place a settled result when its findings can be stated at the new root. */
  export const scopePartResult = scopePartResultModule.scopePartResult;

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
   * Lay a line over its guides and round bodies, tight or hanging, without drawing it.
   *
   * What the line is longer than its tight way hangs down along `-Y` in the free stretches that
   * `hangs` names, or in all of them by their length, and lengthens the contacts beside them. The
   * lengths of all pieces make the given length, or the tight one where that is longer.
   */
  export function layLine(input: IAutoMovieGeometryLineInput): IAutoMovieGeometryLineCourse {
    return joinCourse(layCourse(input.stops, input.length, input.within, input.hangs));
  }

  /**
   * Resolve the sizes of a draw with its options, laws, bands, limits and constraints.
   *
   * @param measured What a declaration that carries the draw has measured of itself.
   * @param figureSource Part models use the axis to qualify each selected figure at insertion.
   *   Flat draws retain the option name by default. Law citations keep their stated source.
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
    ...input: Parameters<typeof holdsChoiceModule.holdsChoice>
  ): boolean {
    return holdsChoiceModule.holdsChoice(...input);
  }

  /**
   * Evaluate an expression of a part over bound values and their units.
   *
   * @param expectedUnit The unit that the place of the expression needs. Absent, any will do.
   * @param fallback Resolve a quantity only if neither the enclosing value nor
   *   its unit is declared. The filling supplies the value and unit together.
   * @returns The number, or a finding where a quantity is not bound or its unit does not fit.
   */
  export function evaluatePartExpression(
    expression: IAutoMovieModelDeclaration.IExpression<string>,
    values: Readonly<Record<string, number>>,
    units: Readonly<Record<string, string>>,
    expectedUnit?: string,
    fallback?: (name: string) => { readonly value: number; readonly unit?: string } | undefined,
  ): IAutoMovieResult<
    number,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    number | null
  > {
    return modelResult("model.bind", (): number =>
      evaluatePartExpressionModule.evaluatePartExpression(expression, values, units, expectedUnit, undefined, fallback));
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
  ): ReturnType<typeof prepareOpeningBlockersModule.prepareOpeningBlockers> {
    return prepareOpeningBlockersModule.prepareOpeningBlockers(solids);
  }

  /**
   * Read the free wall polygons for successive states of one installed opening.
   */
  export function preparePartOpeningPassage(
    opening: IAutoMovieGeometryPartSpaceCompiled.IOpening,
    extraBlockers?: readonly IAutoMoviePhysicalShape[],
  ): ReturnType<typeof preparePartOpeningPassageModule.preparePartOpeningPassage> {
    return preparePartOpeningPassageModule.preparePartOpeningPassage(opening, extraBlockers);
  }

  /**
   * Realize the display model of a compiled part-model honoring per-occurrence
   * detail intent and optional planar G0/G1 visual seams without altering physical
   * layout, mass, sites or collision solids.
   */
  export function realizePartAppearance(
    compiled: IAutoMovieGeometryPartCompiled,
    options?: IAutoMovieGeometryPartAppearanceOptions,
  ): ReturnType<typeof realizePartAppearanceModule.realizePartAppearance> {
    return realizePartAppearanceModule.realizePartAppearance(compiled, options);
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
  ): ReturnType<typeof resolvePartSpaceModule.resolvePartSpace> {
    return resolvePartSpaceModule.resolvePartSpace(input);
  }

  /**
   * Compute remaining passable 2D polygons in wall-plane metres (`+X` across, `+Y` up)
   * for one resolved opening at the requested control state and optional extra blockers.
   */
  export function evaluatePartOpeningPassage(
    opening: IAutoMovieGeometryPartSpaceCompiled.IOpening,
    state: Readonly<Record<string, number>>,
    extraBlockers?: readonly IAutoMoviePhysicalShape[],
  ): ReturnType<typeof evaluatePartOpeningPassageModule.evaluatePartOpeningPassage> {
    return evaluatePartOpeningPassageModule.evaluatePartOpeningPassage(opening, state, extraBlockers);
  }

  /** Prepare one space's measurements of immutable fillings in receiving slot axes. */
  export function prepareSlotExtent(): ReturnType<typeof prepareSlotExtentModule.prepareSlotExtent> {
    return prepareSlotExtentModule.prepareSlotExtent();
  }

  /** Read the three sizes in metres from a slot measurement. */
  export function slotSpans(
    extent: IAutoMovieModelProducts.IExtent,
  ): ReturnType<typeof slotSpansModule.slotSpans> {
    return slotSpansModule.slotSpans(extent);
  }

  /**
   * Measure the axis-aligned rest bounding box of a model's parts in model coordinates.
   */
  export function restExtent(
    parts: readonly Pick<IAutoMovieModelPart, "geometry" | "transform">[],
  ): IAutoMovieModelProducts.IExtent {
    return restExtentModule.restExtent(parts);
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
   * @param sweep Physical solver for transitions. Without it, preparation reports the
   *   sweep table as unavailable and retains the requested static tables.
   */
  export function install(
    registry: IAutoMovieCompilerRegistry, providers?: readonly IAutoMovieCompilerModelProvider[],
    sweep?: IAutoMovieGeometryModelSweep.Read,
  ): ReturnType<typeof installModel> {
    return installModel(registry, providers ?? [], sweep);
  }
}
