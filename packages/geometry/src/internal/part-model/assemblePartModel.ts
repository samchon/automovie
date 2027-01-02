import type {
  IAutoMovieCompiledModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieImage,
  IAutoMovieKeyedChain,
  IAutoMovieLight,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelForming,
  IAutoMovieModelFragment,
  IAutoMovieModelLight,
  IAutoMovieModelOutput,
  IAutoMovieModelOutputFill,
  IAutoMovieModelOutputStream,
  IAutoMovieModelPart,
  IAutoMovieModelPhysics,
  IAutoMovieModelPlace,
  IAutoMovieModelPlaceJoint,
  IAutoMovieModelPlaceSurface,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieModelRig,
  IAutoMovieModelShape,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieModelSubstance,
  IAutoMovieModelYield,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartBall,
  IAutoMoviePartBand,
  IAutoMoviePartBoundary,
  IAutoMoviePartCopy,
  IAutoMoviePartCourse,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartFixed,
  IAutoMoviePartForm,
  IAutoMoviePartFrameAim,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartImport,
  IAutoMoviePartLeaf,
  IAutoMoviePartLight,
  IAutoMoviePartLine,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
  IAutoMoviePartWeb,
  IAutoMoviePartYield,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigChannel,
  IAutoMovieRigCondition,
  IAutoMovieRigCoordinate,
  IAutoMovieRigCoupling,
  IAutoMovieRigCouplingTie,
  IAutoMovieRigForm,
  IAutoMovieRigJointBall,
  IAutoMovieRigMaterial,
  IAutoMovieRigRange,
  IAutoMovieRigSurface,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartInput } from "../../model/IAutoMovieGeometryPartInput";
import { holdsChoice } from "../family/holdsChoice";
import { MODEL_BEND_FIELD } from "../model-fields/MODEL_BEND_FIELD";
import { MODEL_DRAWING_FIELD } from "../model-fields/MODEL_DRAWING_FIELD";
import { MODEL_OUTPUT_FIELD } from "../model-fields/MODEL_OUTPUT_FIELD";
import type { IModelForm } from "../model-form/IModelForm";
import type { IPreparedPatternInput } from "../model-form/IPreparedPatternInput";
import { mirrorShapeOutlines } from "../model-form/mirrorShapeOutlines";
import { modelForms } from "../model-form/modelForms";
import { primitiveMatter } from "../model-form/primitiveMatter";
import { prepareScatterElement } from "../model-pattern/prepareScatterElement";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { IStopAxis } from "../model-runtime/IStopAxis";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { addSubstance } from "../model-runtime/addSubstance";
import { terminateSpan } from "../model-runtime/terminateSpan";
import { alongStation } from "../model-runtime/alongStation";
import { checkStream } from "../model-runtime/checkStream";
import { arcStation } from "../model-runtime/arcStation";
import { extrusionEdge } from "../model-runtime/extrusionEdge";
import { restExtent } from "../model-runtime/restExtent";
import { checkModelSubstance } from "../model-runtime/checkModelSubstance";
import { carryEnd } from "../model-runtime/carryEnd";
import { coupledStop } from "../model-runtime/coupledStop";
import { firstPlaneContact } from "../model-runtime/firstPlaneContact";
import { invertFrame } from "../model-runtime/invertFrame";
import { joinStatedRigs } from "../model-runtime/joinStatedRigs";
import { mirrorFrame } from "../model-runtime/mirrorFrame";
import { mirrorHolds } from "../model-runtime/mirrorHolds";
import { mirrorLaidFrame } from "../model-runtime/mirrorLaidFrame";
import { mirrorPlaceSurface } from "../model-runtime/mirrorPlaceSurface";
import { modelDrag } from "../model-runtime/modelDrag";
import { modelFormings } from "../model-runtime/modelFormings";
import { modelFragments } from "../model-runtime/modelFragments";
import { modelOutcome } from "../model-runtime/modelOutcome";
import { modelRestitution } from "../model-runtime/modelRestitution";
import { modelResult } from "../model-runtime/modelResult";
import { nestStatedRig } from "../model-runtime/nestStatedRig";
import { nestedMaterials } from "../model-runtime/nestedMaterials";
import { placeLight } from "../model-runtime/placeLight";
import { resolveFillOutput } from "../model-runtime/resolveFillOutput";
import { reshapeModelForms } from "../model-runtime/reshapeModelForms";
import { suppliedModel } from "../model-runtime/suppliedModel";
import { travelPlaces } from "../model-runtime/travelPlaces";
import { srgbHexToLinearColor } from "../color-transfer/srgbColor/srgbHexToLinearColor";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { COMMON_MATERIALS } from "../physical-material/COMMON_MATERIALS";
import { UNSTATED_LOOK } from "../physical-material/UNSTATED_LOOK";
import { namedSubstances } from "../physical-material/namedSubstances";
import { digestPlainContent } from "../plain-content/digestPlainContent";
import { plainDrawing } from "./plainDrawing";
import { prepareScopedRows } from "./prepareScopedRows";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { prepareLocalPoint } from "../rigid-transforms/rigidTransform/prepareLocalPoint";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { facing } from "../rigid-transforms/transform/facing";
import { identity } from "../rigid-transforms/transform/identity";
import { copyChildPartRows } from "./copyChildPartRows";
import { preparePartRestById } from "./preparePartRestById";
import { preparePartRows } from "./preparePartRows";
import { of } from "../rigid-transforms/transform/of";
import { multiply } from "../rotation/quaternion/multiply";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { cross, distance, dot, length, normalize, scale, subtract } from "../vectors/vector3";
import type { IAssemblyNames } from "./IAssemblyNames";
import type { IPartLineSpec } from "./IPartLineSpec";
import type { IPartWebSpec } from "./IPartWebSpec";
import type { IResolvedPartLayers } from "./IResolvedPartLayers";
import type { AutoMovieGeometryPartLaws } from "../../model/AutoMovieGeometryPartLaws";
import { applyPartCoats } from "../model-compiler/applyPartCoats";
import { selectPartAssembly } from "../model-compiler/selectPartAssembly";
import type { IModelMeasure } from "../model-draw/IModelMeasure";
import { roundedSum } from "../model-draw/roundedSum";
import { assembleDeformables } from "../model-compiler/assembleDeformables";
import type { ILinkNode } from "../model-compiler/ILinkNode";
import { assembleJoint } from "../model-compiler/assembleJoint";
import { assembleMass } from "../model-compiler/assembleMass";
import { assembleTopology } from "../model-compiler/assembleTopology";
import { scatterLeaf } from "../model-compiler/scatterLeaf";
import type { ISubtreePart } from "../model-compiler/ISubtreePart";
import { bindPartDraw } from "../model-compiler/bindPartDraw";
import { collectPartDraws } from "../model-compiler/collectPartDraws";
import { orderLinks } from "../model-compiler/orderLinks";
import { prepareKinematics } from "../model-compiler/prepareKinematics";
import { prepareSpanTargets } from "../model-compiler/prepareSpanTargets";
import { bindPartBeam } from "../part-laws/bindPartBeam";
import { bindPartLaws } from "../part-laws/bindPartLaws";
import { boundPartMass } from "../part-laws/boundPartMass";
import { finishPartLaws } from "../part-laws/finishPartLaws";
import { resolvePartFits } from "../part-laws/resolvePartFits";
import { allocateId } from "./allocateId";
import { balanceAllocated } from "./balanceAllocated";
import { reserveIds } from "./reserveIds";
import { bendPartFree } from "./bendPartFree";
import { bendPartSpan } from "./bendPartSpan";
import { bindPartPayload } from "./bindPartPayload";
import { buildPartFollowChain } from "./buildPartFollowChain";
import { buildPartTravelChain } from "./buildPartTravelChain";
import { chainSuppliedAxes } from "./chainSuppliedAxes";
import { checkAssemblySlot } from "./checkAssemblySlot";
import { checkPartFit } from "./checkPartFit";
import { checkRisingPlaces } from "./checkRisingPlaces";
import { coverMatter } from "./coverMatter";
import { compilePartCover } from "./compilePartCover";
import { tensionPartLine } from "./tensionPartLine";
import { compilePartLine } from "./compilePartLine";
import { compilePartWeb } from "./compilePartWeb";
import { prepareCage } from "../shape-term/prepareCage";
import { divideAllocated } from "./divideAllocated";
import { massAtMeasuredDensity } from "./massAtMeasuredDensity";
import { evaluatePartExpression } from "./evaluatePartExpression";
import { expandPartCourse } from "./expandPartCourse";
import { createPartGroupReader } from "./createPartGroupReader";
import { extractPartFaceTriangles } from "./extractPartFaceTriangles";
import { finalizePartLine } from "./finalizePartLine";
import { fitPartDrawings } from "./fitPartDrawings";
import { leafSiteBears } from "./leafSiteBears";
import { mapBallFreedoms } from "./mapBallFreedoms";
import { measureFormRowTravel } from "./measureFormRowTravel";
import { mirrorBallMotion } from "./mirrorBallMotion";
import { mirrorPartGeometry } from "./mirrorPartGeometry";
import { parseBallJoin } from "./parseBallJoin";
import { mirrorPartSolids } from "./mirrorPartSolids";
import { scaleEnvironmentLight } from "../environment-runtime/scaleEnvironmentLight";
import { scalePartGeometry } from "./scalePartGeometry";
import { scalePartSolids } from "./scalePartSolids";
import { importStatedRig } from "./importStatedRig";
import { importedBodyMass } from "./importedBodyMass";
import { partFrameToTransform } from "./partFrameToTransform";
import { partLook } from "./partLook";
import { partMatter } from "./partMatter";
import { partSurface } from "./partSurface";
import { prepareFormIdentity } from "./prepareFormIdentity";
import { projectPartLeafBounds } from "./projectPartLeafBounds";
import { projectPartLeafOrigin } from "./projectPartLeafOrigin";
import { readPartLaw } from "./readPartLaw";
import { renameFreedomLeader } from "./renameFreedomLeader";
import { resolvePartCouplings } from "./resolvePartCouplings";
import { resolvePartLayers } from "./resolvePartLayers";
import { samePartInputs } from "./samePartInputs";
import { mirrorLoose } from "./mirrorLoose";
import { mirrorRigCoupling } from "./mirrorRigCoupling";
import { moveStatedPlaces } from "./moveStatedPlaces";
import { scaleFreedom } from "./scaleFreedom";
import { scaleHolds } from "./scaleHolds";
import { scaleLineMatter } from "./scaleLineMatter";
import { scaleLoose } from "./scaleLoose";
import { scaleYield } from "./scaleYield";
import { setOwnProperty } from "./setOwnProperty";
import { stateAssemblyCoupling } from "./stateAssemblyCoupling";
import { stateAssemblyRig } from "./stateAssemblyRig";
import { transformToPartFrame } from "./transformToPartFrame";
import { unstatedPartLook } from "./unstatedPartLook";
import { validatePartBand } from "./validatePartBand";
import { validatePartGuide } from "./validatePartGuide";
import { validatePartYield } from "./validatePartYield";

/**
 * Compile a reusable part-model tree into immutable physical, kinematic and provenance tables.
 *
 * Topology is resolved from the declared base independently of authoring order, composing
 * `source * motion(0) * inverse(target)` at every structural join. Permanently fixed joins
 * collapse into their carrying rigid link while articulated joints and empty moving frames
 * keep their link identities. Each physical mass contribution is transformed once and
 * aggregated via the parallel-axis theorem.
 */
export function assemblePartModel(
  input: IAutoMovieGeometryPartInput,
): IAutoMovieResult<
  IAutoMovieGeometryPartCompiled,
  IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  IAutoMovieGeometryPartCompiled | null
> {
  const result = modelResult("model.assembly", (issues: ModelIssues): IAutoMovieGeometryPartCompiled => {
    const rigOnly: boolean = input.mass === "rig";
    const coats: Array<Parameters<typeof applyPartCoats>[0][number]> = [];
    const draws = collectPartDraws(input.drawn);
    const partRows = preparePartRows();
    const expandPartGroups = createPartGroupReader();
    const activeRefs: Set<string> = new Set();
    const substances = new Map<string, IAutoMovieModelSubstance>();
    const preparedParts = new Map<IAutoMovieGeometryPartCompiled, ReturnType<typeof prepareCompiledParts>>();
    const reflect = preparePartReflection();
    type BoundElement = Omit<IAutoMoviePartLeaf.IElement, "weight"> & {
      readonly weight: IAutoMoviePartLeaf.Weight | undefined;
    };
    const elements = new Map<
      IAutoMoviePartLeaf["element"],
      Map<Readonly<Record<string, number>>, {
        readonly units: Readonly<Record<string, string>>;
        readonly element: BoundElement;
      }>
    >();
    const drawings = new Map<
      NonNullable<IAutoMoviePartLeaf["drawing"]>,
      Map<Readonly<Record<string, number>>, {
        readonly units: Readonly<Record<string, string>>;
        readonly form: IAutoMovieModelDrawing["form"];
      }>
    >();
    const boundControls = new Map<NonNullable<IAutoMoviePartLeaf["form"]>, {
      readonly values: Readonly<Record<string, number>>;
      readonly units: Readonly<Record<string, string>>;
      readonly form: IAutoMoviePartForm;
    }>();
    const identify = prepareFormIdentity();
    // Declaration lookup depends only on the id. Compiled records and copies
    // are occurrence-dependent and must still be asked at their own paths.
    let declarations: Map<string, IAutoMoviePartUse | null> | undefined;
    function declarationOf(id: string): IAutoMoviePartUse | null {
      if (!input.resolve) return null;
      const known = declarations?.get(id);
      if (known !== undefined) return known;
      const value = input.resolve(id);
      (declarations ??= new Map()).set(id, value);
      return value;
    }
    const formsCache = new Map<number, readonly IModelForm[]>();
    const formedCache = new Map<number, readonly IModelForm[]>();
    let elementsForScatter: Map<readonly IModelForm[], ReturnType<typeof prepareScatterElement>> | undefined;
    function scatterElement(forms: readonly IModelForm[]): ReturnType<typeof prepareScatterElement> {
      const known = elementsForScatter?.get(forms);
      if (known) return known;
      const prepared = prepareScatterElement(forms);
      (elementsForScatter ??= new Map()).set(forms, prepared);
      return prepared;
    }
    let refineCage: ReturnType<typeof prepareCage> | undefined;
    const stockVolumes = new Map<number, number>();
    const unstatedLooks: Map<"color" | "roughness", IUnstatedLook> = new Map();
    let pathDepCounter: number = 0;
    const countUnstatedLooks = (): number => {
      let total: number = 0;
      for (const row of unstatedLooks.values()) total += row.names.length;
      return total;
    };
    const baseValues: Readonly<Record<string, number>> = input.bindings ?? {};
    const baseUnits: Readonly<Record<string, string>> = input.units ?? {};
    if (!rigOnly && input.root.densityFrom !== undefined)
      issues.tell("model.mass", "conflict", ["root", "densityFrom"],
        "A density source requires an enclosing assembly.");
    const rootTree: ISubtree = buildUse(
      input.root,
      [input.id],
      ["root"],
      { detail: input.detail ?? "low", detailStated: false },
      baseValues,
      baseUnits,
      issues,
    );

    // Unclaimed allocated leaves remaining at the root have no enclosing mass budget.
    if (!rigOnly && !input.reference) for (const pending of rootTree.pendingAllocated) {
      issues.tell(
        "model.mass",
        "reference",
        pending.path,
        `Allocated leaf weight requires an enclosing assembly totalKg.`,
        pending.share,
      );
    }

    const {
      orderedLinks, linkFramesMap, linkParentsMap, linkChildrenMap, jointHomesMap,
      jointDrivesMap, explicitDrivesMap, jointPathsMap,
    } = prepareKinematics(rootTree);

    const { parts, solids, cells, features, partLinks, fixedParts, partsByLink, surfaces, stems } =
      assembleTopology(rootTree, linkFramesMap);

    // Build compiled joints list in topological order from root outward.
    const joints: IAutoMovieModelProducts.IJoint[] = [];
    for (const linkId of orderedLinks) {
      const node: ILinkNode = rootTree.links.get(linkId)!;
      if (node.joint) joints.push(assembleJoint(linkId, rootTree.rootLink, node, partsByLink.get(linkId) ?? []));
    }

    /** The link of each site that a coupling may name. */
    const siteLinks: Map<string, string> = new Map(
      [...rootTree.keyedSites].map(([id, { link }]) => [id, link]),
    );
    for (const { sites: stated } of rootTree.stated)
      for (const { id, on } of stated ?? [])
        if (on.type === "link") siteLinks.set(id, on.id);

    // Resolve rig couplings, follower cycles, conflicting drivers and latches.
    const { laws, latches, rigCouplings } = resolvePartCouplings(
      rootTree.couplings,
      jointDrivesMap,
      explicitDrivesMap,
      jointPathsMap,
      rootTree.channels,
      (id) => siteLinks.get(id) ?? linkParentsMap.get(id) ?? null,
      issues,
      new Set(joints.filter(({ motion }) => motion?.type === "ball").map(({ id }) => id)),
    );
    // A coordinate that a law leaves some room keeps a value of its own.
    const followerTargets: ReadonlySet<string> = new Set(
      laws
        .filter(({ slack }) => slack === undefined || slack[0] === slack[1])
        .map((law) => law.id),
    );

    // Allocation, balance and validation belong to the declaration. Rest
    // transforms and tensors belong to the first physical product reader.
    if (!rigOnly) boundPartMass(rootTree.massItems, rootTree.parts, rootTree.partLaws, issues);
    const { deferred, masses, moments, properties, linkProperties } =
      assembleMass(rootTree.massItems, linkFramesMap, input.mass, issues);
    const unweighed: string[] = [];
    const unknownMass: string[] = [];
    for (const item of rootTree.parts) {
      if (deferred ? deferred.has(item.id) : Object.hasOwn(masses, item.id)) continue;
      unweighed.push(item.id);
      if (!item.drawnOnly && !item.weightless) unknownMass.push(item.id);
    }

    // Finalize public ports, controls, sites, bands, boundaries, seams, occurrences.
    const ports: Record<string, IAutoMovieGeometryPartCompiled.IPort> = {};
    for (const [name, port] of rootTree.ports) {
      const linkFrame: IAutoMovieTransform = linkFramesMap.get(port.link) ?? identity();
      setOwnProperty(ports, name, {
        link: port.link,
        frame: port.frame,
        restFrame: compose(linkFrame, port.frame),
        accepts: port.accepts,
        ...(port.fit !== undefined ? { fit: port.fit } : {}),
        ...(port.edgeRun && { edgeRun: port.edgeRun }),
        occurrence: port.occurrence,
      });
    }

    const controls: Record<string, IAutoMovieGeometryPartCompiled.IControl> = {};
    for (const [name, control] of rootTree.controls) {
      if (control.kind === "joint") {
        const node: ILinkNode | undefined = rootTree.links.get(control.target);
        const info: IPartJointInfo | undefined = node?.joint;
        const drive = info?.drive ?? control.drive;
        const isFollower: boolean = drive === "follower" || followerTargets.has(control.target);
        const ballFreedom =
          info?.kind === "ball" &&
          info.motion &&
          (control.axisId === "x" || control.axisId === "y" || control.axisId === "twist")
            ? info.motion[control.axisId]
            : undefined;
        setOwnProperty(controls, name, {
          kind: "joint",
          target: control.target,
          ...(control.axisId !== undefined ? { axisId: control.axisId } : {}),
          drive: isFollower ? "follower" : drive,
          writable: !isFollower && drive === "independent",
          unit: ballFreedom ? "deg" : (info?.unit ?? control.unit),
          range: ballFreedom
            ? (ballFreedom.range ? [ballFreedom.range.least, ballFreedom.range.most] : null)
            : (info ? info.range : control.range),
          home: ballFreedom ? ballFreedom.rest : (info ? info.home : control.home),
          occurrence: control.occurrence,
        });
      } else {
        const channel: IAutoMovieGeometryPartCompiled.IChannel | undefined =
          rootTree.channels.get(control.target);
        const isFollower: boolean = followerTargets.has(control.target);
        setOwnProperty(controls, name, {
          kind: "channel",
          target: control.target,
          drive: isFollower ? "follower" : "independent",
          writable: !isFollower,
          unit: channel?.unit ?? control.unit,
          range: channel?.range ?? control.range,
          home: channel?.rest ?? control.home,
          occurrence: control.occurrence,
        });
      }
    }

    const sites: Record<string, IAutoMovieGeometryPartCompiled.ISite> = {};
    const affordances: IAutoMovieModelPlace[] = [];
    const contacts: IAutoMovieModelProducts.IContact[] = [];
    for (const [name, site] of rootTree.sites) {
      const linkFrame: IAutoMovieTransform = linkFramesMap.get(site.link) ?? identity();
      const restFrame: IAutoMovieTransform = compose(linkFrame, site.frame);
      setOwnProperty(sites, name, {
        link: site.link,
        frame: site.frame,
        restFrame,
        surface: site.surface,
        ...(site.width !== undefined ? { width: site.width } : {}),
        ...(site.depth !== undefined ? { depth: site.depth } : {}),
        ...(site.height !== undefined ? { height: site.height } : {}),
        ...(site.holds !== undefined ? { holds: site.holds } : {}),
        ...(site.load !== undefined ? { load: site.load } : {}),
        ...(site.material !== undefined ? { material: site.material } : {}),
        occurrence: site.occurrence,
      });
      affordances.push({
        id: name,
        frame: restFrame,
        extent: null,
        ...(site.width !== undefined ? { width: site.width } : {}),
        ...(site.depth !== undefined ? { depth: site.depth } : {}),
        ...(site.height !== undefined ? { height: site.height } : {}),
        ...(site.touches !== undefined ? { surface: site.touches } : {}),
        ...(site.holds !== undefined ? { holds: site.holds } : {}),
        ...(site.load !== undefined ? { load: site.load } : {}),
        ...(site.link !== rootTree.rootLink ? { rides: site.link } : {}),
      });
      if (site.material !== undefined && rootTree.links.has(name))
        issues.warn(
          "model.assembly",
          "unsupported",
          ["root", "sites", name],
          `The site "${name}" has the name of a joint, whose link keeps it, so its material "${site.material}" is left out.`,
          site.material,
          "Give the site or the joint another name.",
        );
      const carrierPart = site.carrierPart ?? partsByLink.get(site.link)?.[0];
      if (carrierPart !== undefined) {
        contacts.push({
          id: name,
          part: carrierPart,
          point: restFrame.translation,
          normal: rotateVector(restFrame.rotation, { x: 0, y: 1, z: 0 }),
        });
      }
    }

    // Resolve internal hold sites created by fixed joins fastening cords or sheets.
    const holdRemap: Map<string, string> = new Map();
    const takenSiteIds: Map<string, number> = reserveIds(Object.keys(sites));
    if (rootTree.yieldHolds.size > 0) {
      // A hold and a site are one where their frames differ by no more than the rounding of the
      // translations that both are composed of.
      let reach: number = 0;
      for (const { link, frame } of [...Object.values(sites), ...rootTree.yieldHolds.values()])
        reach = Math.max(
          reach,
          length((linkFramesMap.get(link) ?? identity()).translation) + length(frame.translation),
        );
      const near: number = weldDistance(reach);
      // Twice as wide, so two places within `near` lie in neighbouring cells after rounding too.
      const holdCell: number = near > 0 ? 2 * near : 1;
      const cellKey = (ix: number, iy: number, iz: number): string => `${ix},${iy},${iz}`;
      const cellOf = (p: IAutoMovieVector3): readonly [number, number, number] => [
        Math.floor(p.x / holdCell),
        Math.floor(p.y / holdCell),
        Math.floor(p.z / holdCell),
      ];
      type IIndexedSite = {
        readonly name: string;
        readonly site: IAutoMovieGeometryPartCompiled.ISite;
        readonly facing: IAutoMovieVector3;
      };
      const gridByLink: Map<string, Map<string, IIndexedSite[]>> = new Map();
      const indexSite = (
        name: string,
        site: IAutoMovieGeometryPartCompiled.ISite,
        facingDir: IAutoMovieVector3,
      ): void => {
        let grid = gridByLink.get(site.link);
        if (!grid) {
          grid = new Map();
          gridByLink.set(site.link, grid);
        }
        const [ix, iy, iz] = cellOf(site.restFrame.translation);
        const key: string = cellKey(ix, iy, iz);
        let bucket = grid.get(key);
        if (!bucket) {
          bucket = [];
          grid.set(key, bucket);
        }
        bucket.push({ name, site, facing: facingDir });
      };
      for (const [siteName, existing] of Object.entries(sites)) {
        indexSite(
          siteName,
          existing,
          rotateVector(existing.restFrame.rotation, { x: 0, y: 1, z: 0 }),
        );
      }
      for (const [holdId, hold] of rootTree.yieldHolds) {
        const linkFrame: IAutoMovieTransform = linkFramesMap.get(hold.link) ?? identity();
        const restFrame: IAutoMovieTransform = compose(linkFrame, hold.frame);
        const holdFacing: IAutoMovieVector3 = rotateVector(restFrame.rotation, {
          x: 0,
          y: 1,
          z: 0,
        });
        // Reuse a site of the same link that has the same place and faces the same way.
        let matchedSite: string | undefined;
        const grid = hold.surface ? undefined : gridByLink.get(hold.link);
        if (grid) {
          const [ix, iy, iz] = cellOf(restFrame.translation);
          for (let dx: number = -1; dx <= 1 && matchedSite === undefined; ++dx) {
            for (let dy: number = -1; dy <= 1 && matchedSite === undefined; ++dy) {
              for (let dz: number = -1; dz <= 1 && matchedSite === undefined; ++dz) {
                const bucket = grid.get(cellKey(ix + dx, iy + dy, iz + dz));
                if (!bucket) continue;
                for (const entry of bucket) {
                  if (
                    entry.site.surface?.type !== "line" &&
                    distance(entry.site.restFrame.translation, restFrame.translation) <= near &&
                    distance(entry.facing, holdFacing) <= weldDistance(1)
                  ) {
                    matchedSite = entry.name;
                    break;
                  }
                }
              }
            }
          }
        }
        if (matchedSite !== undefined) {
          holdRemap.set(holdId, matchedSite);
          continue;
        }
        const finalId: string = allocateId(takenSiteIds, holdId);
        holdRemap.set(holdId, finalId);
        const createdSite: IAutoMovieGeometryPartCompiled.ISite = {
          link: hold.link,
          frame: hold.frame,
          restFrame,
          surface: hold.surface ?? { type: "point" },
          occurrence: hold.occurrence,
        };
        setOwnProperty(sites, finalId, createdSite);
        indexSite(finalId, createdSite, holdFacing);
        affordances.push({
          id: finalId,
          frame: restFrame,
          extent: null,
          surface: hold.surface ?? { type: "point" },
          ...(hold.link !== rootTree.rootLink ? { rides: hold.link } : {}),
        });
        const carrierPart: string | undefined =
          hold.carrierPart ?? partsByLink.get(hold.link)?.[0];
        if (carrierPart !== undefined) {
          contacts.push({
            id: finalId,
            part: carrierPart,
            point: restFrame.translation,
            normal: holdFacing,
          });
        }
      }
    }

    const compiledYields = assembleDeformables(rootTree.yields, holdRemap);

    const spans: IAutoMovieCompiledModel.ILine[] = rootTree.lines.length === 0 ? [] : (() => {
      let index: Map<string, IAutoMovieTransform> | undefined;
      const partRestById = {
        get: (id: string) => (index ??= preparePartRestById(parts)).get(id),
      };
      return rootTree.lines.map(
      (lineSpec: IPartLineSpec): IAutoMovieCompiledModel.ILine =>
        finalizePartLine(
          lineSpec,
          rootTree.rootLink,
          linkFramesMap,
          partsByLink,
          partRestById,
          (anchor: IPartLineSpec.IAnchor): string => {
            const localFrame: IAutoMovieTransform = anchor.offset
              ? {
                  ...anchor.portFrame,
                  translation: preparePoint({
                    position: anchor.portFrame.translation,
                    rotation: anchor.portFrame.rotation,
                  })({
                    x: anchor.offset[0],
                    y: anchor.offset[1],
                    z: anchor.offset[2],
                  }),
                }
              : anchor.portFrame;
            const linkFrame: IAutoMovieTransform =
              linkFramesMap.get(anchor.link) ?? identity();
            const restFrame: IAutoMovieTransform = compose(linkFrame, localFrame);
            const finalId: string = allocateId(takenSiteIds, `${lineSpec.partId}#anchor`);
            setOwnProperty(sites, finalId, {
              link: anchor.link,
              frame: localFrame,
              restFrame,
              surface: { type: "point" },
              occurrence: anchor.occurrence,
            });
            affordances.push({
              id: finalId,
              frame: restFrame,
              extent: null,
              surface: { type: "point" },
              ...(anchor.link !== rootTree.rootLink ? { rides: anchor.link } : {}),
            });
            return finalId;
          },
        ),
      );
    })();

    const lights: IAutoMovieModel.ILight[] = rootTree.lights.map(
      (entry: ISubtreeLight): IAutoMovieModel.ILight => ({
        link: entry.link === rootTree.rootLink ? null : entry.link,
        light: entry.light,
      }),
    );

    const bands: Record<string, IAutoMovieGeometryPartCompiled.IBand> = {};
    for (const [name, band] of rootTree.bands) {
      const linkFrame: IAutoMovieTransform = linkFramesMap.get(band.link) ?? identity();
      const restFrame: IAutoMovieTransform = compose(linkFrame, band.frame);
      setOwnProperty(bands, name, {
        ...band,
        restFrame,
      });
    }

    const boundaries: Record<string, IAutoMovieGeometryPartCompiled.IBoundary> = {};
    for (const [name, boundary] of rootTree.boundaries) {
      setOwnProperty(boundaries, name, finalizeBoundary(boundary, linkFramesMap));
    }

    const seams: IAutoMovieGeometryPartCompiled.ISeam[] = rootTree.seams.map(
      (seam: ISubtreeSeam): IAutoMovieGeometryPartCompiled.ISeam => ({
        a: seam.a ? finalizeBoundary(seam.a, linkFramesMap) : null,
        b: seam.b ? finalizeBoundary(seam.b, linkFramesMap) : null,
        policy: seam.policy,
        assembly: seam.assembly,
        sourcePath: seam.sourcePath,
      }),
    );

    const occurrences: IAutoMovieGeometryPartCompiled.IOccurrence[] =
      rootTree.occurrences.map(
        (occ: ISubtreeOccurrence): IAutoMovieGeometryPartCompiled.IOccurrence => {
          const linkFrame: IAutoMovieTransform = linkFramesMap.get(occ.link) ?? identity();
          return {
            path: occ.path,
            ...(occ.measured && { measured: occ.measured }),
            ...(occ.continuation && { continuation: true as const }),
            link: occ.link,
            frameInLink: occ.frameInLink,
            restFrame: compose(linkFrame, occ.frameInLink),
            detail: occ.detail,
            detailStated: occ.detailStated,
            partIds: occ.partIds,
            drawingForm: occ.drawingForm,
            ...(occ.shape && { shape: occ.shape }),
            ...(occ.strutWall && { strutWall: occ.strutWall }),
            requiresDrawing: occ.requiresDrawing,
            deforming: occ.deforming,
            drawnOnly: occ.drawnOnly,
            ...(occ.imported ? { imported: true as const } : {}),
            ...(occ.mirror !== undefined ? { mirror: occ.mirror } : {}),
            ...(occ.scale !== undefined ? { scale: occ.scale } : {}),
            material: occ.material,
            sourcePath: occ.sourcePath,
          };
        },
      );

    // One id means one look and one image, whichever part or model brought it.
    const materials: IAutoMovieMaterial[] = firstOfEach(rootTree.materials);
    applyPartCoats(coats, occurrences, parts, materials, rootTree.outputs, rootTree.drawingGroups, issues);
    const images: IAutoMovieImage[] = firstOfEach(rootTree.images);
    for (const [field, { path, names }] of unstatedLooks)
      issues.warnings.push(unstatedPartLook(field, path, names));
    const channelsRecord: Record<string, IAutoMovieGeometryPartCompiled.IChannel> =
      Object.fromEntries(rootTree.channels);
    const stated: IAutoMovieModelProducts.IStatedRig = publishStatedRig(
      rootTree,
      rigCouplings,
    );
    const statedRig: IAutoMovieModelProducts.IStatedRig | null =
      rootTree.channels.size > 0 || Object.keys(stated).length > 0
        ? {
            ...stated,
            ...(rootTree.channels.size > 0
              ? {
                  channels: [...rootTree.channels.values()].map((ch) => ({
                    id: ch.id,
                    unit: ch.unit,
                    range:
                      ch.range !== null
                        ? { least: ch.range[0], most: ch.range[1] }
                        : null,
                    rest: ch.rest,
                    ...(ch.speed !== undefined ? { speed: ch.speed } : {}),
                    ...(ch.tolerance !== undefined ? { tolerance: ch.tolerance } : {}),
                  })),
                }
              : {}),
          }
        : null;

    const { restitution, drag, contact }: NonNullable<ISubtree["flight"]> =
      rootTree.flight ?? { restitution: null, drag: null, contact: null };
    const ownSubstances = substances.size ? Object.fromEntries(substances) : undefined;
    const compiledModel: IAutoMovieCompiledModel = {
      id: input.id,
      name: input.id,
      archetype: "part-model",
      parts,
      materials,
      images,
      affordances,
      cells,
      masses,
      properties,
      surfaces,
      ...(ownSubstances && { substances: ownSubstances }),
      frictions: {},
      yields: compiledYields,
      entity: null,
      material: null,
      contact,
      friction: null,
      kineticFriction: null,
      restitution,
      drag,
      spans,
      stems,
      fractures: rootTree.fractures ?? [],
      ...draws.finish(properties?.mass),
    };

    let sceneJointIds: Record<string, string> | undefined;
    const scene: IAutoMovieModel = {
      id: input.id,
      name: input.id,
      origin: "generated",
      ...(Object.keys(stems).length && { stems }),
      parts,
      materials,
      images,
      body: properties
        ? {
            mass: properties.mass,
            centerOfMass: properties.centerOfMass,
            ...(restitution !== null && { restitution }),
            ...(drag && { drag }),
            ...(contact && { contact }),
          }
        : null,
      affordances: scenePlaces(affordances, joints, linkFramesMap, (name, joint) => {
        sceneJointIds ??= {};
        setOwnProperty(sceneJointIds, name, joint);
      }),
      asset: null,
      ...(lights.length > 0 ? { lights } : {}),
      ...(rootTree.outputs.length > 0 ? { outputs: rootTree.outputs } : {}),
    };

    const webs: Record<string, IAutoMovieGeometryPartCompiled.IWeb> = {};
    for (const webSpec of rootTree.webs) {
      setOwnProperty(webs, webSpec.partId, {
        partId: webSpec.partId,
        rows: webSpec.rows,
        cols: webSpec.cols,
        closed: webSpec.closed,
        smooth: webSpec.smooth,
        anchors: webSpec.anchors,
      });
    }

    const compiled: IAutoMovieGeometryPartCompiled = {
      id: input.id,
      rootLink: rootTree.rootLink,
      model: compiledModel,
      ...(rootTree.partLaws && { partLaws: rootTree.partLaws }),
      scene,
      ...(sceneJointIds && { sceneJointIds }),
      fixedParts,
      features,
      contacts,
      unweighed,
      unknownMass,
      ...(rootTree.webs.length > 0 && { webs }),
      ...(deferred && { deferredMass: rootTree.massItems }),
      ...(rootTree.bodyGroups && { bodyGroups: rootTree.bodyGroups }),
      ...(input.reference && rootTree.pendingAllocated.length > 0 && {
        pendingAllocated: rootTree.pendingAllocated,
      }),
      solids,
      joints,
      links: partLinks,
      linkFrames: Object.fromEntries(linkFramesMap),
      linkParents: Object.fromEntries(linkParentsMap),
      linkChildren: Object.fromEntries(linkChildrenMap),
      masses,
      moments,
      linkProperties,
      jointHomes: Object.fromEntries(jointHomesMap),
      jointDrives: Object.fromEntries(jointDrivesMap),
      ports,
      controls,
      sites,
      ...(rootTree.ownLinks && { ownLinks: rootTree.ownLinks }),
      ...(rootTree.courseKeys && { courseKeys: rootTree.courseKeys }),
      ...(rootTree.absentCourseKeys && { absentCourseKeys: rootTree.absentCourseKeys }),
      ...(rootTree.absentExports && { absentExports: rootTree.absentExports }),
      ...(rootTree.absentCourse && { absentCourse: true as const }),
      ...(rootTree.looseParts && { looseParts: rootTree.looseParts }),
      bands,
      boundaries,
      seams,
      occurrences,
      channels: channelsRecord,
      laws,
      latches,
      statedRig,
      ...(rootTree.forms.length > 0
        ? {
            forms: rootTree.forms.map((f): IAutoMovieGeometryPartCompiled.IForm => {
              let restMass: number | null = null;
              if (
                f.partIds.length > 0 &&
                f.partIds.every((pid) => Object.hasOwn(masses, pid))
              ) {
                let sum: number = 0;
                for (const pid of f.partIds) sum += masses[pid]!;
                restMass = sum;
              }
              return {
                link: f.link,
                form: {
                  channel: f.channel,
                  replace: f.partIds,
                  solidId: f.solidId,
                  material: f.material,
                  transform: {
                    position: f.frameInLink.translation,
                    rotation: f.frameInLink.rotation,
                  },
                  ...(f.mirror !== undefined ? { mirror: f.mirror } : {}),
                  mass: f.mass,
                  restMass,
                  restVolume: f.restVolume,
                  rows: f.rows,
                },
              };
            }),
          }
        : {}),
      ...(rootTree.drawingGroups && rootTree.drawingGroups.length > 0
        ? { drawingGroups: rootTree.drawingGroups }
        : {}),
      substances: namedSubstances([
        ...Object.values(surfaces),
        ...Object.values(solids).flatMap((shapes) =>
          shapes.map(({ material }) => material),
        ),
        ...[...rootTree.sites.values()].flatMap(({ material }) => material ?? []),
        ...[...rootTree.bands.values()].map(({ material }) => material),
        ...substances.keys(),
      ], ownSubstances),
    };
    if (!rootTree.partLaws) return compiled;
    // The built scene states the overlaps of its parts. The fits product checks
    // them through the poses, so a fault here is only a warning beside the model.
    const declared: ModelIssues = new ModelIssues();
    const fits = resolvePartFits(compiled, declared);
    issues.warnings.push(
      ...declared.errors.map((fault) => ({ ...fault, severity: "warning" as const })),
      ...declared.warnings,
    );
    return fits.length ? { ...compiled, scene: { ...scene, fits } } : compiled;

    function buildUse(
      use: IAutoMoviePartUse,
      occPath: readonly string[],
      sourcePath: readonly (string | number)[],
      enclosingDetail: IDetail,
      enclosingValues: Readonly<Record<string, number>>,
      enclosingUnits: Readonly<Record<string, string>>,
      issues: ModelIssues,
      copyOverride?: IAutoMoviePartCopy,
      enclosingSeed?: number,
      inheritedChoices?: Readonly<Record<string, string>>,
    ): ISubtree {
      if (use.coats && Object.keys(use.coats).length) {
        coats.push({ path: occPath, source: sourcePath, coats: use.coats });
        ++pathDepCounter;
      }
      const rawScale: number | undefined = use.scale;
      const useScale: number | undefined = rawScale === undefined ? 1
        : rawScale > 0 && rawScale < Infinity ? rawScale : undefined;
      if (useScale === undefined) {
        issues.tell(
          "model.assembly",
          "range",
          [...sourcePath, "scale"],
          `Use scale must be a positive finite number; received ${rawScale}.`,
          rawScale ?? null,
        );
        return emptySubtree();
      }
      const bound = bindPartDraw(use, copyOverride, occPath, sourcePath, enclosingValues,
        enclosingUnits, enclosingSeed, input.drawn !== undefined, issues, (path, draw) => {
          ++pathDepCounter;
          draws.append(path, draw);
        });
      const effectiveSeed: number | undefined = bound.seed;
      const choices = inheritedChoices && Object.keys(bound.choices).length
        ? { ...inheritedChoices, ...bound.choices } : inheritedChoices ?? bound.choices;
      const unknowns = use.unknowns ?? (use.part.type === "assembly" || use.part.type === "leaf"
        ? use.part.unknowns : undefined);
      const solved = bindPartLaws(use, bound.values, bound.units, choices, sourcePath, issues);
      if (unknowns)
        for (const { id } of unknowns)
          if (Object.hasOwn(solved.values, id)) {
            ++pathDepCounter;
            draws.solved(occPath, id, solved.values[id]!, solved.units[id] ?? "");
          }
      use = solved.use;
      const { values: mergedValues, units: mergedUnits } = solved;

      // A copy comes before its use, then the root that the use refers to, then what encloses it.
      const detailOf = (referred?: "low" | "high"): IDetail => {
        const own: "low" | "high" | undefined = copyOverride?.detail ?? use.detail ?? referred;
        return own === undefined
          ? enclosingDetail
          : { detail: own, detailStated: occPath.length > 1 };
      };
      const sizeUse = (built: ISubtree, applyScale: boolean): ISubtree => {
        const mirrored: ISubtree =
          use.mirror !== undefined
            ? mirrorSubtree(built, use.mirror, reflect, (read) =>
                issues.attempt("model.assembly", [...sourcePath, "mirror"], read))
            : built;
        return applyScale && useScale !== 1 ? scaleSubtree(mirrored, useScale, issues) : mirrored;
      };
      const finishUse = (built: ISubtree, applyScale: boolean = true): ISubtree => {
        const scaled = sizeUse(built, applyScale);
        // Groups also state laws. The build of the assembly tells their faults.
        const lawful = use.part.type === "assembly" && use.part.groups
          ? { ...use, part: expandPartGroups(use.part) } : use;
        const placement = finishPartLaws(lawful, mergedValues, mergedUnits, choices, occPath,
          sourcePath, scaled, () => computeLocalLinkFrames(scaled), input.resolveCarrier, issues);
        const result: ISubtree = placement ? placeOccurrence(scaled, placement) : scaled;
        if (!isRootOccurrence(occPath) && use.slot !== undefined) {
          checkAssemblySlot(
            {
              ports: result.ports,
              sites: result.sites,
              controls: result.controls,
              measureParts: () => {
                const frames = computeLocalLinkFrames(result);
                return result.parts.map((p) => ({
                  geometry: p.geometry,
                  transform: compose(frames.get(p.link) ?? identity(), p.frameInLink),
                }));
              },
            },
            use.slot,
            enclosingValues,
            enclosingUnits,
            authoredUsePath(sourcePath),
            issues,
            { values: mergedValues, units: mergedUnits },
          );
          const mount = use.slot.demand?.mount;
          if (mount !== undefined && !result.ports.has(mount)) result.unmounted = true;
        }
        return result;
      };
      const part = use.part;
      if (part.type === "reference") {
        const refId: string = part.id;
        if (activeRefs.has(refId)) {
          issues.tell(
            "model.assembly",
            "cycle",
            [...sourcePath, "part"],
            `Cyclic part-model reference through "${refId}".`,
            refId,
          );
          return emptySubtree();
        }
        if (input.resolveCompiled !== undefined) ++pathDepCounter;
        const precompiled: IAutoMovieGeometryPartCompiled | null =
          input.resolveCompiled?.(refId, occPath) ?? null;
        if (precompiled !== null) {
          draws.append(occPath, precompiled.model);
          let prepared = preparedParts.get(precompiled);
          if (!prepared) {
            prepared = prepareCompiledParts(precompiled);
            preparedParts.set(precompiled, prepared);
            // A prepared child already validated these records. Only collisions
            // with other declarations are new in the parent assembly.
            for (const record of Object.values(precompiled.substances))
              if (!Object.hasOwn(COMMON_MATERIALS, record.id))
                issues.attempt("model.material", [...sourcePath, "part"], () =>
                  addSubstance(substances, record));
          }
          // Non-null resolveCompiled records already incorporate folded reference scale (#8814).
          return finishUse(
            subtreeFromCompiled(
              precompiled,
              prepared,
              occPath,
              sourcePath,
              detailOf(copyOverride?.detail === undefined && use.detail === undefined
                ? declarationOf(refId)?.detail : undefined),
              issues,
            ),
            false,
          );
        }
        const resolvedUse: IAutoMoviePartUse | null = declarationOf(refId);
        if (resolvedUse === null) {
          issues.tell(
            "model.assembly",
            "reference",
            [...sourcePath, "part"],
            `Missing referenced part-model "${refId}".`,
            refId,
          );
          return emptySubtree();
        }
        const { detail: referred, ...rest } = resolvedUse;
        activeRefs.add(refId);
        try {
          return finishUse(
            buildUse(
              {
                ...rest,
                ...(use.draw && { draw: use.draw }),
                ...(use.seed !== undefined && { seed: use.seed }),
                ...(copyOverride?.seed !== undefined && { seed: copyOverride.seed }),
                values: { ...rest.values, ...bound.local },
                choices: { ...rest.choices, ...choices },
              },
              occPath,
              [...sourcePath, "part"],
              detailOf(referred),
              mergedValues,
              mergedUnits,
              issues,
              undefined,
              effectiveSeed,
              choices,
            ),
          );
        } finally {
          activeRefs.delete(refId);
        }
      }

      if (part.type === "leaf" && "surfaceEnds" in part.element.shape && part.element.shape.surfaceEnds) {
        const path = [...sourcePath, "element", "shape"];
        if (isRootOccurrence(occPath)) {
          issues.tell("model.assembly", "reference", [...path, "surfaceEnds"],
            "A surface stop needs a sibling in the enclosing assembly.");
          return emptySubtree();
        }
        ++pathDepCounter;
        // Only independently placed ports may locate the member that defines their surface.
        const ports = Object.fromEntries(Object.entries(part.ports).filter(([, port]) => !port.project));
        const pending = sizeUse(buildFrame({ type: "frame", ports }, occPath, sourcePath,
          detailOf(), mergedValues, mergedUnits, issues, choices), true);
        pending.finishSpan = (lookup) => {
          const shape = issues.attempt("model.assembly", path, () => {
            const boundShape = bindPartPayload<Pick<IAutoMoviePartLeaf.IElement, "shape">>(
              { shape: part.element.shape }, mergedValues, mergedUnits,
            ).shape;
            if (boundShape.type !== "strut" && boundShape.type !== "path")
              throw new RangeError("Only a strut or a path may end on a sibling.");
            return terminateSpan(boundShape, (name) => {
              const local = lookup(name);
              const scaled = useScale === 1 ? local : scalePartSolids(local, 1 / useScale);
              const solids = use.mirror ? mirrorPartSolids(scaled, use.mirror) : scaled;
              const frame = identity();
              return { frame, forms: solids.map((solid) => ({ frame, solid })) };
            }, { issues, path });
          });
          if (!shape) return emptySubtree();
          return finishUse(buildPart({ ...part, element: { ...part.element, shape } }, occPath,
            sourcePath, detailOf(), mergedValues, mergedUnits, issues, choices, effectiveSeed));
        };
        return pending;
      }
      return finishUse(
        buildPart(
          part,
          occPath,
          sourcePath,
          detailOf(),
          mergedValues,
          mergedUnits,
          issues,
          choices ?? {},
          effectiveSeed,
        ),
      );
    }

    /** Skip an inactive mount before touching its frame, binding or link. */
    function activeMount(
      choices: Readonly<Record<string, string>>,
      when: IAutoMoviePartPort["when"],
      path: readonly (string | number)[],
      issues: ModelIssues,
    ): boolean {
      return holdsChoice(choices, when, ({ finding }) =>
        issues.errors.push(finding("model.bind", path)));
    }

    function buildPart(
      part: IAutoMoviePart,
      occPath: readonly string[],
      sourcePath: readonly (string | number)[],
      detail: IDetail,
      values: Readonly<Record<string, number>>,
      units: Readonly<Record<string, string>>,
      issues: ModelIssues,
      choices: Readonly<Record<string, string>>,
      enclosingSeed?: number,
    ): ISubtree {
      switch (part.type) {
        case "leaf":
          return flying(part.flight, buildLeaf(part, occPath, sourcePath, detail, values, units, issues, choices));
        case "frame":
          return buildFrame(part, occPath, sourcePath, detail, values, units, issues, choices);
        case "import":
          return buildImport(part, occPath, sourcePath, detail, values, units, issues, choices);
        case "assembly": {
          const built: ISubtree = buildAssembly(part, occPath, sourcePath, detail, values, units, issues, choices, enclosingSeed);
          return part.flight !== undefined && "use" in part.flight
            ? built
            : flying(part.flight, built);
        }
      }

      /** Read how a part flies; retained on `ownFlight` for parent forwarding and published at root. */
      function flying(
        flight: IAutoMoviePartLeaf["flight"] | undefined,
        tree: ISubtree,
      ): ISubtree {
        if (flight === undefined) return tree;
        type Flight = Pick<IAutoMovieModelPhysics, "drag" | "restitution" | "outcome">;
        const path = (key: keyof Flight): readonly (string | number)[] =>
          [...sourcePath, "flight", key];
        const read = <Key extends keyof Flight>(key: Key): Flight[Key] | undefined =>
          issues.attempt("model.bind", path(key), (): Flight[Key] =>
            bindPartPayload<Flight>({ [key]: flight[key] }, values, units)[key]);
        const hasFragments: boolean = isRootOccurrence(occPath)
          ? Boolean(tree.fractures?.length)
          : Boolean(
              tree.fragments &&
                [...tree.fragments.values()].some((p) => p.length > 0),
            );
        const ownFlight: NonNullable<ISubtree["flight"]> = {
          restitution: modelRestitution(read("restitution"), path("restitution"), issues),
          drag: modelDrag(read("drag")),
          contact: modelOutcome(
            read("outcome"),
            hasFragments,
            path("outcome"),
            [...path("outcome"), "fracture"],
            issues,
          ),
        };
        tree.ownFlight = ownFlight;
        if (isRootOccurrence(occPath)) tree.flight = ownFlight;
        return tree;
      }
    }

    function buildLeaf(
      leaf: IAutoMoviePartLeaf,
      occPath: readonly string[],
      sourcePath: readonly (string | number)[],
      detail: IDetail,
      values: Readonly<Record<string, number>>,
      units: Readonly<Record<string, string>>,
      issues: ModelIssues,
      choices: Readonly<Record<string, string>>,
    ): ISubtree {
      const tree: ISubtree = emptySubtree();
      const leafName: string = occPath.at(-1)!;
      // The shape, drawing and mounts often share the very same size expressions.
      const scope: NonNullable<Parameters<typeof bindPartPayload>[3]> = {};
      let formControl: IAutoMoviePartForm | undefined;
      if (leaf.form !== undefined) {
        const boundForm: IAutoMoviePartForm | undefined = issues.attempt(
          "model.bind",
          [...sourcePath, "form"],
          (): IAutoMoviePartForm => {
            const prior = boundControls.get(leaf.form!);
            if (prior && prior.values === values && prior.units === units) return prior.form;
            const form = bindPartPayload<IAutoMoviePartForm>(leaf.form!, values, units, scope);
            boundControls.set(leaf.form!, { values, units, form });
            return form;
          },
        );
        if (boundForm) {
          const formPath: readonly (string | number)[] = [...sourcePath, "form"];
          const beforeFormErrors: number = issues.errors.length;
          if (!boundForm.control) {
            issues.tell(
              "model.assembly",
              "range",
              [...formPath, "control"],
              `Form control name on "${leafName}" cannot be empty.`,
              boundForm.control,
            );
          }
          if (boundForm.rows.length < 2) {
            issues.tell(
              "model.assembly",
              "range",
              [...formPath, "rows"],
              `Form on "${leafName}" requires at least two rows.`,
              boundForm.rows.length,
            );
          }
          for (let i: number = 1; i < boundForm.rows.length; ++i) {
            const prevAt: number = boundForm.rows[i - 1]!.at;
            const curAt: number = boundForm.rows[i]!.at;
            if (curAt <= prevAt) {
              issues.tell(
                "model.assembly",
                "range",
                [...formPath, "rows", i, "at"],
                `Form row values on "${leafName}" must strictly rise (${curAt} after ${prevAt}).`,
                curAt,
              );
            }
          }
          const restRows = boundForm.rows.filter((row) => row.shape === undefined);
          if (boundForm.rows.length >= 2 && restRows.length !== 1) {
            issues.tell(
              "model.assembly",
              "conflict",
              [...formPath, "rows"],
              `Form on "${leafName}" must have exactly one row without a shape for the leaf's rest shape; found ${restRows.length}.`,
              restRows.length,
            );
          }
          if (issues.errors.length === beforeFormErrors) {
            formControl = boundForm;
            const range: readonly [number, number] = [
              boundForm.rows[0]!.at,
              boundForm.rows[boundForm.rows.length - 1]!.at,
            ];
            const rest: number = restRows[0]!.at;
            tree.channels.set(boundForm.control, {
              id: boundForm.control,
              unit: "1",
              range,
              rest,
            });
            tree.controls.set(boundForm.control, {
              kind: "channel",
              target: boundForm.control,
              drive: "independent",
              unit: "1",
              range,
              home: rest,
              occurrence: occPath,
            });
          }
        }
      }
      const boundElement = issues.attempt(
        "model.bind",
        [...sourcePath, "element"],
        (): BoundElement => {
          let byValues = elements.get(leaf.element);
          const prior = byValues?.get(values);
          if (prior && prior.units === units) return prior.element;
          const before = issues.errors.length;
          const remember = (element: BoundElement): BoundElement => {
            if (issues.errors.length !== before) return element;
            if (!byValues) {
              byValues = new Map();
              elements.set(leaf.element, byValues);
            }
            if (byValues.size < 32 || byValues.has(values))
              byValues.set(values, { units, element });
            return element;
          };
          let payload = leaf.element;
          const shape = payload.shape;
          if (shape.type === "pattern" && "element" in shape && shape.rule.type === "scatter" && shape.rule.stem) {
            const { stem, ...rule } = shape.rule;
            const beam = bindPartBeam(stem, { values, units }, [...sourcePath, "element", "shape", "rule", "stem"], issues);
            payload = { ...payload, shape: { ...shape, rule: beam ? { ...rule, stem: beam } : rule } };
          }
          const { weight, ...body } = payload;
          if (weight.type !== "density") {
            return remember(
              bindPartPayload<IAutoMoviePartLeaf.IElement>(payload, values, units, scope),
            );
          }
          // A missing mass input must not remove the physical envelope.
          const path = [...sourcePath, "element", "weight"];
          const kgPerM3 = issues.attempt("model.bind", [...path, "kgPerM3"], () =>
            evaluatePartExpression(weight.kgPerM3, values, units, "kg/m3"));
          const stock = weight.stock;
          let density: IAutoMoviePartLeaf.IDensityWeight | undefined;
          if (stock) {
            const count = issues.attempt("model.bind", [...path, "stock", "count"], () =>
              evaluatePartExpression(stock.count, values, units, ""));
            const shape = issues.attempt("model.bind", [...path, "stock", "shape"], () =>
              bindPartPayload<Pick<IAutoMoviePartLeaf.IElement, "shape">>(
                { shape: stock.shape }, values, units, scope,
              ).shape);
            if (count !== undefined && shape && kgPerM3 !== undefined)
              density = { type: "density", kgPerM3, stock: { count, shape } };
          } else if (kgPerM3 !== undefined) density = { type: "density", kgPerM3 };
          const element: BoundElement = {
            ...bindPartPayload<Omit<IAutoMoviePartLeaf.IElement, "weight">>(body, values, units, scope),
            weight: density,
          };
          return density ? remember(element) : element;
        },
      );
      // A covered leaf builds its forms twice, so the order is judged here, once.
      if (boundElement && leaf.rising)
        checkRisingPlaces(leaf.rising, values, units, scope, sourcePath, issues);
      const drawing = leaf.drawing;
      const boundDrawing: IAutoMovieModelDrawing["form"] | null =
        drawing !== undefined
          ? (issues.attempt(
              "model.bind",
              [...sourcePath, "drawing"],
              (): IAutoMovieModelDrawing["form"] | null => {
                let byValues = drawings.get(drawing);
                const prior = byValues?.get(values);
                if (prior && prior.units === units) return prior.form;
                const before = issues.errors.length;
                const form = bindPartPayload<IAutoMovieModelDrawing["form"]>(
                  drawing, values, units, scope, drawing.type !== "finish" ? undefined : (path, count) => {
                    if (!Number.isInteger(count) || count < 1 || count > 0xffffffff)
                      issues.tell("model.drawing", "range", [...sourcePath, "drawing", ...path],
                        "A repeat needs a positive 32-bit unsigned integer count.", count);
                  },
                    MODEL_DRAWING_FIELD.fields.form,
                );
                if (issues.errors.length !== before) return null;
                if (!byValues) {
                  byValues = new Map();
                  drawings.set(drawing, byValues);
                }
                if (byValues.size < 32 || byValues.has(values))
                  byValues.set(values, { units, form });
                return form;
              },
            ) ?? null)
          : null;

      const partIds: string[] = [];
      let deforming: boolean = false;
      const scatter = boundElement?.shape.type === "pattern" && boundElement.shape.rule.type === "scatter";
      const drawnOnly: boolean = scatter || boundElement?.weight?.type === "drawing";
      let surface: string | null = boundElement?.substance?.id ?? boundElement?.material ?? null;
      let material: string | null = null;
      let preparedElement: {
        readonly elementPath: readonly (string | number)[];
        readonly partName: string;
        readonly resolvedLayers: IResolvedPartLayers<IAutoMoviePartLeaf.Shape>;
        readonly look: ReturnType<typeof partLook>;
        readonly effectiveShape: IAutoMoviePartLeaf.Shape;
        readonly plain: ReturnType<typeof plainDrawing> | false;
        readonly forms: readonly IModelForm[];
        readonly baseForms: readonly IModelForm[];
      } | undefined;

      if (boundElement) {
        const elementPath: readonly (string | number)[] = [...sourcePath, "element"];
        const substance = boundElement.substance;
        if (substance) {
          const path = [...elementPath, "substance"];
          issues.attempt("model.material", path, () =>
            addSubstance(substances, checkModelSubstance(substance, path, issues)));
        }
        const partName: string = occPath.at(-1) ?? "leaf";
        const knownFaces: ReadonlySet<string> | null =
          boundElement.shape.type === "extrusion" &&
          (boundElement.shape.keyedOuter || (boundElement.shape.course && boundElement.shape.keyedHoles?.length))
            ? new Set([
                "front",
                "back",
                ...(boundElement.shape.keyedOuter?.segments.map((s) => s.key) ?? []),
                ...(boundElement.shape.course
                  ? (boundElement.shape.keyedHoles ?? []).flatMap((h) => h.segments.map((s) => s.key))
                  : []),
              ])
            : boundElement.shape.type === "cylinder"
              ? new Set(["side", "top", "bottom"])
              : null;
        const resolvedLayers = resolvePartLayers({
          shape: boundElement.shape,
          baseSubstance: surface,
          ownSubstance: substance,
          layers: leaf.layers,
          choices,
          values,
          units,
          knownFaces,
          issues,
          layersPath: [...sourcePath, "layers"],
          drawnOnly,
        });
        surface = resolvedLayers.exposedSubstance;
        const effectiveElement =
          resolvedLayers.wholeLook !== undefined
            ? {
                ...boundElement,
                ...(resolvedLayers.wholeLook.color !== undefined
                  ? { color: resolvedLayers.wholeLook.color, baseColor: undefined }
                  : {}),
                ...(resolvedLayers.wholeLook.roughness !== undefined
                  ? { roughness: resolvedLayers.wholeLook.roughness }
                  : {}),
                ...(resolvedLayers.wholeLook.opacity !== undefined
                  ? { opacity: resolvedLayers.wholeLook.opacity }
                  : {}),
                ...(resolvedLayers.wholeLook.emissive !== undefined
                  ? { emissive: resolvedLayers.wholeLook.emissive }
                  : {}),
                ...(resolvedLayers.wholeLook.decal !== undefined
                  ? { decal: resolvedLayers.wholeLook.decal }
                  : {}),
              }
            : boundElement;
        const look: ReturnType<typeof partLook> = partLook(
          effectiveElement,
          issues,
          elementPath,
        );
        if (look.material !== null) {
          material = look.material.id;
          tree.materials.push(look.material);
        }
        for (const field of look.unstated) {
          const row: IUnstatedLook | undefined = unstatedLooks.get(field);
          if (row) row.names.push(partName);
          else unstatedLooks.set(field, { path: [...elementPath, field], names: [partName] });
        }
        const shapePath: readonly (string | number)[] = [...elementPath, "shape"];
        const mirroredEffective: IAutoMoviePartLeaf.Shape | undefined = issues.attempt(
          "model.form",
          shapePath,
          (): IAutoMoviePartLeaf.Shape => mirrorShapeOutlines(resolvedLayers.shape),
        );
        const effectiveShape: IAutoMoviePartLeaf.Shape = mirroredEffective ?? resolvedLayers.shape;
        const plain = drawnOnly && !formControl && plainDrawing(effectiveShape);
        let forms: readonly IModelForm[];
        if (mirroredEffective === undefined) {
          forms = [];
        } else if (effectiveShape.type === "pattern" && "element" in effectiveShape &&
            effectiveShape.rule.type === "scatter") {
          const { rule, element } = effectiveShape;
          // Only a varied rosette reads the occurrence's random stream.
          const varied = rule.vary && Object.values(rule.vary).some((value) => value !== 0);
          if (varied) ++pathDepCounter;
          const key = varied ? undefined : identify(["scatter", effectiveShape]);
          const cached = key === undefined ? undefined : formsCache.get(key);
          if (cached) forms = cached;
          else {
            const errors = issues.errors.length;
            const warnings = issues.warnings.length;
            const child = buildForms(element, [...shapePath, "element"], false);
            forms = scatterLeaf(occPath.length === 1 ? leafName : JSON.stringify(occPath),
              rule, child, [...shapePath, "rule"], issues, scatterElement);
            if (key !== undefined && errors === issues.errors.length && warnings === issues.warnings.length)
              formsCache.set(key, forms);
          }
          if (boundElement.weight && boundElement.weight.type !== "drawing")
            issues.tell("model.mass", "unsupported", [...elementPath, "weight"],
              "Scattered copies are drawn without mass or a collider.", boundElement.weight.type);
        } else forms = plain ? [] : buildForms(effectiveShape, shapePath, !drawnOnly);
        // Below its covers the part itself is weighed by its own shape (#8822).
        const baseForms =
          !rigOnly && mirroredEffective !== undefined && resolvedLayers.shape !== boundElement.shape && !drawnOnly
            ? buildForms(boundElement.shape, shapePath, true)
            : forms;
        preparedElement = {
          elementPath,
          partName,
          resolvedLayers,
          look,
          effectiveShape,
          plain,
          forms,
          baseForms,
        };
      }

      const leafForms: readonly IModelForm[] = preparedElement?.forms ?? [];
      const cellId = (index: number): string =>
        leafForms.length <= 1 ? leafName : JSON.stringify([leafName, index]);
      // Resolve every projected origin before orienting frames that aim at siblings.
      interface IPlacement {
        readonly frame: IAutoMoviePartDeclaredFrame;
        readonly origin: IAutoMovieVector3;
        readonly cell?: number;
        readonly normal?: IAutoMovieVector3;
        readonly station?: IAutoMovieTransform;
      }
      const stationScope: NonNullable<Parameters<typeof alongStation>[2]> = { forms: leafForms };
      interface IBoundLeafPort {
        readonly edgeRun?: IAutoMoviePartPort.IEdgeRun;
        readonly frame: IAutoMoviePartDeclaredFrame;
        readonly project?: IAutoMoviePartLeaf.IProjection;
        readonly accepts: IAutoMoviePartPort["accepts"];
        readonly fit?: IAutoMoviePartPort.IFit;
      }
      const ports = new Map<string, { port: IBoundLeafPort; placement: IPlacement }>();
      const place = (
        { frame, project }: Pick<IBoundLeafPort, "frame" | "project">,
        path: readonly (string | number)[],
      ): IPlacement | undefined => {
        const [x, y, z] = frame.xyz;
        const origin = { x, y, z };
        if (!project) return { frame, origin };
        return issues.attempt("model.assembly", [...path, "project"], (): IPlacement => {
          if (project.type === "along") {
            if (!preparedElement) throw new RangeError("A station requires a physical centreline.");
            const station = alongStation(preparedElement.effectiveShape, project, stationScope);
            return { frame, station, origin: preparePoint(rigidFrame(station))(origin) };
          }
          if (project.type === "arc") {
            const shape = preparedElement?.effectiveShape;
            if (shape?.type !== "path")
              throw new RangeError("An arc projection requires a path shape.");
            const station = arcStation(shape, project);
            return { frame, station, origin: preparePoint(rigidFrame(station))(origin) };
          }
          if (project.type === "edge") {
            const shape = preparedElement?.effectiveShape;
            if (shape?.type !== "extrusion" || shape.course)
              throw new RangeError("An edge projection requires a straight extrusion.");
            const edge = extrusionEdge(shape.outer, project);
            const station: IAutoMovieTransform = project.axes === "leaf"
              ? { ...identity(), translation: edge.translation }
              : edge;
            return { frame, station, origin: preparePoint(rigidFrame(station))(origin) };
          }
          if (project.type === "bounds") {
            const point = projectPartLeafBounds(project, origin, preparedElement?.plain
              ? [{ geometry: preparedElement.plain, frame: identity() }]
              : leafForms);
            return { frame: { ...frame, xyz: [point.x, point.y, point.z] }, origin: point };
          }
          if (drawnOnly) throw new RangeError("A projected point requires a physical solid on the leaf.");
          const projected = projectPartLeafOrigin(project, origin, leafForms, preparedElement?.effectiveShape);
          const point = projected.origin;
          return {
            ...projected,
            frame: { ...frame, xyz: [point.x, point.y, point.z] },
          };
        });
      };
      const orient = (
        { frame, normal, station }: IPlacement,
        label: string,
      ): IAutoMovieTransform => {
        const posed = partFrameToTransform(frame, label, (aim: IAutoMoviePartFrameAim) => {
          if (typeof aim.to !== "string")
            throw new RangeError("A leaf frame aim must name a sibling port.");
          const target = ports.get(aim.to)?.placement.origin;
          if (!target) throw new RangeError(`Unknown sibling aim target port "${aim.to}".`);
          return station ? prepareLocalPoint(rigidFrame(station))(target) : target;
        });
        if (station) return compose(station, posed);
        return normal ? alignFrameToOutwardNormal(posed, normal) : posed;
      };
      for (const [name, raw] of Object.entries(leaf.ports)) {
        if (raw.when && !activeMount(choices, raw.when, [...sourcePath, "ports", name], issues)) continue;
        if (!name) {
          issues.tell("model.assembly", "range", [...sourcePath, "ports"], "Port name cannot be empty.", name);
          continue;
        }
        const path = [...sourcePath, "ports", name];
        const port = issues.attempt("model.bind", path, () =>
          bindPartPayload<IBoundLeafPort>(raw, values, units, scope),
        );
        if (!port) continue;
        const run = port.edgeRun;
        if (run && run.from.every((value, index) => value === run.to[index])) {
          issues.tell("model.bind", "range", [...path, "edgeRun"],
            "The two ends of a pinned edge must be distinct.");
          continue;
        }
        const placement = place(port, path);
        if (placement) ports.set(name, { port, placement });
      }
      for (const [name, { port, placement }] of ports) {
        const frame = issues.attempt("model.bind", [...sourcePath, "ports", name], () =>
          orient(placement, `port "${name}"`),
        );
        if (frame)
          tree.ports.set(name, {
            link: tree.rootLink,
            frame,
            accepts: port.accepts,
            ...(port.fit !== undefined && { fit: port.fit }),
            ...(port.edgeRun && { edgeRun: port.edgeRun }),
            occurrence: occPath,
          });
      }

      for (const [name, { bears, ...raw }] of Object.entries(leaf.sites ?? {})) {
        if (raw.when && !activeMount(choices, raw.when, [...sourcePath, "sites", name], issues)) continue;
        if (!name) {
          issues.tell("model.assembly", "range", [...sourcePath, "sites"], "Site name cannot be empty.", name);
          continue;
        }
        const path = [...sourcePath, "sites", name];
        const site = issues.attempt("model.bind", path, () =>
          bindPartPayload<IAutoMoviePartLeaf.ISurface>(raw, values, units, scope),
        );
        if (!site) continue;
        const placement = place(site, path);
        if (!placement) continue;
        const frame = issues.attempt("model.assembly", [...path, "frame"], () =>
          orient(placement, `site "${name}"`),
        );
        if (!frame) continue;

        // An invalid material strength does not erase a usable frame.
        let load: number | undefined;
        if (bears) {
          const at = [...path, "bears"];
          const bound = issues.attempt("model.bind", at, () =>
            bindPartPayload<Pick<IAutoMoviePartLeaf.ISurface, "bears">>(
              { bears }, values, units, scope,
            ).bears,
          );
          if (bound)
            load = issues.attempt("model.assembly", at, () => {
              if (!preparedElement)
                throw new RangeError("Bearing strength requires a resolved solid leaf.");
              return leafSiteBears(
                bound,
                frame.translation,
                preparedElement.effectiveShape,
                preparedElement.forms,
                drawnOnly,
                boundElement?.hollow,
              );
            });
        }
        tree.sites.set(name, {
          link: tree.rootLink,
          frame,
          // A fixed join shares a link, but each site still belongs to its own leaf.
          ...(!drawnOnly && leafForms.length && {
            carrierPart: cellId(placement.cell ?? 0),
          }),
          ...touchOf(site.surface, path, issues),
          ...(site.width !== undefined && { width: site.width }),
          ...(site.depth !== undefined && { depth: site.depth }),
          ...(site.height !== undefined && { height: site.height }),
          ...(site.holds !== undefined && { holds: site.holds }),
          ...(load !== undefined && { load }),
          ...(site.material !== undefined && { material: site.material }),
          occurrence: occPath,
        });
      }

      let measured: ISubtreeOccurrence["measured"];
      if (boundElement && preparedElement) {
        const {
          elementPath,
          partName,
          resolvedLayers,
          look,
          effectiveShape,
          plain,
          forms,
          baseForms,
        } = preparedElement;
        const drawn = formControl
          ? formLeaf(formControl, effectiveShape, forms)
          : forms;

        const { hollow } = boundElement;
        if (drawnOnly && hollow !== undefined)
          issues.warn(
            "model.mass",
            "unsupported",
            [...elementPath, "hollow"],
            `"${partName}" is only drawn, so its wall weighs nothing.`,
            hollow === true ? null : hollow,
            "Give the part a weight, or leave out `hollow`.",
          );
        // A zero relative density asks no mass of the part, so its colliders need
        // no enclosed volume, unless a follow law redistributes its rest volume.
        const weightless: boolean =
          boundElement.weight?.type === "allocated" &&
          boundElement.weight.density === 0 &&
          boundElement.weight.share === undefined;
        const volumeFree: boolean =
          drawnOnly || rigOnly || (weightless && formControl?.follows === undefined);
        // A part whose wall cannot be made is weighed as the solid it encloses.
        const matters: ReturnType<typeof partMatter> = (volumeFree ? undefined : issues.attempt(
          "model.mass",
          [...elementPath, "hollow"],
          () => partMatter(baseForms, hollow, partName),
        )) ?? baseForms;
        const cellEntries: {
          readonly partId: string;
          readonly unit: IAutoMovieVector3;
          readonly volume: number;
          readonly localCom: IAutoMovieVector3;
          readonly localInertiaRotation: IAutoMovieTransform["rotation"];
        }[] = [];
        let totalVolume: number = 0;

        const pieces: readonly Pick<
          IModelForm,
          "geometry" | "frame" | "cell" | "solid" | "loose" | "faceGroups"
        >[] = plain ? [{ geometry: plain, frame: identity() }] : forms;
        for (const [index, form] of pieces.entries()) {
          // The first cell of a pattern is feature zero, even if it is the
          // only cell. An unsplit, unpatterned leaf names the whole part.
          const feature = effectiveShape.type === "pattern" || pieces.length > 1
            ? { feature: index }
            : {};
          const geometry = plain || drawn[index]!.geometry;
          const partId = cellId(index);
          partIds.push(partId);
          if (form.loose) (tree.looseParts ??= []).push(partId);
          if (
            geometry.type === "mesh" &&
            (geometry.mesh.skin || geometry.mesh.targets?.length || geometry.mesh.contact)
          )
            deforming = true;
          const solidList: IAutoMoviePhysicalShape[] =
            !drawnOnly && form.solid
              ? [
                  {
                    ...form.solid,
                    id: partId,
                    material: surface ?? "",
                    transform: {
                      position: form.frame.translation,
                      rotation: form.frame.rotation,
                    },
                  },
                ]
              : [];
          const splitGroups =
            geometry.type === "mesh" &&
            form.faceGroups !== undefined &&
            form.faceGroups.length > 0
              ? resolvedLayers.splitMeshByGroups(
                  geometry.mesh,
                  form.faceGroups,
                  look.material,
                  partName,
                )
              : geometry.type === "primitive" &&
                  resolvedLayers.faceVisuals.size > 0
                ? resolvedLayers.splitPrimitiveByGroups(
                    geometry.shape,
                    look.material,
                    partName,
                  )
                : null;
          if (splitGroups && splitGroups.length > 0) {
            for (let gIdx: number = 0; gIdx < splitGroups.length; ++gIdx) {
              const grp = splitGroups[gIdx]!;
              const grpPartId: string =
                gIdx === 0 ? partId : `${partId}#${grp.zoneId ?? grp.face ?? gIdx}`;
              if (gIdx > 0) partIds.push(grpPartId);
              let grpMaterialId: string | null = material;
              if (grp.material !== null) {
                grpMaterialId = grp.material.id;
                tree.materials.push(grp.material);
              }
              tree.parts.push({
                id: grpPartId,
                ...(forms[index] && { lawForm: forms[index], lawShape: effectiveShape }),
                name: partName,
                link: tree.rootLink,
                frameInLink: form.frame,
                geometry: { type: "mesh", mesh: grp.mesh },
                material: grpMaterialId,
                surface: gIdx === 0 ? surface : null,
                cell: gIdx === 0 && !drawnOnly ? (form.cell ?? null) : null,
                solids: gIdx === 0 ? solidList : [],
                drawnOnly: gIdx === 0 ? drawnOnly : true,
                weightless: gIdx === 0 && weightless,
                occurrence: occPath,
                featureIndex: index,
                ...feature,
                sourcePath,
                ...(grp.face !== null &&
                grp.mesh.indices !== null &&
                grp.mesh.indices !== undefined
                  ? {
                      faceGroups: [
                        {
                          face: grp.face,
                          start: 0,
                          count: grp.mesh.indices.length,
                        },
                      ],
                    }
                  : {}),
              });
              (tree.drawingGroups ??= []).push({
                partId: grpPartId,
                occurrence: occPath,
                face: grp.face,
                ...(grp.zoneId !== undefined ? { zoneId: grp.zoneId } : {}),
                material: grpMaterialId,
                ...(grp.band !== undefined ? { band: grp.band } : {}),
              });
            }
          } else {
            tree.parts.push({
              id: partId,
              ...(forms[index] && { lawForm: forms[index], lawShape: effectiveShape }),
              ...(forms[index]?.stem && { stem: forms[index].stem }),
              name: partName,
              link: tree.rootLink,
              frameInLink: form.frame,
              geometry,
              material,
              surface,
              cell: !drawnOnly ? (form.cell ?? null) : null,
              solids: solidList,
              drawnOnly,
              weightless,
              occurrence: occPath,
              featureIndex: index,
              ...feature,
              sourcePath,
              ...(form.faceGroups !== undefined ? { faceGroups: form.faceGroups } : {}),
            });
          }
          const matter = matters[index] ?? matters[0];
          if (!volumeFree && matter && matter.volume > 0) {
            totalVolume += matter.volume;
            const localCom: IAutoMovieVector3 = preparePoint({
              position: form.frame.translation,
              rotation: form.frame.rotation,
            })(matter.centroid);
            cellEntries.push({
              partId,
              unit: matter.unit,
              volume: matter.volume,
              localCom,
              localInertiaRotation: multiply(
                form.frame.rotation,
                matter.inertiaRotation,
              ),
            });
          }
        }
        // Findings about these shapes have been told with the forms of the part and its outside.
        const coverForms = (shape: IAutoMoviePartLeaf.Shape): readonly IModelForm[] =>
          resolveFormResult({ shape, physical: true }).value ?? [];
        if (!rigOnly && partIds.length > 0)
          for (const [i, cover] of resolvedLayers.coverMasses.entries()) {
            const matter = issues.attempt("model.mass", cover.path, () =>
              coverMatter(coverForms(cover.outside), coverForms(cover.inside)));
            if (!matter) continue;
            const mass: number = cover.density * matter.volume;
            tree.massItems.push({
              partId: `${partIds[0]!}#cover-${i}`,
              link: tree.rootLink,
              mass,
              localCom: matter.centroid,
              inertia: scale(matter.unit, mass),
              localInertiaRotation: matter.inertiaRotation,
              path: cover.path,
            });
          }
        if (
          formControl?.follows !== undefined &&
          !drawnOnly &&
          partIds.length > 0
        ) {
          const travels: readonly number[] = measureFormRowTravel(
            formControl,
            boundElement.shape,
            drawn,
          );
          tree.forms.push({
            link: tree.rootLink,
            partIds,
            solidId: partIds[0]!,
            material: surface ?? "",
            frameInLink: identity(),
            channel: formControl.control,
            mass: formControl.follows.mass,
            restVolume: totalVolume,
            rows: formControl.rows.map((row, k) => ({
              at: row.at,
              shape: row.shape ?? boundElement.shape,
              travel: travels[k]!,
            })),
          });
        }
        if (!rigOnly && !drawnOnly && !weightless && forms.length > 0 && totalVolume === 0)
          issues.tell(
            "model.mass",
            "unsupported",
            [...elementPath, "weight"],
            `The shape of "${partName}" encloses no volume over which its mass could lie, so it weighs nothing.`,
            partName,
          );

        const weight = drawnOnly || rigOnly ? undefined : boundElement.weight;
        if (weight?.type === "measured") {
          if (weight.kg > 0 && weight.kg !== Infinity) {
            if (totalVolume > 0) {
              const firstItem = tree.massItems.length;
              measured = { kg: weight.kg, volume: totalVolume };
              let assigned = 0;
              let largest = 0;
              let largestIndex = -1;
              for (const cell of cellEntries) {
                const cellMass: number = weight.kg * (cell.volume / totalVolume);
                if (cellEntries.length > 1) {
                  assigned += cellMass;
                  if (cellMass > largest) {
                    largest = cellMass;
                    largestIndex = tree.massItems.length;
                  }
                }
                tree.massItems.push({
                  partId: cell.partId,
                  link: tree.rootLink,
                  mass: cellMass,
                  localCom: cell.localCom,
                  inertia: scale(cell.unit, cellMass),
                  localInertiaRotation: cell.localInertiaRotation,
                  path: [...sourcePath, "element", "weight", "kg"],
                });
              }
              // Put rounding loss on the largest share so a thin end cannot lose its mass.
              if (largestIndex >= 0 && assigned !== weight.kg && assigned < Infinity) {
                const mass = largest + (weight.kg - assigned);
                const item = tree.massItems[largestIndex]!;
                const cell = cellEntries[largestIndex - firstItem]!;
                if (mass > 0 && mass < Infinity)
                  tree.massItems[largestIndex] = { ...item, mass, inertia: scale(cell.unit, mass) };
              }
            }
          } else {
            issues.tell(
              "model.mass",
              "range",
              [...sourcePath, "element", "weight", "kg"],
              `Expected positive measured mass in kilograms; received ${weight.kg} kg.`,
              weight.kg,
            );
          }
        } else if (weight?.type === "density") {
          const stock = weight.stock;
          let stockVolume: number | undefined;
          if (stock) {
            const path = [...elementPath, "weight", "stock"];
            const valid = Number.isSafeInteger(stock.count) && stock.count > 0;
            if (!valid)
              issues.tell("model.mass", "range", [...path, "count"],
                "A stock count must be a positive safe integer.", stock.count);
            // Only the envelope supplies cells. Measure one piece regardless
            // of the count and distribute its repeated mass like measured kg.
            const before = issues.errors.length;
            const piece = stock.shape;
            const key = identify(piece);
            let volume = stockVolumes.get(key);
            if (volume === undefined) {
              const shapePath = [...path, "shape"];
              // Only the enclosing shape needs a collision form.
              if (piece.type === "box") {
                for (const field of ["width", "height", "depth"] as const) {
                  const size = piece[field];
                  if (size <= 0 || size === Infinity)
                    issues.tell("model.form", "range", [...shapePath, field],
                      "Stock dimensions must be finite and positive.", size);
                }
                if (issues.errors.length === before)
                  volume = issues.attempt("model.form", shapePath, () => primitiveMatter(piece).volume);
              } else if (piece.type === "cone" || piece.type === "cylinder") {
                for (const field of ["radius", "height", "deviation"] as const) {
                  const size = piece[field];
                  if (field === "deviation" && size === undefined) continue;
                  if (size === undefined || size <= 0 || size === Infinity)
                    issues.tell("model.form", "range", [...shapePath, field],
                      "Stock dimensions must be finite and positive.", size ?? null);
                }
                if (issues.errors.length === before)
                  volume = issues.attempt("model.form", shapePath, () => primitiveMatter(piece).volume);
              } else {
                const pieces = buildForms(piece, shapePath, true);
                volume = pieces.reduce((sum, form) => sum + form.volume, 0);
              }
            }
            if (volume !== undefined && issues.errors.length === before) {
              if (volume <= 0 || volume === Infinity)
                issues.tell("model.mass", "range", [...path, "shape"],
                  "A piece of stock must have a positive representable volume.", partName);
              else if (valid) {
                stockVolumes.set(key, volume);
                stockVolume = volume;
              }
            }
          }
          if (hollow === true && !stock)
            issues.tell(
              "model.mass",
              "unsupported",
              [...elementPath, "hollow"],
              `The wall of "${partName}" is too thin to have a volume, so a density gives it no mass.`,
              partName,
            );
          else if (weight.kgPerM3 > 0 && weight.kgPerM3 !== Infinity) {
            let kilograms: number | undefined;
            if (stock && stockVolume !== undefined) {
              const total = stockVolume * stock.count;
              kilograms = total === Infinity
                ? (stockVolume * weight.kgPerM3) * stock.count
                : total * weight.kgPerM3;
            }
            // Reject an unrepresentable total even when the envelope has no
            // surviving cells, and avoid one duplicate finding per cell.
            if (kilograms !== undefined && (kilograms <= 0 || kilograms === Infinity)) {
              issues.tell("model.mass", "range", [...elementPath, "weight", "kgPerM3"],
                "The combined stock mass overflowed or vanished.", weight.kgPerM3);
              kilograms = undefined;
            }
            for (const cell of cellEntries) {
              if (stock && kilograms === undefined) break;
              const cellMass: number = kilograms === undefined
                ? weight.kgPerM3 * cell.volume
                : kilograms * (cell.volume / totalVolume);
              // Density * volume can overflow binary64 on huge shapes.
              if (cellMass > 0 && cellMass !== Infinity) {
                tree.massItems.push({
                  partId: cell.partId,
                  link: tree.rootLink,
                  mass: cellMass,
                  localCom: cell.localCom,
                  inertia: scale(cell.unit, cellMass),
                  localInertiaRotation: cell.localInertiaRotation,
                  path: [...sourcePath, "element", "weight", "kgPerM3"],
                });
              } else {
                issues.tell(
                  "model.mass",
                  "range",
                  [...sourcePath, "element", "weight", "kgPerM3"],
                  `Mass from density ${weight.kgPerM3} kg/m^3 overflowed or vanished.`,
                  weight.kgPerM3,
                );
              }
            }
          } else {
            issues.tell(
              "model.mass",
              "range",
              [...sourcePath, "element", "weight", "kgPerM3"],
              `Expected positive density in kg/m^3; received ${weight.kgPerM3} kg/m^3.`,
              weight.kgPerM3,
            );
          }
        } else if (weight?.type === "allocated") {
          const share: number | undefined = weight.share;
          const density: number | undefined = weight.density;
          if (share !== undefined && density !== undefined) {
            issues.tell(
              "model.mass",
              "conflict",
              [...elementPath, "weight"],
              `Allocated weight on "${partName}" cannot state both \`share\` and \`density\`.`,
              density,
            );
          } else if (density !== undefined) {
            if (density < 0 || density === Infinity) {
              issues.tell(
                "model.mass",
                "range",
                [...elementPath, "weight", "density"],
                `Expected non-negative relative density; received ${density}.`,
                density,
              );
            } else if (density === 0) {
              // Weightless physical solid: retains collider without claiming mass from totalKg.
            } else if (hollow === true) {
              issues.tell(
                "model.mass",
                "unsupported",
                [...elementPath, "hollow"],
                `The wall of "${partName}" is too thin to have a volume, so its part of the total needs a \`share\`.`,
                partName,
              );
            } else if (totalVolume > 0) {
              const weightedVolume: number = totalVolume * density;
              if (weightedVolume > 0 && weightedVolume !== Infinity) {
                tree.pendingAllocated.push({
                  share: null,
                  volume: weightedVolume,
                  path: [...elementPath, "weight", "density"],
                  cells: cellEntries.map((cell) => ({
                    partId: cell.partId,
                    link: tree.rootLink,
                    volumeFraction: cell.volume / totalVolume,
                    localCom: cell.localCom,
                    unitInertia: cell.unit,
                    localInertiaRotation: cell.localInertiaRotation,
                  })),
                });
              } else {
                issues.tell(
                  "model.mass",
                  "range",
                  [...elementPath, "weight", "density"],
                  `Relative density ${density} overflowed or vanished for "${partName}".`,
                  density,
                );
              }
            }
          } else if (share === undefined && hollow === true) {
            issues.tell(
              "model.mass",
              "unsupported",
              [...elementPath, "hollow"],
              `The wall of "${partName}" is too thin to have a volume, so its part of the total needs a \`share\`.`,
              partName,
            );
          } else if (share === undefined || (share > 0 && share !== Infinity)) {
            if (totalVolume > 0) {
              tree.pendingAllocated.push({
                share: share ?? null,
                ...(share === undefined && { plain: true as const }),
                volume: totalVolume,
                path: [...elementPath, "weight", ...(share === undefined ? [] : ["share"])],
                cells: cellEntries.map((cell) => ({
                  partId: cell.partId,
                  link: tree.rootLink,
                  volumeFraction: cell.volume / totalVolume,
                  localCom: cell.localCom,
                  unitInertia: cell.unit,
                  localInertiaRotation: cell.localInertiaRotation,
                })),
              });
            }
          } else {
            issues.tell(
              "model.mass",
              "range",
              [...sourcePath, "element", "weight", "share"],
              `Expected positive allocation share; received ${share}.`,
              share,
            );
          }
        }
      }

      if (leaf.yields !== undefined && boundElement) {
        const boundYield: IAutoMoviePartYield | undefined = issues.attempt(
          "model.bind",
          [...sourcePath, "yields"],
          (): IAutoMoviePartYield =>
            bindPartPayload<IAutoMoviePartYield>(leaf.yields!, values, units, scope),
        );
        if (boundYield) {
          const validated: IAutoMoviePartYield | undefined = validatePartYield(
            boundYield,
            boundElement.shape.type,
            drawnOnly,
            leaf.form !== undefined,
            leafName,
            [...sourcePath, "yields"],
            issues,
          );
          if (validated) {
            const entry: IAutoMovieModelYield =
              validated.type === "squeeze"
                ? validated
                : { ...validated, held: [] };
            for (const partId of partIds) tree.yields.set(partId, entry);
          }
        }
      }

      // Bind visual boundaries (stored strictly for appearance / AC23).
      const boundaryEntries = Object.entries(leaf.boundaries ?? {});
      for (const [boundaryName, rawBoundary] of boundaryEntries) {
        const boundBoundary: IAutoMoviePartBoundary | undefined = issues.attempt(
          "model.bind",
          [...sourcePath, "boundaries", boundaryName],
          (): IAutoMoviePartBoundary =>
            bindPartPayload<IAutoMoviePartBoundary>(rawBoundary, values, units, scope),
        );
        if (boundBoundary) {
          tree.boundaries.set(boundaryName, {
            link: tree.rootLink,
            occurrence: occPath,
            partIds,
            frameInLink: identity(),
            ...detail,
            boundary: boundBoundary,
            drawingForm: boundDrawing,
            deforming,
            breakable: false,
            unmappedImport: false,
            sourcePath: [...sourcePath, "boundaries", boundaryName],
          });
        }
      }

      // A site can follow a synthetic link while its contact stays on the
      // physical part that carries the undeformed surface.
      if (formControl && partIds.length)
        for (const [name, site] of tree.sites)
          if (site.link !== tree.rootLink && site.carrierPart === undefined)
            tree.sites.set(name, { ...site, carrierPart: partIds[0]! });
      if (preparedElement && !preparedElement.plain) {
        tree.leafMeta = {
          shape: preparedElement.effectiveShape,
          drawnOnly,
          hasYield: leaf.yields !== undefined,
          hasForm: leaf.form !== undefined,
          cells: preparedElement.forms,
        };
      }
      tree.occurrences.push({
        path: occPath,
        ...(measured && { measured }),
        link: tree.rootLink,
        frameInLink: identity(),
        ...detail,
        partIds,
        drawingForm: boundDrawing,
        ...(boundDrawing && preparedElement && { shape: preparedElement.effectiveShape }),
        ...(boundDrawing?.type === "finish" && leafForms[0]?.strutWall && {
          strutWall: leafForms[0].strutWall,
        }),
        requiresDrawing: boundaryEntries.length > 0,
        deforming,
        drawnOnly,
        material,
        sourcePath,
      });

      return tree;

      function resolveFormResult(
        req: Parameters<typeof modelForms>[0],
      ): ReturnType<typeof modelForms> {
        const wantsMoments: boolean = req.moments ?? true;
        const relabel = canonicalizeKeyedExtrusion(req.shape);
        if (relabel !== null) {
          const key: number = identify([req.physical, wantsMoments, relabel.canonical]);
          const cached: readonly IModelForm[] | undefined = formsCache.get(key);
          if (cached) {
            return {
              success: true,
              value: relabelKeyedForms(cached, relabel.outerKeys, relabel.paintZones),
            };
          }
          const built = (input.formsOf ?? modelForms)({
            shape: relabel.canonical,
            physical: req.physical,
            ...(wantsMoments ? {} : { moments: false }),
          });
          if (built.success && !built.warnings?.length) {
            formsCache.set(key, built.value);
            return {
              success: true,
              value: relabelKeyedForms(built.value, relabel.outerKeys, relabel.paintZones),
            };
          }
          // Preserve exact authored segment keys on rounding, law, or self-intersection faults.
          return (input.formsOf ?? modelForms)(req);
        }
        const key: number = identify([req.physical, wantsMoments, req.shape]);
        const cached: readonly IModelForm[] | undefined = formsCache.get(key);
        if (cached) return { success: true, value: cached };
        const { shape, physical } = req;
        let request: IPreparedPatternInput = req;
        if (input.formsOf && shape.type === "pattern") {
          // Read children in this assembly's context before the caller opens the outer query.
          const within = shape.rule.type === "growth" ? shape.rule.within : undefined;
          if (within || "element" in shape)
            request = {
              shape,
              physical,
              ...(wantsMoments ? {} : { moments: false }),
              ...(within && {
                withinForms: resolveFormResult({
                  shape: within.shape,
                  physical: false,
                  ...(wantsMoments ? {} : { moments: false }),
                }),
              }),
              ...("element" in shape && {
                elementForms: resolveFormResult({
                  shape: shape.element,
                  physical,
                  ...(wantsMoments ? {} : { moments: false }),
                }),
              }),
            };
        }
        const built = input.formsOf ? input.formsOf(request) : modelForms(req, resolveFormResult);
        if (built.success && !built.warnings?.length) formsCache.set(key, built.value);
        return built;
      }

      function buildForms(
        shape: Parameters<typeof modelForms>[0]["shape"],
        path: readonly (string | number)[],
        physical: boolean,
        moments: boolean = !rigOnly,
      ): readonly IModelForm[] {
        const result = resolveFormResult({
          shape,
          physical,
          ...(moments ? {} : { moments: false }),
        });
        return issues.attempt("model.form", path, () => issues.take(result, path)) ?? [];
      }

      /** The same row coordinates drive the drawing and each moving site, never the solid. */
      function formLeaf(
        form: IAutoMoviePartForm,
        shape: IAutoMoviePartLeaf.Shape,
        forms: readonly IModelForm[],
      ): readonly IModelForm[] {
        const path = [...sourcePath, "form"];
        const targets = new Map<number, IAutoMoviePartLeaf.Shape>();
        const forming: IAutoMovieModelForming = {
          id: form.control,
          part: leafName,
          by: { of: form.control },
          rows: form.rows.map(({ at, shape }) => {
            if (!shape) return { at };
            const id = identify(shape);
            const prior = targets.get(id);
            if (!prior) targets.set(id, shape);
            return { at, shape: prior ?? shape };
          }),
        };
        const key = identify([drawnOnly, shape, form.control, forming.rows]);
        let drawn = formedCache.get(key);
        if (!drawn) {
          const errors = issues.errors.length;
          const warnings = issues.warnings.length;
          drawn = issues.attempt("model.assembly", [...path, "rows"], () =>
            fitPartDrawings(forms, reshapeModelForms(
              forming, shape, forms, path, issues, (other) => other,
              (other, at) => buildForms(other, at, false),
            )),
          ) ?? forms;
          if (errors === issues.errors.length && warnings === issues.warnings.length)
            formedCache.set(key, drawn);
        }
        const rig = modelFormings([forming]);
        for (const { id } of rig.channels)
          tree.channels.set(id, { id, unit: "share", range: [0, 1], rest: 0 });
        for (const row of rig.couplings) tree.couplings.push({ row, path });

        const used: Map<string, number> = reserveIds([
          tree.rootLink,
          ...tree.links.keys(),
          ...tree.channels.keys(),
          ...tree.sites.keys(),
          ...tree.ports.keys(),
        ]);
        const moved = new Set<string>();
        const movedPorts = new Set<string>();
        for (const [index, row] of form.rows.entries()) {
          for (const name of Object.keys(row.sites ?? {})) {
            if (tree.sites.has(name)) moved.add(name);
            else issues.tell("model.assembly", "reference", [...path, "rows", index, "sites", name],
              "The leaf has no site of this name.", name);
          }
          if (form.follows !== undefined) {
            for (const name of Object.keys(row.ports ?? {})) {
              if (tree.ports.has(name)) movedPorts.add(name);
              else issues.tell("model.assembly", "reference", [...path, "rows", index, "ports", name],
                "The leaf has no port of this name.", name);
            }
          }
        }
        const still = form.rows.findIndex(({ shape }) => !shape);
        /** Joints that carry a site or port through its places in the rows. */
        const follow = (
          field: "sites" | "ports", name: string, id: string, rest: IAutoMovieTransform,
        ): { readonly link: string; readonly frame: IAutoMovieTransform } => {
          const places = form.rows.map((row) => {
            const stated = row[field];
            const xyz = stated && Object.hasOwn(stated, name) ? stated[name] : undefined;
            const frame = xyz
              ? { ...rest, translation: { x: xyz[0], y: xyz[1], z: xyz[2] } }
              : rest;
            return { leader: row.at, frame };
          });
          const chain = buildPartFollowChain(
            id, tree.rootLink, places, still, form.control, false,
            path, (preferred) => allocateId(used, preferred),
            (reason) => issues.tell("model.assembly", "unsupported", path, reason, name),
          );
          for (const joint of chain.joints) {
            const { linkId, parent, restInParent, kind, unit, range, rows } = joint;
            tree.links.set(linkId, {
              parent, restInParent,
              joint: { id: linkId, kind, unit, range, home: 0, drive: "follower", path },
            });
            tree.couplings.push({
              row: {
                type: "table", id: allocateId(used, `${linkId}#follows`),
                leader: forming.by, follower: { of: linkId }, rows,
              },
              path,
            });
          }
          return { link: chain.mountLink, frame: chain.rootToMount };
        };
        for (const name of moved) {
          const site = tree.sites.get(name)!;
          tree.sites.set(name, {
            ...site, ...follow("sites", name, `${form.control}-${name}`, site.frame),
          });
        }
        for (const name of movedPorts) {
          const port = tree.ports.get(name)!;
          tree.ports.set(name, {
            ...port, ...follow("ports", name, `${form.control}-port-${name}`, port.frame),
          });
        }
        return drawn;
      }
    }

    function buildFrame(
      framePart: IAutoMoviePartFrameOnly,
      occPath: readonly string[],
      sourcePath: readonly (string | number)[],
      detail: IDetail,
      values: Readonly<Record<string, number>>,
      units: Readonly<Record<string, string>>,
      issues: ModelIssues,
      choices: Readonly<Record<string, string>>,
    ): ISubtree {
      const tree: ISubtree = emptySubtree();
      const boundPortPayloads: {
        readonly portName: string;
        readonly bound: IAutoMoviePartPort;
      }[] = [];
      const portOrigins: Map<string, IAutoMovieVector3> = new Map();
      for (const [portName, rawPort] of Object.entries(framePart.ports)) {
        if (rawPort.when && !activeMount(choices, rawPort.when, [...sourcePath, "ports", portName], issues)) continue;
        if (!portName) {
          issues.tell(
            "model.assembly",
            "range",
            [...sourcePath, "ports"],
            `Port name cannot be empty.`,
            portName,
          );
          continue;
        }
        const bound = issues.attempt(
          "model.bind",
          [...sourcePath, "ports", portName],
          (): IAutoMoviePartPort =>
            bindPartPayload<IAutoMoviePartPort>(
              rawPort as unknown as Parameters<typeof bindPartPayload<IAutoMoviePartPort>>[0],
              values,
              units,
            ),
        );
        if (!bound) continue;
        boundPortPayloads.push({ portName, bound });
        const frame = bound.frame as unknown as IAutoMoviePartDeclaredFrame;
        if (Array.isArray(frame?.xyz) && frame.xyz.length === 3) {
          portOrigins.set(portName, {
            x: frame.xyz[0],
            y: frame.xyz[1],
            z: frame.xyz[2],
          });
        }
      }
      const resolveLocalAim = (aim: IAutoMoviePartFrameAim): IAutoMovieVector3 => {
        if (typeof aim.to !== "string") {
          throw new RangeError(
            `A frame part aim must name a sibling port string, not an assembly reference.`,
          );
        }
        const target: IAutoMovieVector3 | undefined = portOrigins.get(aim.to);
        if (!target) {
          throw new RangeError(`Unknown sibling aim target port "${aim.to}".`);
        }
        return target;
      };
      for (const { portName, bound } of boundPortPayloads) {
        const frame: IAutoMovieTransform | undefined = issues.attempt(
          "model.bind",
          [...sourcePath, "ports", portName],
          (): IAutoMovieTransform =>
            partFrameToTransform(
              bound.frame as unknown as IAutoMoviePartDeclaredFrame,
              `port "${portName}"`,
              resolveLocalAim,
            ),
        );
        if (frame) {
          tree.ports.set(portName, {
            link: tree.rootLink,
            frame,
            accepts: bound.accepts,
            ...(bound.fit !== undefined
              ? { fit: bound.fit as unknown as IAutoMoviePartPort.IFit }
              : {}),
            occurrence: occPath,
          });
        }
      }
      for (const [siteName, rawSite] of Object.entries(framePart.sites ?? {})) {
        if (rawSite.when && !activeMount(choices, rawSite.when, [...sourcePath, "sites", siteName], issues)) continue;
        if (!siteName) {
          issues.tell(
            "model.assembly",
            "range",
            [...sourcePath, "sites"],
            `Site name cannot be empty.`,
            siteName,
          );
          continue;
        }
        const boundSite: IAutoMoviePartSurface | undefined = issues.attempt(
          "model.bind",
          [...sourcePath, "sites", siteName],
          (): IAutoMoviePartSurface =>
            bindPartPayload<IAutoMoviePartSurface>(rawSite, values, units),
        );
        if (boundSite) {
          const frame: IAutoMovieTransform | undefined = issues.attempt(
            "model.assembly",
            [...sourcePath, "sites", siteName, "frame"],
            (): IAutoMovieTransform =>
              partFrameToTransform(
                boundSite.frame as unknown as IAutoMoviePartDeclaredFrame,
                `site "${siteName}"`,
                resolveLocalAim,
              ),
          );
          if (frame) {
            tree.sites.set(siteName, {
              link: tree.rootLink,
              frame,
              ...touchOf(boundSite.surface, [...sourcePath, "sites", siteName], issues),
              ...(boundSite.width !== undefined ? { width: boundSite.width } : {}),
              ...(boundSite.depth !== undefined ? { depth: boundSite.depth } : {}),
              ...(boundSite.height !== undefined ? { height: boundSite.height } : {}),
              ...(boundSite.holds !== undefined ? { holds: boundSite.holds } : {}),
              ...(boundSite.material !== undefined ? { material: boundSite.material } : {}),
              occurrence: occPath,
            });
          }
        }
      }
      tree.occurrences.push({
        path: occPath,
        link: tree.rootLink,
        frameInLink: identity(),
        ...detail,
        partIds: [],
        drawingForm: null,
        requiresDrawing: false,
        deforming: false,
        drawnOnly: true,
        material: null,
        sourcePath,
      });
      return tree;
    }

    function buildImport(
      imported: IAutoMoviePartImport,
      occPath: readonly string[],
      sourcePath: readonly (string | number)[],
      detail: IDetail,
      values: Readonly<Record<string, number>>,
      units: Readonly<Record<string, string>>,
      issues: ModelIssues,
      choices: Readonly<Record<string, string>>,
    ): ISubtree {
      ++pathDepCounter;
      const tree: ISubtree = emptySubtree();
      const rawSource = imported.source.source;
      const scene: IAutoMovieModel =
        rawSource.type === "asset"
          ? { ...rawSource.model, id: imported.source.id }
          : {
              id: imported.source.id,
              name: imported.source.id,
              origin: "generated",
              parts: [],
              materials: [],
              body: null,
              asset: null,
              entity: { ...rawSource.entity, id: imported.source.id },
            };
      const record: IModelRecord | undefined = issues.attempt(
        "model.supplied",
        [...sourcePath, "source"],
        (): IModelRecord => suppliedModel(scene, rawSource.type === "rig", issues, "entity"),
      );
      if (!record) return tree;
      if (record.model.restitution !== null || record.model.drag !== null || record.model.contact !== null)
        tree.ownFlight = record.model;
      if (isRootOccurrence(occPath)) tree.flight = record.model;

      const entityRootId: string = record.model.entity?.root.id ?? "root";
      const linkMap: Map<string, string> = new Map([[entityRootId, tree.rootLink]]);
      const linkRestMap: Map<string, IAutoMovieTransform> = new Map([
        [tree.rootLink, identity()],
      ]);
      /** The supplied frame of each link whose own frame is another one. */
      const suppliedIn: Map<string, IAutoMovieTransform> = new Map();
      /** The links that move by the axes of a joint, from the parent to the child. */
      const axisLinks: Map<string, ReadonlyMap<string, string>> = new Map();
      const usedLinks: Map<string, number> = reserveIds([
        tree.rootLink,
        ...record.joints.map(({ id }) => id),
      ]);
      const freedoms: IAutoMovieModelRig.ICoordinate[] = [];
      for (const joint of record.joints) {
        const parentId: string =
          joint.parent === null ? tree.rootLink : (linkMap.get(joint.parent) ?? tree.rootLink);
        const parentRest: IAutoMovieTransform = linkRestMap.get(parentId) ?? identity();
        const inParent: IAutoMovieTransform | undefined = suppliedIn.get(parentId);
        const rest: IAutoMovieTransform =
          inParent === undefined ? joint.rest : compose(inParent, joint.rest);
        const jointPath: readonly (string | number)[] = [
          ...sourcePath, "source", "joints", joint.id,
        ];
        linkMap.set(joint.id, joint.id);
        if (joint.motion?.type === "ball") {
          linkRestMap.set(joint.id, compose(parentRest, rest));
          tree.links.set(joint.id, {
            parent: parentId,
            restInParent: rest,
            joint: {
              id: joint.id,
              kind: "ball",
              unit: "deg",
              range: null,
              home: 0,
              motion: joint.motion,
              drive: "independent",
              path: jointPath,
            },
          });
          continue;
        }
        const { links, child } = chainSuppliedAxes(
          joint, rest, (id) => allocateId(usedLinks, id),
        );
        let carrier: string = parentId;
        let carrierRest: IAutoMovieTransform = parentRest;
        for (const { id, supplied, rest: restInParent, home, kind, unit, range, stated } of links) {
          // The supplied drawings are placed in the frames that the source states.
          carrierRest = compose(carrierRest, supplied);
          linkRestMap.set(id, carrierRest);
          tree.links.set(id, {
            parent: carrier,
            restInParent,
            joint: { id, kind, unit, range, home, drive: "independent", path: jointPath },
          });
          if (stated !== null) freedoms.push({ ...stated, coordinate: { of: id } });
          carrier = id;
        }
        axisLinks.set(joint.id, new Map(links.map(({ axis, id }) => [axis, id])));
        if (child !== null) suppliedIn.set(joint.id, child);
      }
      /** A supplied coordinate in the names of the part, or null where the rig has none such. */
      const importedCoordinate = (
        { of: joint, axis }: IAutoMovieRigCoordinate,
      ): IAutoMovieRigCoordinate | null => {
        const axes: ReadonlyMap<string, string> | undefined = axisLinks.get(joint);
        if (axes !== undefined) {
          const id: string | undefined = axis !== undefined
            ? axes.get(axis)
            : axes.size === 1 ? joint : undefined;
          return id === undefined ? null : { of: id };
        }
        // A ball keeps its three coordinates in one joint.
        return linkMap.has(joint) &&
          tree.links.get(joint)?.joint?.motion !== undefined &&
          (axis === "x" || axis === "y" || axis === "twist")
          ? { of: joint, axis }
          : null;
      };
      // A range may be narrowed by a joint that stands later in the list.
      const importedLeader = (coordinate: IAutoMovieRigCoordinate): IAutoMovieRigCoordinate | null => {
        const leader: IAutoMovieRigCoordinate | null = importedCoordinate(coordinate);
        if (leader !== null) return leader;
        issues.warn(
          "model.assembly",
          "unsupported",
          [...sourcePath, "source", "source", "entity", "joints"],
          `A range of an imported joint is narrowed by "${coordinate.of}", which is no axis of an imported joint, so the whole range holds.`,
          coordinate.of,
          "Narrow the range by an axis of a joint of the same rig.",
        );
        return null;
      };
      for (const [id, node] of tree.links) {
        if (node.joint?.motion === undefined) continue;
        const motion: IAutoMovieRigJointBall = mapBallFreedoms(node.joint.motion, (freedom) =>
          renameFreedomLeader(freedom, importedLeader),
        );
        tree.links.set(id, { ...node, joint: { ...node.joint, motion } });
      }
      if (freedoms.length > 0)
        tree.stated.push({
          coordinates: freedoms.map((row) => renameFreedomLeader(row, importedLeader)),
        });

      const partIds: string[] = [];
      let deforming: boolean = false;
      // Two sources may use one name for different materials or images, so theirs carry the source.
      const drawnAs: ReturnType<typeof nestedMaterials> = nestedMaterials(
        imported.source.id,
        record,
        { images: tree.images, materials: tree.materials, imageIds: new Set(), materialIds: new Set() },
      );
      const entity = record.model.entity;
      const rootFrame = entity?.root.frame;
      // The joints at the root state their rests in the model already, so its frame comes last.
      if (rootFrame) suppliedIn.set(tree.rootLink, of(rootFrame.position, rootFrame.rotation));
      /** The link that carries a supplied one, which may ride another without a joint. */
      const carrierOf = (name: string): string | undefined => {
        const rider: IModelRecord.IRider | undefined = record.riders?.get(name);
        return linkMap.get(rider?.link ?? name);
      };
      /** A frame on a supplied link in the link that carries it. */
      const inCarrier = (name: string, frame: IAutoMovieTransform): IAutoMovieTransform => {
        const rider: IModelRecord.IRider | undefined = record.riders?.get(name);
        const local: IAutoMovieTransform = rider === undefined
          ? frame
          : compose(of(rider.within.position, rider.within.rotation), frame);
        const supplied: IAutoMovieTransform | undefined = suppliedIn.get(carrierOf(name)!);
        return supplied === undefined ? local : compose(supplied, local);
      };
      const availablePartIds = new Set(record.model.parts.map((part) => part.id));
      const names: Map<string, number> = reserveIds(availablePartIds);
      const covered = new Set<string>();
      const byDrawing = new Map<string, readonly IAutoMoviePhysicalShape[]>();
      const mounts = new Map<string, {
        readonly rotation: IAutoMovieQuaternion;
        readonly frame: ReturnType<typeof prepareCompose>;
        readonly point: ReturnType<typeof preparePoint>;
      }>();
      for (const [link, supplied] of suppliedIn) {
        const rigid: IAutoMovieRigidTransform = rigidFrame(supplied);
        mounts.set(link, {
          rotation: rigid.rotation, frame: prepareCompose(rigid), point: preparePoint(rigid),
        });
      }
      // Each folded body owns one set of colliders and at most one mass.
      // Only a sole drawing can name that set without ambiguity.
      for (const [index, body] of (entity?.bodies ?? []).entries()) {
        const link = linkMap.get(body.link) ?? tree.rootLink;
        const single = body.parts.length === 1 && availablePartIds.has(body.parts[0]!);
        const partId = single ? body.parts[0]! : allocateId(names, `${imported.source.id}#body${index}`);
        const mount = mounts.get(link);
        const shapes = mount
          ? body.shapes.map(({ transform, ...shape }) => ({ ...shape, transform: mount.frame(transform) }))
          : body.shapes;
        if (single) byDrawing.set(partId, shapes);
        else if (body.body || shapes.length)
          (tree.bodyGroups ??= []).push({ id: partId, link, solids: shapes });
        for (const id of body.parts) covered.add(id);
        if (rigOnly || !body.body) continue;
        const path = [...sourcePath, "source", "source",
          ...(rawSource.type === "asset" ? ["model"] : []), "entity", "bodies", index];
        const measured = issues.attempt("model.mass", [...path, body.inertia ? "body" : "inertia"],
          () => importedBodyMass(body));
        if (!measured) continue;
        tree.massItems.push({
          partId, link, mass: body.body.mass, path,
          localCom: mount ? mount.point(measured.localCom) : measured.localCom,
          inertia: measured.inertia,
          localInertiaRotation: mount
            ? multiply(mount.rotation, measured.localInertiaRotation)
            : measured.localInertiaRotation,
        });
      }
      for (const [index, part] of record.model.parts.entries()) {
        const mappedLink: string =
          Object.hasOwn(record.links, part.id)
            ? (linkMap.get(record.links[part.id]!) ?? tree.rootLink)
            : tree.rootLink;
        const linkRest: IAutoMovieTransform = linkRestMap.get(mappedLink) ?? identity();
        const frameInLink: IAutoMovieTransform = compose(
          invertFrame(linkRest),
          part.transform ?? identity(),
        );
        if (
          part.geometry.type === "mesh" &&
          (part.geometry.mesh.skin ||
            part.geometry.mesh.targets?.length ||
            part.geometry.mesh.contact)
        )
          deforming = true;
        partIds.push(part.id);
        tree.parts.push({
          id: part.id,
          name: part.name ?? part.id,
          link: mappedLink,
          frameInLink,
          geometry: part.geometry,
          material: issues.attempt(
            "model.supplied",
            [...sourcePath, "source", "source", "model", "parts", index, "material"],
            () => drawnAs(part.material),
          ) ?? null,
          surface: null,
          cell: record.model.cells.get(part.id) ?? null,
          ...(Object.hasOwn(record.model.stems, part.id) && { stem: record.model.stems[part.id] }),
          solids: byDrawing.get(part.id) ?? [],
          weightless: covered.has(part.id),
          drawnOnly: false,
          occurrence: occPath,
          featureIndex: 0,
          sourcePath,
        });
      }

      // Bind imported ports to named links.
      for (const [portName, rawPort] of Object.entries(imported.ports)) {
        if (rawPort.when && !activeMount(choices, rawPort.when, [...sourcePath, "ports", portName], issues)) continue;
        const mappedLink: string | undefined = carrierOf(rawPort.link);
        if (mappedLink === undefined) {
          issues.tell(
            "model.assembly",
            "reference",
            [...sourcePath, "ports", portName, "link"],
            `Imported source "${imported.source.id}" has no link "${rawPort.link}".`,
            rawPort.link,
          );
          continue;
        }
        const boundPort: IBoundPort | undefined = issues.attempt(
          "model.bind",
          [...sourcePath, "ports", portName],
          (): IBoundPort => {
            const bound = bindPartPayload<IAutoMoviePartPort>(
              rawPort as unknown as Parameters<typeof bindPartPayload<IAutoMoviePartPort>>[0],
              values,
              units,
            );
            return {
              frame: partFrameToTransform(
                bound.frame as unknown as IAutoMovieGeometryPartCompiled.PartFrame,
                `import port "${portName}"`,
              ),
              accepts: bound.accepts,
              ...(bound.fit !== undefined
                ? { fit: bound.fit as unknown as IAutoMoviePartPort.IFit }
                : {}),
            };
          },
        );
        if (boundPort) {
          tree.ports.set(portName, {
            link: mappedLink,
            frame: inCarrier(rawPort.link, boundPort.frame),
            accepts: boundPort.accepts,
            ...(boundPort.fit !== undefined ? { fit: boundPort.fit } : {}),
            occurrence: occPath,
          });
        }
      }

      // Bind imported sites.
      for (const [siteName, rawSite] of Object.entries(imported.sites ?? {})) {
        if (rawSite.when && !activeMount(choices, rawSite.when, [...sourcePath, "sites", siteName], issues)) continue;
        const mappedLink: string | undefined = carrierOf(rawSite.link);
        if (mappedLink === undefined) {
          issues.tell(
            "model.assembly",
            "reference",
            [...sourcePath, "sites", siteName, "link"],
            `Imported source "${imported.source.id}" has no link "${rawSite.link}".`,
            rawSite.link,
          );
          continue;
        }
        const frame: IAutoMovieTransform | undefined = issues.attempt(
          "model.assembly",
          [...sourcePath, "sites", siteName, "frame"],
          (): IAutoMovieTransform =>
            partFrameToTransform(rawSite.frame, `import site "${siteName}"`),
        );
        if (frame) {
          tree.sites.set(siteName, {
            link: mappedLink,
            frame: inCarrier(rawSite.link, frame),
            ...touchOf(rawSite.surface, [...sourcePath, "sites", siteName], issues),
            ...(rawSite.width !== undefined ? { width: rawSite.width } : {}),
            ...(rawSite.depth !== undefined ? { depth: rawSite.depth } : {}),
            ...(rawSite.height !== undefined ? { height: rawSite.height } : {}),
            ...(rawSite.holds !== undefined ? { holds: rawSite.holds } : {}),
            ...(rawSite.material !== undefined ? { material: rawSite.material } : {}),
            occurrence: occPath,
          });
        }
      }

      // Bind imported controls.
      for (const [ctrlName, rawCtrl] of Object.entries(imported.controls ?? {})) {
        const mappedLink: string | undefined = linkMap.get(rawCtrl.joint);
        const node: ILinkNode | undefined =
          mappedLink !== undefined ? tree.links.get(mappedLink) : undefined;
        if (!node?.joint) {
          issues.tell(
            "model.assembly",
            "reference",
            [...sourcePath, "controls", ctrlName, "joint"],
            `Imported source "${imported.source.id}" has no joint "${rawCtrl.joint}".`,
            rawCtrl.joint,
          );
          continue;
        }
        const { axis } = rawCtrl;
        const axisPath: readonly (string | number)[] = [
          ...sourcePath, "controls", ctrlName, "axis",
        ];
        if (node.joint.motion !== undefined) {
          if (axis !== "x" && axis !== "y" && axis !== "twist") {
            issues.tell(
              "model.assembly",
              "range",
              axisPath,
              `The imported ball "${rawCtrl.joint}" requires axis "x", "y", or "twist" for control "${ctrlName}".`,
              axis ?? null,
            );
            continue;
          }
          const { range, rest } = node.joint.motion[axis];
          tree.controls.set(ctrlName, {
            kind: "joint",
            target: mappedLink!,
            axisId: axis,
            drive: node.joint.drive,
            unit: "deg",
            range: range && [range.least, range.most],
            home: rest,
            occurrence: occPath,
          });
          continue;
        }
        const axes: ReadonlyMap<string, string> = axisLinks.get(mappedLink!)!;
        const target: string | undefined = axis !== undefined
          ? axes.get(axis)
          : axes.size === 1 ? mappedLink : undefined;
        if (target === undefined) {
          issues.tell(
            "model.assembly",
            "range",
            axisPath,
            `The imported joint "${rawCtrl.joint}" requires one of its axes ${[...axes.keys()].map((id) => `"${id}"`).join(", ")} for control "${ctrlName}".`,
            axis ?? null,
          );
          continue;
        }
        // Each axis has a link of its own, so the target names it alone.
        const own: IPartJointInfo = tree.links.get(target)!.joint!;
        tree.controls.set(ctrlName, {
          kind: "joint",
          target,
          drive: own.drive,
          unit: own.unit,
          range: own.range,
          home: own.home,
          occurrence: occPath,
        });
      }

      // Bind imported boundaries (requires explicit feature match on the supplied asset).
      for (const [bName, rawBoundary] of Object.entries(imported.boundaries ?? {})) {
        const mappedLink: string | undefined = carrierOf(rawBoundary.link);
        if (mappedLink === undefined) {
          issues.tell(
            "model.assembly",
            "reference",
            [...sourcePath, "boundaries", bName, "link"],
            `Imported source "${imported.source.id}" has no link "${rawBoundary.link}".`,
            rawBoundary.link,
          );
          continue;
        }
        const matched: boolean =
          availablePartIds.has(rawBoundary.feature) ||
          record.features.some(
            (f) => f.source.feature === rawBoundary.feature || f.partId === rawBoundary.feature,
          );
        tree.boundaries.set(bName, {
          link: mappedLink,
          occurrence: occPath,
          partIds,
          frameInLink: inCarrier(rawBoundary.link, identity()),
          ...detail,
          boundary: rawBoundary,
          drawingForm: rawBoundary.profile,
          deforming,
          breakable: false,
          unmappedImport: !matched,
          sourcePath: [...sourcePath, "boundaries", bName],
        });
      }

      // State what the rig says of its coordinates and its reach, now that its names are settled.
      if (record.statedRig) {
        const usedKeys: Map<string, number> = reserveIds([
          ...usedLinks.keys(), ...names.keys(), ...Object.keys(imported.sites ?? {}),
        ]);
        const suppliedSites = new Map((entity?.sites ?? []).map((site) => [site.id, site]));
        const suppliedEnds: ReadonlyMap<string, number> = new Map(
          (scene.entity?.ends ?? []).map(({ id }, index) => [id, index]),
        );
        const siteKeys: Map<string, string> = new Map();
        const frameKeys: Map<string, string> = new Map();
        const keySite = (
          known: Map<string, string>,
          name: string,
          link: string,
          place: Omit<ISubtreeSite, "key" | "link" | "occurrence">,
        ): string => {
          const key: string = allocateId(usedKeys, name);
          known.set(name, key);
          tree.keyedSites.set(key, { ...place, key, link, occurrence: occPath });
          return key;
        };
        const siteOf = (name: string): string | null => {
          const known: string | undefined = siteKeys.get(name);
          if (known !== undefined) return known;
          const site = suppliedSites.get(name);
          const link: string | undefined = site && carrierOf(site.link);
          if (site === undefined || link === undefined) return null;
          const { affordance } = site;
          return keySite(siteKeys, name, link, {
            frame: inCarrier(site.link, affordance.frame),
            ...importedTouch(affordance),
            ...(affordance.width !== undefined ? { width: affordance.width } : {}),
            ...(affordance.depth !== undefined ? { depth: affordance.depth } : {}),
            ...(affordance.height !== undefined ? { height: affordance.height } : {}),
            ...(affordance.holds !== undefined ? { holds: affordance.holds } : {}),
            ...(affordance.load !== undefined ? { load: affordance.load } : {}),
          });
        };
        const { couplings, ends } = importStatedRig(
          record.statedRig,
          {
            coordinate: importedCoordinate,
            ball: (joint) =>
              linkMap.has(joint) && tree.links.get(joint)?.joint?.motion !== undefined ? joint : null,
            joint: (id) => tree.links.get(linkMap.get(id) ?? "")?.joint !== undefined,
            frame: (name) => {
              const link: string | undefined = carrierOf(name);
              if (link === undefined) return siteOf(name);
              // A link stands for itself only where its frame is the one that the source states.
              if (!record.riders?.has(name) && !suppliedIn.has(link)) return link;
              return frameKeys.get(name) ?? keySite(frameKeys, name, link, {
                frame: inCarrier(name, identity()),
                surface: { type: "point" },
                touches: { type: "point" },
              });
            },
            site: siteOf,
            carried: (end) => ({
              ...carryEnd(end, rigidFrame(inCarrier(end.from, identity()))),
              from: carrierOf(end.from)!,
            }),
            endIndex: (id) => suppliedEnds.get(id)!,
          },
          [
            ...sourcePath, "source", "source",
            ...(rawSource.type === "asset" ? ["model"] : []), "entity",
          ],
          issues,
        );
        tree.couplings.push(...couplings);
        if (ends.length > 0) tree.stated.push({ ends });
      }

      tree.occurrences.push({
        path: occPath,
        link: tree.rootLink,
        frameInLink: identity(),
        ...detail,
        partIds,
        drawingForm: null,
        requiresDrawing: false,
        deforming,
        drawnOnly: false,
        imported: true,
        material: null,
        sourcePath,
      });
      return tree;
    }

    function buildAssembly(
      declaration: IAutoMoviePartAssembly,
      occPath: readonly string[],
      sourcePath: readonly (string | number)[],
      detail: IDetail,
      values: Readonly<Record<string, number>>,
      units: Readonly<Record<string, string>>,
      issues: ModelIssues,
      choices: Readonly<Record<string, string>>,
      enclosingSeed?: number,
    ): ISubtree {
      let materialized = false;
      const tree: ISubtree = emptySubtree((owner) => {
        materialized = true;
        return partRows.read(owner);
      });
      const absentCourseUses: Set<string> = new Set();
      const absentJoins: Set<string> = new Set();
      const selected = input.drawn || (!declaration.variants && !Object.keys(choices).length)
        ? declaration
        : selectPartAssembly(declaration, choices, [...sourcePath, "part"], issues, absentCourseUses, absentJoins);
      const assembly = expandPartGroups(selected, (error) => issues.errors.push({
        ...error, segments: [...sourcePath, "part", ...error.segments],
      }));
      // A selected variant or a counted group can supply the same name.
      for (const name of absentCourseUses) if (Object.hasOwn(assembly.uses, name)) absentCourseUses.delete(name);
      for (const name of absentJoins) if (Object.hasOwn(assembly.joins, name)) absentJoins.delete(name);
      // Map<useName, Map<copyKey | undefined, IChildEntry>> admits literal slashes and "__proto__".
      const children: Map<string, Map<string | undefined, IChildEntry>> = new Map();
      const allChildren: IChildEntry[] = [];
      const fixed = new Map<ISubtree, ReturnType<typeof indexLinkParts>>();
      const atPort = (sub: ISubtree, port: ISubtreePort) => {
        let links = fixed.get(sub);
        if (!links) fixed.set(sub, links = indexLinkParts(sub));
        const entry = links.get(port.link);
        if (!entry) return undefined;
        const limp = entry.limp?.get(JSON.stringify(port.occurrence)) ?? [];
        return { carrier: entry.carrier, limp };
      };

      let numbered: Map<string, IChildEntry> | undefined;
      const courseUses: Set<string> = new Set();
      // Direct geometry callers supply enclosing quantities. The compiler
      // normally strips these conditions before resolving references.
      const enabled = (
        expression: IAutoMoviePartUse["enabled"],
        path: readonly (string | number)[],
      ): boolean => {
        if (expression === undefined) return true;
        const at = [...path, "enabled"];
        const result = issues.attempt("model.bind", at, () =>
          evaluatePartExpression(expression, values, units, ""),
        );
        if (result === undefined || result === 0) return false;
        if (result === 1) return true;
        issues.tell("model.bind", "range", at, "An entry condition must give 0 or 1.", result);
        return false;
      };
      // Direct callers can supply unbound guards. Compare the original
      // child uses before applying any parent joins or mounting frames.
      const declaredRig = assembly.rig;
      let matching: Set<number> | undefined;
      if (declaredRig?.symmetries)
        for (const [index, row] of declaredRig.symmetries.entries()) {
          if (!row.sameParts) continue;
          matching ??= new Set();
          const [left, right] = row.sameParts;
          if (enabled(row.enabled, [...sourcePath, "rig", "symmetries", index]) &&
              Object.hasOwn(assembly.uses, left) && Object.hasOwn(assembly.uses, right) &&
              samePartInputs(assembly.uses[left], assembly.uses[right])) matching.add(index);
        }
      const pendingSurfaceCourses: {
        readonly useName: string;
        readonly rawUse: IAutoMoviePartUse;
        readonly coursePath: readonly (string | number)[];
        readonly boundCourse: IAutoMoviePartCourse;
        readonly byKey: Map<string | undefined, IChildEntry>;
        readonly useShare?: number;
      }[] = [];
      const chainedCourses: {
        readonly useName: string;
        readonly coursePath: readonly (string | number)[];
        readonly rawChain: NonNullable<NonNullable<IAutoMoviePartUse["course"]>["chain"]>;
        readonly entries: readonly IChildEntry[];
      }[] = [];
      for (const [useName, rawUse] of Object.entries(assembly.uses)) {
        if (!useName) {
          issues.tell(
            "model.assembly",
            "range",
            [...sourcePath, "uses"],
            `Child occurrence name cannot be empty.`,
            useName,
          );
          continue;
        }
        const byKey: Map<string | undefined, IChildEntry> = new Map();
        children.set(useName, byKey);
        if ((rawUse.when && !activeMount(choices, rawUse.when, [...sourcePath, "uses", useName], issues)) ||
            (rawUse.enabled !== undefined && !enabled(rawUse.enabled, [...sourcePath, "uses", useName]))) {
          absentCourseUses.add(useName);
          continue;
        }

        let useShare: number | undefined;
        if (rawUse.share !== undefined) {
          const sharePath: readonly (string | number)[] = [
            ...sourcePath,
            "uses",
            useName,
            "share",
          ];
          const evaluated: number | undefined = issues.attempt(
            "model.bind",
            sharePath,
            (): number => evaluatePartExpression(rawUse.share!, values, units),
          );
          if (evaluated !== undefined) {
            if (evaluated > 0 && evaluated < Infinity) {
              useShare = evaluated;
            } else {
              issues.tell(
                "model.mass",
                "range",
                sharePath,
                `Expected positive finite parent mass share; received ${evaluated}.`,
                evaluated,
              );
            }
          }
        }

        if (rawUse.copies !== undefined && rawUse.course !== undefined) {
          issues.tell(
            "model.assembly",
            "conflict",
            [...sourcePath, "uses", useName, "course"],
            `Occurrence "${useName}" cannot declare both \`copies\` and \`course\`.`,
            useName,
          );
        }

        if (rawUse.copies !== undefined) {
          for (const [copyIndex, copy] of rawUse.copies.entries()) {
            const copyPath: readonly (string | number)[] = [
              ...sourcePath,
              "uses",
              useName,
              "copies",
              copyIndex,
            ];
            if (!copy.key) {
              issues.tell(
                "model.assembly",
                "range",
                [...copyPath, "key"],
                `Copy key cannot be empty.`,
                copy.key,
              );
              continue;
            }
            if (byKey.has(copy.key)) {
              issues.tell(
                "model.assembly",
                "duplicate",
                [...copyPath, "key"],
                `Duplicate copy key "${copy.key}" on use "${useName}".`,
                copy.key,
              );
              continue;
            }
            const childOccPath: readonly string[] = [
              ...occPath,
              `${useName}[${copy.key}]`,
            ];
            const sub: ISubtree = buildUse(
              input.resolveCopy?.(childOccPath) ?? rawUse,
              childOccPath,
              copyPath,
              detail,
              values,
              units,
              issues,
              copy,
              enclosingSeed,
              choices,
            );
            const entry: IChildEntry = {
              useName,
              copyKey: copy.key,
              label: `${useName}[${copy.key}]`,
              sourcePath: copyPath,
              subtree: sub,
              ...(useShare !== undefined ? { useShare } : {}),
              rawCopyFrame:
                copy.frame !== undefined
                  ? (copy.frame as unknown as IAutoMoviePartDeclaredFrame)
                  : undefined,
            };
            byKey.set(copy.key, entry);
            allChildren.push(entry);
          }
        } else if (rawUse.course !== undefined) {
          courseUses.add(useName);
          const coursePath: readonly (string | number)[] = [
            ...sourcePath,
            "uses",
            useName,
            "course",
          ];
          const rawChain = rawUse.course.chain;
          const courseWithoutChain =
            rawChain !== undefined ? { ...rawUse.course, chain: undefined } : rawUse.course;
          const boundCourseWithoutChain: IAutoMoviePartCourse | undefined = issues.attempt(
            "model.bind",
            coursePath,
            (): IAutoMoviePartCourse =>
              bindPartPayload<IAutoMoviePartCourse>(courseWithoutChain, values, units),
          );
          const boundCourse: IAutoMoviePartCourse | undefined = boundCourseWithoutChain
            ? rawChain !== undefined
              ? {
                  ...boundCourseWithoutChain,
                  chain: {
                    from: rawChain.from,
                    to: rawChain.to,
                    ...(rawChain.control !== undefined ? { control: rawChain.control } : {}),
                  },
                }
              : boundCourseWithoutChain
            : undefined;
          if (boundCourse && boundCourse.scatter !== undefined) {
            pendingSurfaceCourses.push({
              useName,
              rawUse,
              coursePath,
              boundCourse,
              byKey,
              ...(useShare !== undefined ? { useShare } : {}),
            });
            continue;
          }
          let generatedCount: number = 0;
          if (boundCourse) {
            const expanded = expandPartCourse(boundCourse, coursePath, issues);
            if (expanded) {
              generatedCount = expanded.count;
              const ordinalName: string | undefined = boundCourse.ordinal;
              let bindOrdinal: boolean = ordinalName !== undefined;
              if (ordinalName !== undefined && Object.hasOwn(values, ordinalName)) {
                issues.tell(
                  "model.assembly",
                  "duplicate",
                  [...coursePath, "ordinal"],
                  `Course ordinal "${ordinalName}" duplicates an existing dimension in the draw.`,
                  ordinalName,
                );
                bindOrdinal = false;
              }
              const fillLengthName: string | undefined = boundCourse.fill?.length;
              let bindFillLength: boolean =
                fillLengthName !== undefined && expanded.copyLengths !== undefined;
              if (fillLengthName !== undefined && Object.hasOwn(values, fillLengthName)) {
                issues.tell(
                  "model.assembly",
                  "duplicate",
                  [...coursePath, "fill", "length"],
                  `Course fill length "${fillLengthName}" duplicates an existing dimension in the draw.`,
                  fillLengthName,
                );
                bindFillLength = false;
              }
              const travelSpec = boundCourse.travels;
              // Course travel step must be nonzero and bounded.
              const validTravel = travelSpec !== undefined && (travelSpec.step === "distance" ||
                (travelSpec.step !== 0 && Math.abs(travelSpec.step) < Infinity));
              if (travelSpec !== undefined && !validTravel) {
                issues.tell(
                  "model.assembly",
                  "range",
                  [...coursePath, "travels", "step"],
                  `Course travel step on "${useName}" must be finite and nonzero.`,
                  travelSpec.step,
                );
              }
              // The copies share one travel law. Admit it before mounting any follower.
              let travel: readonly ICourseTravel[] | undefined;
              if (validTravel) {
                const path = [...coursePath, "travels"];
                travel = issues.attempt("model.assembly", path, () => {
                  const copies: ICourseTravel[] = [];
                  for (let copyIndex: number = 0; copyIndex < expanded.count; ++copyIndex)
                    copies.push({
                      copyIndex,
                      closed: expanded.closed,
                      by: travelSpec.by,
                      stations: travelPlaces(expanded.stationsOf(copyIndex), travelSpec.step),
                      path,
                      frame: expanded.frames[copyIndex]!,
                      idPrefix: `${useName}-travel-${expanded.keys[copyIndex]!}`,
                      ...(expanded.linked && copyIndex > 0 && { before: copies[copyIndex - 1]! }),
                    });
                  return copies;
                });
              }
              const courseEntries: IChildEntry[] = [];
              const firstOrdinal: number = boundCourse.first ?? 0;
              // Share one units record across all copies of the course, and intern equal fill-cell
              // value records when ordinal is absent so equal-length bays hit the leaf bind cache.
              let sharedCourseUnits: Readonly<Record<string, string>> = units;
              if (bindOrdinal || bindFillLength) {
                const nextUnits: Record<string, string> = { ...units };
                if (bindOrdinal) setOwnProperty(nextUnits, ordinalName!, "");
                if (bindFillLength) setOwnProperty(nextUnits, fillLengthName!, "m");
                sharedCourseUnits = nextUnits;
              }
              const fillValuesByLength:
                | Map<number, Readonly<Record<string, number>>>
                | undefined = bindFillLength && !bindOrdinal ? new Map() : undefined;
              // Reuse clean path-independent subtrees across course copies sharing identical
              // bound values (plain courses or equal-length subdivided fill bays).
              const courseSubtreeCache:
                | Map<Readonly<Record<string, number>>, { readonly label: string; readonly subtree: ISubtree }>
                | undefined =
                expanded.count > 1 && input.resolveCopy === undefined && !bindOrdinal
                  ? new Map()
                  : undefined;
              for (let i: number = 0; i < expanded.count; ++i) {
                const key: string = expanded.keys[i]!;
                const label = boundCourse.first === undefined ? `${useName}[${key}]` : useName + key;
                const childOccPath: readonly string[] = [...occPath, label];
                let copyValues: Readonly<Record<string, number>> = values;
                const copyUnits: Readonly<Record<string, string>> = sharedCourseUnits;
                if (fillValuesByLength !== undefined) {
                  const len: number = expanded.copyLengths![i]!;
                  let interned = fillValuesByLength.get(len);
                  if (interned === undefined) {
                    const nextValues: Record<string, number> = { ...values };
                    setOwnProperty(nextValues, fillLengthName!, len);
                    interned = nextValues;
                    fillValuesByLength.set(len, interned);
                  }
                  copyValues = interned;
                } else if (bindOrdinal || bindFillLength) {
                  const nextValues: Record<string, number> = { ...values };
                  if (bindOrdinal)
                    setOwnProperty(nextValues, ordinalName!, firstOrdinal + i);
                  if (bindFillLength)
                    setOwnProperty(nextValues, fillLengthName!, expanded.copyLengths![i]!);
                  copyValues = nextValues;
                }
                let sub: ISubtree;
                const cachedCourse = courseSubtreeCache?.get(copyValues);
                if (cachedCourse !== undefined) {
                  sub = rebaseCourseSubtree(
                    cachedCourse.subtree,
                    cachedCourse.label,
                    label,
                    occPath.length,
                  );
                } else if (courseSubtreeCache !== undefined) {
                  const errBefore: number = issues.errors.length;
                  const warnBefore: number = issues.warnings.length;
                  const unstatedBefore: number = countUnstatedLooks();
                  const pathDepBefore: number = pathDepCounter;
                  sub = buildUse(
                    rawUse,
                    childOccPath,
                    coursePath,
                    detail,
                    copyValues,
                    copyUnits,
                    issues,
                    undefined,
                    enclosingSeed,
                    choices,
                  );
                  if (
                    courseSubtreeCache.size < 32 &&
                    issues.errors.length === errBefore &&
                    issues.warnings.length === warnBefore &&
                    countUnstatedLooks() === unstatedBefore &&
                    pathDepCounter === pathDepBefore &&
                    sub.fractures === undefined &&
                    sub.flight === undefined
                  ) {
                    const directLeaf: boolean = sub.parts.some(
                      (p) => p.occurrence.length === occPath.length + 1,
                    );
                    if (
                      !directLeaf ||
                      (sub.forms.length === 0 &&
                        !sub.drawingGroups?.length)
                    ) {
                      courseSubtreeCache.set(copyValues, { label, subtree: sub });
                    }
                  }
                } else {
                  sub = buildUse(
                    input.resolveCopy?.(childOccPath) ?? rawUse,
                    childOccPath,
                    coursePath,
                    detail,
                    copyValues,
                    copyUnits,
                    issues,
                    undefined,
                    enclosingSeed,
                    choices,
                  );
                }
                const entry: IChildEntry = {
                  useName,
                  copyKey: key,
                  label,
                  sourcePath: coursePath,
                  subtree: sub,
                  ...(useShare !== undefined ? { useShare } : {}),
                  fromCourse: true,
                  ...(rawChain !== undefined ? { chainedCourse: true as const } : {}),
                  ...(rawChain === undefined || i === 0
                    ? { courseFrame: expanded.frames[i]! }
                    : {}),
                  ...(travel && { courseTravel: travel[i]! }),
                };
                if (boundCourse.first !== undefined) (numbered ??= new Map()).set(label, entry);
                byKey.set(key, entry);
                allChildren.push(entry);
                courseEntries.push(entry);
              }
              if (rawChain !== undefined && courseEntries.length > 0) {
                chainedCourses.push({
                  useName,
                  coursePath,
                  rawChain,
                  entries: courseEntries,
                });
              }
            }
          }
          if (generatedCount === 0) absentCourseUses.add(useName);
        } else {
          const usePath: readonly (string | number)[] = [
            ...sourcePath,
            "uses",
            useName,
          ];
          const childOccPath: readonly string[] = [...occPath, useName];
          const sub: ISubtree = buildUse(
            rawUse,
            childOccPath,
            usePath,
            detail,
            values,
            units,
            issues,
            undefined,
            enclosingSeed,
            choices,
          );
          const entry: IChildEntry = {
            useName,
            copyKey: undefined,
            label: useName,
            sourcePath: usePath,
            subtree: sub,
            ...(useShare !== undefined ? { useShare } : {}),
          };
          byKey.set(undefined, entry);
          allChildren.push(entry);
        }
      }

      if (numbered) {
        let conflict = false;
        for (const entry of allChildren) {
          const owner = numbered.get(entry.label);
          if (owner && owner !== entry) {
            conflict = true;
            issues.tell("model.assembly", "duplicate", [...owner.sourcePath, "first"],
              `Numbered occurrence "${entry.label}" duplicates a sibling.`, entry.label);
          }
        }
        if (conflict) return tree;
      }

      // Verify unambiguous single base occurrence.
      const baseMap: Map<string | undefined, IChildEntry> | undefined =
        children.get(assembly.base);
      const baseEntries: readonly IChildEntry[] = baseMap
        ? [...baseMap.values()]
        : [];
      if (baseEntries.length !== 1) {
        issues.tell(
          "model.assembly",
          baseEntries.length === 0 ? "reference" : "conflict",
          [...sourcePath, "base"],
          baseEntries.length === 0
            ? `Assembly base "${assembly.base}" does not name an active occurrence.`
            : `Assembly base "${assembly.base}" must resolve to a single unambiguous occurrence.`,
          assembly.base,
        );
        return tree;
      }
      const baseEntry: IChildEntry = baseEntries[0]!;

      // Helper to resolve an IAutoMoviePartRef to an active child entry.
      const resolveChild = (
        ref: IAutoMoviePartRef,
        refPath: readonly (string | number)[],
      ): IChildEntry | null => {
        if (absentCourseUses.has(ref.use)) return null;
        const group: Map<string | undefined, IChildEntry> | undefined =
          children.get(ref.use);
        if (!group) {
          issues.tell(
            "model.assembly",
            "reference",
            [...refPath, "use"],
            `Unknown child occurrence "${ref.use}".`,
            ref.use,
          );
          return null;
        }
        const entry: IChildEntry | undefined = group.get(ref.key);
        if (!entry) {
          issues.tell(
            "model.assembly",
            "reference",
            [...refPath, ref.key !== undefined ? "key" : "use"],
            ref.key !== undefined
              ? `Unknown copy key "${ref.key}" on child "${ref.use}".`
              : `Child "${ref.use}" has no unkeyed occurrence.`,
            ref.key ?? ref.use,
          );
          return null;
        }
        return entry;
      };

      // Parse and validate every structural join independently of authoring order.
      const edges: IResolvedJoinEdge[] = [];
      const joinedChildren: Set<IChildEntry> = new Set();
      const explicitlyJoined: Set<IChildEntry> = new Set();
      const publishedChainControls: {
        readonly controlName: string;
        readonly joinName: string;
        readonly path: readonly (string | number)[];
      }[] = [];

      // Sort join names deterministically so conflict/loop diagnostics do not depend on authoring order
      // while preserving exact authored source paths on every finding.
      const joinEntries: readonly [
        string,
        IAutoMoviePartFixed | IAutoMoviePartAxis | IAutoMoviePartBall,
      ][] = Object.entries(assembly.joins);

      for (const [joinName, join] of joinEntries) {
        if (join.when && !activeMount(choices, join.when, [...sourcePath, "joins", joinName], issues)) {
          absentJoins.add(joinName);
          continue;
        }
        const joinPath: readonly (string | number)[] = [
          ...sourcePath,
          "joins",
          joinName,
        ];
        if (!joinName) {
          issues.tell(
            "model.assembly",
            "range",
            joinPath,
            `Join name cannot be empty.`,
            joinName,
          );
          continue;
        }
        if (absentCourseUses.has(join.from.use) || absentCourseUses.has(join.to.use)) {
          absentJoins.add(joinName);
          continue;
        }
        const fromChild: IChildEntry | null = resolveChild(join.from, [
          ...joinPath,
          "from",
        ]);
        const toChild: IChildEntry | null = resolveChild(join.to, [
          ...joinPath,
          "to",
        ]);
        if (fromChild === null || toChild === null) continue;
        if (fromChild === toChild) {
          issues.tell(
            "model.assembly",
            "cycle",
            joinPath,
            `Join "${joinName}" connects occurrence "${fromChild.label}" to itself.`,
            joinName,
          );
          continue;
        }
        const fromPort: ISubtreePort | undefined = fromChild.subtree.ports.get(
          join.from.name,
        );
        const toPort: ISubtreePort | undefined = toChild.subtree.ports.get(
          join.to.name,
        );
        if (!fromPort) {
          issues.tell(
            "model.assembly",
            "reference",
            [...joinPath, "from", "name"],
            `Child "${fromChild.label}" exposes no port "${join.from.name}".`,
            join.from.name,
          );
          continue;
        }
        if (!toPort) {
          issues.tell(
            "model.assembly",
            "reference",
            [...joinPath, "to", "name"],
            `Child "${toChild.label}" exposes no port "${join.to.name}".`,
            join.to.name,
          );
          continue;
        }
        checkPartFit(fromPort, toPort, joinPath, issues);

        // Reject a copy transform combined with a structural join on the same occurrence.
        if (fromChild.rawCopyFrame !== undefined) {
          issues.tell(
            "model.assembly",
            "conflict",
            [...joinPath, "from"],
            `Occurrence "${fromChild.label}" cannot declare both a copy frame and a structural join.`,
            fromChild.label,
          );
        }
        if (toChild.rawCopyFrame !== undefined) {
          issues.tell(
            "model.assembly",
            "conflict",
            [...joinPath, "to"],
            `Occurrence "${toChild.label}" cannot declare both a copy frame and a structural join.`,
            toChild.label,
          );
        }
        joinedChildren.add(fromChild);
        joinedChildren.add(toChild);
        explicitlyJoined.add(fromChild);
        explicitlyJoined.add(toChild);

        let axisSpec: IResolvedAxisSpec | undefined;
        if (join.type === "ball") {
          axisSpec = parseBallJoin(join, joinName, joinPath, values, units, issues);
          if (!axisSpec) continue;
        } else if (join.type !== "fixed") {
          axisSpec = parseAxisJoin(join, joinName, joinPath, values, units, issues);
          if (!axisSpec) continue;
        }
        edges.push({
          joinName,
          join,
          fromChild,
          fromPort,
          toChild,
          toPort,
          path: joinPath,
          axisSpec,
        });
      }

      // Synthesize predecessor chain joins between consecutive copies of chained courses.
      for (const { useName, coursePath, rawChain, entries } of chainedCourses) {
        const chainPath: readonly (string | number)[] = [...coursePath, "chain"];
        const controlPrefix: string | undefined = rawChain.control;
        if (controlPrefix !== undefined && !controlPrefix) {
          issues.tell(
            "model.assembly",
            "range",
            [...chainPath, "control"],
            `Course chain control prefix on "${useName}" cannot be empty.`,
            controlPrefix,
          );
        }
        const jointTemplate = rawChain.joint ?? { type: "fixed" as const };
        if (controlPrefix && jointTemplate.type === "fixed") {
          issues.tell(
            "model.assembly",
            "unsupported",
            [...chainPath, "control"],
            `Fixed chain join on "${useName}" cannot publish control "${controlPrefix}".`,
            controlPrefix,
          );
        }
        let chainAxisSpec: IResolvedAxisSpec | undefined;
        if (jointTemplate.type !== "fixed") {
          const fakeJoin = {
            ...jointTemplate,
            from: { use: useName, name: rawChain.from },
            to: { use: useName, name: rawChain.to },
          } as unknown as IAutoMoviePartAxis;
          chainAxisSpec = parseAxisJoin(
            fakeJoin,
            controlPrefix ?? `${useName}#chain`,
            [...chainPath, "joint"],
            values,
            units,
            issues,
          );
          if (!chainAxisSpec) continue;
        }
        for (let i: number = 1; i < entries.length; ++i) {
          const prev: IChildEntry = entries[i - 1]!;
          const curr: IChildEntry = entries[i]!;
          const prevKey: string = prev.copyKey ?? String(i - 1);
          const joinName: string = controlPrefix
            ? `${controlPrefix}${prevKey}`
            : `${useName}#chain#${prevKey}`;
          const fromPort: ISubtreePort | undefined = prev.subtree.ports.get(rawChain.from);
          const toPort: ISubtreePort | undefined = curr.subtree.ports.get(rawChain.to);
          if (!fromPort) {
            issues.tell(
              "model.assembly",
              "reference",
              [...chainPath, "from"],
              `Child "${prev.label}" exposes no port "${rawChain.from}".`,
              rawChain.from,
            );
            break;
          }
          if (!toPort) {
            issues.tell(
              "model.assembly",
              "reference",
              [...chainPath, "to"],
              `Child "${curr.label}" exposes no port "${rawChain.to}".`,
              rawChain.to,
            );
            break;
          }
          checkPartFit(fromPort, toPort, chainPath, issues);
          const synthJoin = {
            ...jointTemplate,
            from: { use: useName, key: prevKey, name: rawChain.from },
            to: { use: useName, key: curr.copyKey ?? String(i), name: rawChain.to },
          } as unknown as IAutoMoviePartFixed | IAutoMoviePartAxis;
          joinedChildren.add(curr);
          edges.push({
            joinName,
            join: synthJoin,
            fromChild: prev,
            fromPort,
            toChild: curr,
            toPort,
            path: chainPath,
            axisSpec: chainAxisSpec,
          });
          if (controlPrefix && jointTemplate.type !== "fixed") {
            publishedChainControls.push({
              controlName: joinName,
              joinName,
              path: [...chainPath, "control"],
            });
          }
        }
      }

      // Orient the structural graph from baseEntry via fixed-point BFS (independent of authoring order).
      // A rig names links, channels, sites and solids side by side, so no two share a name.
      const usedNames: Map<string, number> = reserveIds([tree.rootLink]);
      const placed: Map<IChildEntry, IPlacedChild> = new Map();
      const localJoinLinkIds: Map<string, string> = new Map();
      const pendingTravelCouplings: {
        readonly followerId: string;
        readonly driverName: string;
        readonly rows: readonly { readonly leader: number; readonly follower: number }[];
        readonly repeats: boolean;
        readonly path: readonly (string | number)[];
      }[] = [];

      const placeAtOrigin = (child: IChildEntry): void => {
        const placement = { child, mountLink: tree.rootLink, rootToMount: identity(), linkMap: new Map<string, string>() };
        placed.set(child, placement);
        registerChildLinks(child, placement, tree, usedNames);
      };
      placeAtOrigin(baseEntry);
      let unmounted: IChildEntry[] | undefined;

      const travelMounts: Map<ICourseTravel, Pick<IPlacedChild, "mountLink" | "rootToMount">> = new Map();
      // Links that share their ends ride each other, so a copy needs the joints of the one before
      // it even where that copy is placed otherwise.
      const mountTravel = (travel: ICourseTravel): Pick<IPlacedChild, "mountLink" | "rootToMount"> => {
        const known = travelMounts.get(travel);
        if (known) return known;
        const { before } = travel;
        const under = before && mountTravel(before);
        const chain = buildPartTravelChain(
          travel.idPrefix,
          travel.copyIndex,
          under?.mountLink ?? tree.rootLink,
          travel.stations,
          travel.by,
          travel.closed,
          travel.path,
          (preferred: string): string => allocateId(usedNames, preferred),
          issues,
          before && under && { rootToMount: under.rootToMount, before: before.frame, own: travel.frame },
        );
        for (const j of chain.joints) {
          tree.links.set(j.linkId, {
            parent: j.parent,
            restInParent: j.restInParent,
            joint: {
              id: j.linkId,
              kind: j.kind,
              unit: j.unit,
              range: j.range,
              home: 0,
              drive: "follower",
              explicitDrive: "follower",
              path: travel.path,
            },
          });
          pendingTravelCouplings.push({
            followerId: j.linkId,
            driverName: travel.by,
            rows: j.rows,
            repeats: j.repeats,
            path: travel.path,
          });
        }
        const mount = { mountLink: chain.mountLink, rootToMount: chain.rootToMount };
        travelMounts.set(travel, mount);
        return mount;
      };

      // Place course-generated occurrences ahead of join resolution so children may attach to them.
      for (const child of allChildren) {
        if (placed.has(child)) continue;
        if (child.subtree.unmounted && child.rawCopyFrame === undefined)
          (unmounted ??= []).push(child);
        if (child.courseFrame === undefined) continue;
        if (child.chainedCourse && explicitlyJoined.has(child)) continue;
        if (child.courseTravel !== undefined) {
          const { mountLink, rootToMount } = mountTravel(child.courseTravel);
          const coursePlacement: IPlacedChild = { child, mountLink, rootToMount, linkMap: new Map() };
          placed.set(child, coursePlacement);
          registerChildLinks(child, coursePlacement, tree, usedNames);
          continue;
        }
        const coursePlacement: IPlacedChild = {
          child,
          mountLink: tree.rootLink,
          rootToMount: child.courseFrame,
          linkMap: new Map(),
        };
        placed.set(child, coursePlacement);
        registerChildLinks(child, coursePlacement, tree, usedNames);
      }

      const consumedEdges: Set<IResolvedJoinEdge> = new Set();
      const yieldFixedEdges: IResolvedJoinEdge[] = [];
      const edgesByChild: Map<IChildEntry, IResolvedJoinEdge[]> = new Map();
      for (const edge of edges) {
        let fromList = edgesByChild.get(edge.fromChild);
        if (!fromList) {
          fromList = [];
          edgesByChild.set(edge.fromChild, fromList);
        }
        fromList.push(edge);
        let toList = edgesByChild.get(edge.toChild);
        if (!toList) {
          toList = [];
          edgesByChild.set(edge.toChild, toList);
        }
        toList.push(edge);
      }
      const queuedEdges: Set<IResolvedJoinEdge> = new Set();
      let wave: IResolvedJoinEdge[] = [];
      const enqueueChildEdges = (child: IChildEntry, target: IResolvedJoinEdge[]): void => {
        for (const edge of edgesByChild.get(child) ?? []) {
          if (consumedEdges.has(edge) || queuedEdges.has(edge)) continue;
          queuedEdges.add(edge);
          target.push(edge);
        }
      };
      for (const child of placed.keys()) enqueueChildEdges(child, wave);

      while (wave.length > 0 || unmounted) {
        // Exhaust valid paths from the base first. A filling that lost its
        // mount starts its own component in the enclosing assembly's frame.
        // Its remaining joins still carry descendants through the same graph.
        if (!wave.length && unmounted) {
          for (const child of unmounted) {
            if (placed.has(child)) continue;
            placeAtOrigin(child);
            enqueueChildEdges(child, wave);
          }
          unmounted = undefined;
        }
        // Sort only the active wave frontier by joinName for deterministic order-independent tie-breaking.
        wave.sort((a: IResolvedJoinEdge, b: IResolvedJoinEdge): number =>
          compareCodeUnits(a.joinName, b.joinName),
        );
        const nextWave: IResolvedJoinEdge[] = [];
        for (const edge of wave) {
          if (consumedEdges.has(edge)) continue;
          const fromPlaced: IPlacedChild | undefined = placed.get(edge.fromChild);
          const toPlaced: IPlacedChild | undefined = placed.get(edge.toChild);
          if (!fromPlaced && !toPlaced) continue;
          consumedEdges.add(edge);

          if (fromPlaced && toPlaced) {
            // A flexible cord or sheet can be fastened at multiple ports by fixed joins.
            if (
              edge.join.type === "fixed" &&
              atPort(edge.toChild.subtree, edge.toPort)?.limp.length
            ) {
              yieldFixedEdges.push(edge);
              continue;
            }
            issues.tell(
              "model.assembly",
              "conflict",
              edge.path,
              `Conflicting parent or structural loop at join "${edge.joinName}" between "${edge.fromChild.label}" and "${edge.toChild.label}".`,
              edge.joinName,
            );
            continue;
          }

          if (fromPlaced && !toPlaced) {
            // Forward structural edge: U -> V.
            // Reject mounting onto a moving link of V (unapproved reversal).
            if (edge.toPort.link !== edge.toChild.subtree.rootLink) {
              issues.tell(
                "model.assembly",
                "unsupported",
                [...edge.path, "to"],
                `Incoming join "${edge.joinName}" targets port "${edge.join.to.name}" on a moving link of "${edge.toChild.label}"; rebasing across a moving joint is not permitted.`,
                edge.join.to.name,
              );
              continue;
            }
            const sourceLink: string =
              fromPlaced.linkMap.get(edge.fromPort.link) ?? fromPlaced.mountLink;
            const sourcePortInLink: IAutoMovieTransform =
              edge.fromPort.link === edge.fromChild.subtree.rootLink
                ? compose(fromPlaced.rootToMount, edge.fromPort.frame)
                : edge.fromPort.frame;
            const invTargetPort: IAutoMovieTransform = invertFrame(edge.toPort.frame);

            if (edge.join.type === "fixed") {
              yieldFixedEdges.push(edge);
              const targetPlacement: IPlacedChild = {
                child: edge.toChild,
                mountLink: sourceLink,
                rootToMount: compose(sourcePortInLink, invTargetPort),
                linkMap: new Map(),
              };
              placed.set(edge.toChild, targetPlacement);
              registerChildLinks(edge.toChild, targetPlacement, tree, usedNames);
              enqueueChildEdges(edge.toChild, nextWave);
            } else {
              const axisSpec: IResolvedAxisSpec = edge.axisSpec!;
              const jointLinkId: string = allocateId(usedNames, edge.joinName);
              localJoinLinkIds.set(edge.joinName, jointLinkId);
              tree.links.set(jointLinkId, {
                parent: sourceLink,
                restInParent: sourcePortInLink,
                joint: {
                  id: jointLinkId,
                  kind: axisSpec.kind,
                  unit: axisSpec.unit,
                  range: axisSpec.range,
                  home: axisSpec.home,
                  ...(axisSpec.motion !== undefined ? { motion: axisSpec.motion } : {}),
                  drive: axisSpec.drive,
                  explicitDrive: axisSpec.explicitDrive,
                  path: edge.path,
                },
              });
              const targetPlacement: IPlacedChild = {
                child: edge.toChild,
                mountLink: jointLinkId,
                rootToMount: invTargetPort,
                linkMap: new Map(),
              };
              placed.set(edge.toChild, targetPlacement);
              registerChildLinks(edge.toChild, targetPlacement, tree, usedNames);
              enqueueChildEdges(edge.toChild, nextWave);
            }
          } else if (toPlaced && !fromPlaced) {
            // Reverse edge U -> V where V is already placed and U is not.
            // Automatic rebasing is allowed inside one permanently rigid group ONLY.
            if (
              edge.join.type !== "fixed" ||
              edge.fromPort.link !== edge.fromChild.subtree.rootLink
            ) {
              issues.tell(
                "model.assembly",
                "unsupported",
                edge.path,
                `Join "${edge.joinName}" requires reversing a moving joint to reach "${edge.fromChild.label}" from base "${assembly.base}".`,
                edge.joinName,
              );
              continue;
            }
            const targetLink: string =
              toPlaced.linkMap.get(edge.toPort.link) ?? toPlaced.mountLink;
            const targetPortInLink: IAutoMovieTransform =
              edge.toPort.link === edge.toChild.subtree.rootLink
                ? compose(toPlaced.rootToMount, edge.toPort.frame)
                : edge.toPort.frame;
            const invSourcePort: IAutoMovieTransform = invertFrame(edge.fromPort.frame);
            yieldFixedEdges.push(edge);
            const sourcePlacement: IPlacedChild = {
              child: edge.fromChild,
              mountLink: targetLink,
              rootToMount: compose(targetPortInLink, invSourcePort),
              linkMap: new Map(),
            };
            placed.set(edge.fromChild, sourcePlacement);
            registerChildLinks(edge.fromChild, sourcePlacement, tree, usedNames);
            enqueueChildEdges(edge.fromChild, nextWave);
          }
        }
        wave = nextWave;
      }

      // Place repeated copies with explicit copy.frame (and no structural join), or reject unconnected members.
      let preCopyLinkFrames: ReadonlyMap<string, IAutoMovieTransform> | undefined;
      const resolveAssemblyAim = (aim: IAutoMoviePartFrameAim): IAutoMovieVector3 => {
        if (typeof aim.to === "string" || !("use" in aim.to)) {
          throw new RangeError(
            `An assembly copy frame aim must use an IAutoMoviePartRef, not a plain port string or space path.`,
          );
        }
        const targetGroup = children.get(aim.to.use);
        const targetChild = targetGroup?.get(aim.to.key);
        const targetPlaced = targetChild ? placed.get(targetChild) : undefined;
        if (!targetChild || !targetPlaced) {
          throw new RangeError(
            `Aim target occurrence "${aim.to.use}" is not placed in this assembly.`,
          );
        }
        const targetPort = targetChild.subtree.ports.get(aim.to.name);
        if (!targetPort) {
          throw new RangeError(
            `Aim target "${targetChild.label}" exposes no port "${aim.to.name}".`,
          );
        }
        const targetLink: string =
          targetPlaced.linkMap.get(targetPort.link) ?? targetPlaced.mountLink;
        const portInLink: IAutoMovieTransform =
          targetPort.link === targetChild.subtree.rootLink
            ? compose(targetPlaced.rootToMount, targetPort.frame)
            : targetPort.frame;
        preCopyLinkFrames ??= computeLocalLinkFrames(tree);
        const linkRest: IAutoMovieTransform =
          preCopyLinkFrames.get(targetLink) ?? identity();
        return compose(linkRest, portInLink).translation;
      };
      let placedUnjoinedCopy: boolean = false;
      for (const child of allChildren) {
        if (placed.has(child)) continue;
        if (child.rawCopyFrame !== undefined && !joinedChildren.has(child)) {
          const copyFrame: IAutoMovieTransform | undefined = issues.attempt(
            "model.assembly",
            [...child.sourcePath, "frame"],
            (): IAutoMovieTransform =>
              partFrameToTransform(
                child.rawCopyFrame!,
                `copy "${child.copyKey ?? child.label}"`,
                resolveAssemblyAim,
              ),
          );
          if (!copyFrame) continue;
          const copyPlacement: IPlacedChild = {
            child,
            mountLink: tree.rootLink,
            rootToMount: copyFrame,
            linkMap: new Map(),
          };
          placed.set(child, copyPlacement);
          registerChildLinks(child, copyPlacement, tree, usedNames);
          placedUnjoinedCopy = true;
        } else {
          issues.tell(
            "model.assembly",
            "reference",
            child.sourcePath,
            `Unconnected member "${child.label}" cannot be reached from base "${assembly.base}".`,
            child.label,
          );
        }
      }

      // Resolve surface stops only after positioning the rigid siblings. A span can
      // depend on another span, but neither can supply its own stopping surface.
      if (allChildren.some((child) => child.subtree.finishSpan)) {
        const byLabel = new Map(allChildren.map((child) => [child.label, child]));
        const targets = new Map<IChildEntry, ReturnType<typeof prepareSpanTargets>>();
        const active = new Set<IChildEntry>();
        const frames = computeLocalLinkFrames(tree);
        function frameOf(child: IChildEntry, link: string): IAutoMovieTransform {
          const where = placed.get(child);
          if (!where) throw new RangeError("The stopping surface must be placed.");
          if (link === child.subtree.rootLink)
            return compose(frames.get(where.mountLink) ?? identity(), where.rootToMount);
          const frame = frames.get(where.linkMap.get(link)!);
          if (!frame) throw new RangeError("The stopping surface needs a placed link.");
          return frame;
        }
        function resolve(child: IChildEntry): void {
          const complete = child.subtree.finishSpan;
          if (!complete || !placed.has(child)) return;
          if (active.has(child)) throw new RangeError("Cyclic dependence between surface stops.");
          active.add(child);
          try {
            const local = prepareCompose(rigidFrame(invertFrame(frameOf(child, child.subtree.rootLink))));
            child.subtree = complete((name) => {
              // Prefer a literal label, including a slash in a copy key.
              let label: string = name;
              while (!byLabel.has(label) && label.includes("/")) label = label.slice(0, label.lastIndexOf("/"));
              const target = byLabel.get(label);
              if (!target) throw new RangeError("A surface stop needs a named sibling.");
              resolve(target);
              let read = targets.get(target);
              if (!read) {
                read = prepareSpanTargets(target.subtree.parts, occPath.length, (link) => frameOf(target, link));
                targets.set(target, read);
              }
              return read(name).map((solid) => ({ ...solid, transform: local(solid.transform) }));
            });
          } finally {
            active.delete(child);
          }
        }
        for (const child of allChildren) resolve(child);
      }

      // Resolve named-face density / keyed scatter courses after target sibling geometry is placed (#8832).
      if (pendingSurfaceCourses.length > 0) ++pathDepCounter;
      for (const pending of pendingSurfaceCourses) {
        const scatter = pending.boundCourse.scatter!;
        const scatterPath: readonly (string | number)[] = [
          ...pending.coursePath,
          "scatter",
        ];
        const targetGroup: Map<string | undefined, IChildEntry> | undefined =
          children.get(scatter.on);
        let targetChild: IChildEntry | undefined;
        if (targetGroup !== undefined) {
          if (targetGroup.size === 1) {
            targetChild = [...targetGroup.values()][0];
          } else {
            issues.tell(
              "model.assembly",
              targetGroup.size === 0 ? "reference" : "conflict",
              [...scatterPath, "on"],
              targetGroup.size === 0
                ? `Surface scatter target "${scatter.on}" has no active occurrence.`
                : `Surface scatter target "${scatter.on}" names a repeated occurrence with ${targetGroup.size} copies; select a single occurrence.`,
              scatter.on,
            );
            absentCourseUses.add(pending.useName);
            continue;
          }
        } else {
          targetChild = allChildren.find((entry) => entry.label === scatter.on);
          if (!targetChild) {
            issues.tell(
              "model.assembly",
              "reference",
              [...scatterPath, "on"],
              `Unknown surface scatter target "${scatter.on}".`,
              scatter.on,
            );
            absentCourseUses.add(pending.useName);
            continue;
          }
        }
        const targetPlaced: IPlacedChild | undefined = placed.get(targetChild);
        if (!targetPlaced) {
          issues.tell(
            "model.assembly",
            "reference",
            [...scatterPath, "on"],
            `Surface scatter target "${targetChild.label}" is not placed in this assembly.`,
            scatter.on,
          );
          absentCourseUses.add(pending.useName);
          continue;
        }
        let targetMountLink: string = targetPlaced.mountLink;
        const rootParts: readonly ISubtreePart[] = targetChild.subtree.parts.filter(
          (p) => p.link === targetChild.subtree.rootLink,
        );
        let triangles = extractPartFaceTriangles(
          rootParts,
          targetPlaced.rootToMount,
          scatter.face,
        );
        if (triangles.length === 0 && targetChild.subtree.links.size > 1) {
          for (const linkId of targetChild.subtree.links.keys()) {
            if (linkId === targetChild.subtree.rootLink) continue;
            const linkParts: readonly ISubtreePart[] = targetChild.subtree.parts.filter(
              (p) => p.link === linkId,
            );
            const candidate = extractPartFaceTriangles(
              linkParts,
              identity(),
              scatter.face,
            );
            if (candidate.length > 0) {
              triangles = candidate;
              targetMountLink =
                targetPlaced.linkMap.get(linkId) ?? targetPlaced.mountLink;
              break;
            }
          }
        }
        const scatterSeed: number =
          scatter.seed ??
          pending.rawUse.seed ??
          pending.rawUse.draw?.seed ??
          (pending.rawUse.part.type === "assembly" ? pending.rawUse.part.draw?.seed : undefined) ??
          enclosingSeed ??
          0;
        const scopeKey: string = `${occPath.join("/")}/${pending.useName}`;
        const expanded = expandPartCourse(
          pending.boundCourse,
          pending.coursePath,
          issues,
          { triangles, seed: scatterSeed, scopeKey },
        );
        if (!expanded || expanded.count === 0) {
          absentCourseUses.add(pending.useName);
          continue;
        }
        const ordinalName: string | undefined = pending.boundCourse.ordinal;
        let bindOrdinal: boolean = ordinalName !== undefined;
        if (ordinalName !== undefined && Object.hasOwn(values, ordinalName)) {
          issues.tell(
            "model.assembly",
            "duplicate",
            [...pending.coursePath, "ordinal"],
            `Course ordinal "${ordinalName}" duplicates an existing dimension in the draw.`,
            ordinalName,
          );
          bindOrdinal = false;
        }
        const firstOrdinal: number = pending.boundCourse.first ?? 0;
        placedUnjoinedCopy = true;
        for (let i: number = 0; i < expanded.count; ++i) {
          const key: string = expanded.keys[i]!;
          const label: string =
            pending.boundCourse.first === undefined
              ? `${pending.useName}[${key}]`
              : pending.useName + key;
          const childOccPath: readonly string[] = [...occPath, label];
          const copyValues: Readonly<Record<string, number>> = bindOrdinal
            ? { ...values, [ordinalName!]: firstOrdinal + i }
            : values;
          const copyUnits: Readonly<Record<string, string>> = bindOrdinal
            ? { ...units, [ordinalName!]: "" }
            : units;
          const sub: ISubtree = buildUse(
            input.resolveCopy?.(childOccPath) ?? pending.rawUse,
            childOccPath,
            pending.coursePath,
            detail,
            copyValues,
            copyUnits,
            issues,
            undefined,
            scatterSeed,
            choices,
          );
          const entry: IChildEntry = {
            useName: pending.useName,
            copyKey: key,
            label,
            sourcePath: pending.coursePath,
            subtree: sub,
            fromCourse: true,
            courseFrame: expanded.frames[i]!,
            ...(pending.useShare !== undefined ? { useShare: pending.useShare } : {}),
          };
          if (pending.boundCourse.first !== undefined) {
            if (numbered?.has(label) || allChildren.some((c) => c.label === label)) {
              issues.tell(
                "model.assembly",
                "duplicate",
                [...pending.coursePath, "first"],
                `Numbered occurrence "${label}" duplicates a sibling.`,
                label,
              );
              continue;
            }
            (numbered ??= new Map()).set(label, entry);
          }
          pending.byKey.set(key, entry);
          allChildren.push(entry);
          const placement: IPlacedChild = {
            child: entry,
            mountLink: targetMountLink,
            rootToMount: expanded.frames[i]!,
            linkMap: new Map(),
          };
          placed.set(entry, placement);
          registerChildLinks(entry, placement, tree, usedNames);
        }
      }

      // Trim bounded axis joint ranges to first point-to-plane contact stops from home.
      type StopLaws = Map<string, IAutoMovieGeometryPartCompiled.ILaw | undefined>;
      let coupledStops: { axis: string; apply: (laws: StopLaws) => void }[] | undefined;
      let stopLinkFrames: ReadonlyMap<string, IAutoMovieTransform> | undefined;
      for (const edge of edges) {
        if (
          edge.join.type === "fixed" ||
          edge.join.type === "ball" ||
          !edge.join.stops ||
          edge.join.stops.length === 0
        )
          continue;
        const jointLinkId: string | undefined = localJoinLinkIds.get(edge.joinName);
        const node: ILinkNode | undefined =
          jointLinkId !== undefined ? tree.links.get(jointLinkId) : undefined;
        if (!jointLinkId || !node?.joint) continue;
        if (node.joint.range === null) {
          issues.tell(
            "model.assembly",
            "unsupported",
            [...edge.path, "stops"],
            `Contact stops on join "${edge.joinName}" require a bounded range.`,
            edge.joinName,
          );
          continue;
        }
        stopLinkFrames ??= computeLocalLinkFrames(tree);
        const jointFrame: IAutoMovieTransform =
          stopLinkFrames.get(jointLinkId) ?? identity();
        const axisDir: IAutoMovieVector3 = rotateVector(jointFrame.rotation, {
          x: 0,
          y: 1,
          z: 0,
        });
        const isInSubtree = (linkId: string): boolean => {
          let cur: string | null | undefined = linkId;
          while (cur !== null && cur !== undefined) {
            if (cur === jointLinkId) return true;
            cur = tree.links.get(cur)?.parent;
          }
          return false;
        };
        const resolveStopPort = (
          ref: IAutoMoviePartRef,
          refPath: readonly (string | number)[],
        ): { readonly link: string; readonly frame: IAutoMovieTransform } | null => {
          const child: IChildEntry | null = resolveChild(ref, refPath);
          if (!child) return null;
          const childPlaced: IPlacedChild | undefined = placed.get(child);
          if (!childPlaced) {
            issues.tell(
              "model.assembly",
              "reference",
              refPath,
              `Stop target "${child.label}" is not placed in this assembly.`,
              child.label,
            );
            return null;
          }
          const port: ISubtreePort | undefined = child.subtree.ports.get(ref.name);
          if (!port) {
            issues.tell(
              "model.assembly",
              "reference",
              [...refPath, "name"],
              `Child "${child.label}" exposes no port "${ref.name}".`,
              ref.name,
            );
            return null;
          }
          const link: string =
            childPlaced.linkMap.get(port.link) ?? childPlaced.mountLink;
          const frameInLink: IAutoMovieTransform =
            port.link === child.subtree.rootLink
              ? compose(childPlaced.rootToMount, port.frame)
              : port.frame;
          return {
            link,
            frame: compose(stopLinkFrames!.get(link) ?? identity(), frameInLink),
          };
        };

        let [low, high] = node.joint.range;
        const home: number = node.joint.home;
        for (const [stopIdx, stop] of edge.join.stops.entries()) {
          const stopPath: readonly (string | number)[] = [
            ...edge.path,
            "stops",
            stopIdx,
          ];
          if (
            absentCourseUses.has(stop.point.use) ||
            absentCourseUses.has(stop.plane.use)
          )
            continue;
          const pointTarget = resolveStopPort(stop.point, [...stopPath, "point"]);
          const planeTarget = resolveStopPort(stop.plane, [...stopPath, "plane"]);
          if (!pointTarget || !planeTarget) continue;
          if (!isInSubtree(pointTarget.link)) {
            issues.tell(
              "model.assembly",
              "unsupported",
              [...stopPath, "point"],
              `Stop point "${stop.point.name}" on join "${edge.joinName}" must move with the target of this joint.`,
              stop.point.name,
            );
            continue;
          }
          if (isInSubtree(planeTarget.link)) {
            issues.tell(
              "model.assembly",
              "unsupported",
              [...stopPath, "plane"],
              `Stop plane "${stop.plane.name}" on join "${edge.joinName}" must lie outside the moving subtree.`,
              stop.plane.name,
            );
            continue;
          }
          const pointPos: IAutoMovieVector3 = pointTarget.frame.translation;
          const planeFrame: IAutoMovieTransform = planeTarget.frame;
          if (stop.coupled && pointTarget.link !== jointLinkId) {
            // Resolve names and measured laws before moving any follower.
            (coupledStops ??= []).push({ axis: jointLinkId, apply: (laws) => {
              const link: ILinkNode = tree.links.get(jointLinkId)!;
              const joint: IPartJointInfo = link.joint!;
              const chain: IStopAxis[] = [];
              for (let id: string = pointTarget.link; ; id = tree.links.get(id)!.parent!) {
                const step: IPartJointInfo | undefined = tree.links.get(id)!.joint;
                if (step && step.kind !== "ball" && (id === jointLinkId || laws.has(id))) {
                  const pivot: IAutoMovieTransform = stopLinkFrames!.get(id)!;
                  chain.push({
                    id, origin: pivot.translation, turns: step.kind === "hinge", home: step.home,
                    direction: rotateVector(pivot.rotation, { x: 0, y: 1, z: 0 }),
                  });
                }
                if (id === jointLinkId) break;
              }
              const range: [number, number] = [...joint.range!];
              for (const way of [1, -1] as const) {
                const side: number = way > 0 ? 1 : 0;
                const extent: number = way * (range[side]! - home);
                if (extent === 0) continue;
                const hit = issues.attempt("model.assembly", stopPath, () =>
                  coupledStop(pointPos, planeFrame, chain, laws, way, extent, (id) =>
                    tree.links.get(id)?.joint?.home ?? tree.channels.get(id)?.rest ?? 0));
                if (hit === undefined) return;
                if (hit !== null && hit < extent) range[side] = home + way * hit;
              }
              tree.links.set(jointLinkId, { ...link, joint: { ...joint, range } });
              for (const [name, control] of tree.controls)
                if (control.target === jointLinkId) tree.controls.set(name, { ...control, range });
            } });
            continue;
          }
          // A direction without contact keeps its stated limit.
          for (const way of [1, -1] as const) {
            const extent: number = way > 0 ? high - home : home - low;
            if (extent <= 0) continue;
            const hit = issues.attempt("model.assembly", stopPath, () =>
              firstPlaneContact(pointPos, planeFrame, [{
                id: jointLinkId,
                origin: jointFrame.translation,
                direction: axisDir,
                turns: node.joint!.kind === "hinge",
                home,
                start: 0,
                rate: way,
              }], extent));
            if (hit === undefined || hit === null) continue;
            if (way > 0) high = home + hit;
            else low = home - hit;
          }
        }
        tree.links.set(jointLinkId, {
          ...node,
          joint: { ...node.joint, range: [low, high] },
        });
      }

      // Register local rig channels declared on this assembly.
      const localChannelIds: Map<string, string> = new Map();
      // The numbers of the rig may name quantities. Each row is read with `bindRow` where it
      // is used, so one that cannot be read leaves the others.
      const rig = (matching && declaredRig?.symmetries ? {
        ...declaredRig,
        symmetries: declaredRig.symmetries.map((row, index) => {
          if (!row.sameParts) return row;
          const { sameParts: [left, right], enabled: _enabled, ...map } = row;
          return matching?.has(index) && children.get(left)?.size && children.get(right)?.size
            ? map : { ...map, enabled: 0 };
        }),
      } : declaredRig) as IAutoMovieModelRig | undefined;
      const bindRow = <Row>(row: Row): Row =>
        bindPartPayload<Row>(
          row as IAutoMovieModelDeclaration.IBind<Row, string>,
          values,
          units,
        );
      // A channel can drive a bend before child controls have been merged.
      let channelsBound: boolean = false;
      function bindChannels(): void {
        if (channelsBound) return;
        channelsBound = true;
        for (const [index, stated] of (rig?.channels ?? []).entries()) {
          const chPath: readonly (string | number)[] = [
            ...sourcePath,
            "rig",
            "channels",
            index,
          ];
          if (!stated.id || localChannelIds.has(stated.id)) {
            issues.tell(
              "model.assembly",
              "duplicate",
              [...chPath, "id"],
              `Duplicate or empty rig channel id "${stated.id}".`,
              stated.id,
            );
            continue;
          }
          const ch: IAutoMovieRigChannel | undefined = issues.attempt(
            "model.bind",
            chPath,
            () => bindRow(stated),
          );
          if (!ch) continue;
          const internalId: string = allocateId(usedNames, ch.id);
          localChannelIds.set(ch.id, internalId);
          tree.channels.set(internalId, {
            id: internalId,
            unit: ch.unit,
            range: ch.range ? [ch.range.least, ch.range.most] : null,
            rest: ch.rest,
            ...(ch.speed !== undefined ? { speed: ch.speed } : {}),
            ...(ch.tolerance !== undefined ? { tolerance: ch.tolerance } : {}),
          });
        }
      }

      // Both supported spans and free ends attach their sites to the cut links.
      const bentChildren: Map<
        IChildEntry,
        {
          readonly lowered: ReturnType<typeof bendPartFree>;
          readonly bendPath: readonly (string | number)[];
        }
      > = new Map();
      let addedBendLinks: boolean = false;
      if (assembly.bends !== undefined && assembly.bends.length > 0) {
        const bendSuffix = (partKey: string): string => {
          const slash: number = partKey.lastIndexOf("/");
          return slash >= 0 && slash + 1 < partKey.length
            ? partKey.slice(slash + 1)
            : partKey;
        };
        const suffixCounts: Map<string, number> = new Map();
        for (const bend of assembly.bends) {
          const suf: string = bendSuffix(bend.part);
          suffixCounts.set(suf, (suffixCounts.get(suf) ?? 0) + 1);
        }
        const seenBends = new Set<string>();
        const carried = new Set<IChildEntry>();
        const bendParts = new Set(assembly.bends.map(({ part }) => part));
        const bendableShapes: ReadonlySet<IAutoMoviePartLeaf.Shape["type"]> = new Set([
          "tube",
          "oval",
          "box",
          "cylinder",
          "strut",
          "bar",
        ]);
        for (const [bendIndex, bend] of assembly.bends.entries()) {
          const bendPath: readonly (string | number)[] = [
            ...sourcePath,
            "bends",
            bendIndex,
          ];
          if (!bend.part) {
            issues.tell(
              "model.assembly",
              "range",
              [...bendPath, "part"],
              "Bend part key cannot be empty.",
              bend.part,
            );
            continue;
          }
          if (seenBends.has(bend.part)) {
            issues.tell(
              "model.assembly",
              "duplicate",
              [...bendPath, "part"],
              `Leaf "${bend.part}" may appear at most once in assembly bends.`,
              bend.part,
            );
            continue;
          }
          seenBends.add(bend.part);

          const group: Map<string | undefined, IChildEntry> | undefined =
            children.get(bend.part);
          if (!group || group.size === 0) {
            issues.tell(
              "model.assembly",
              "reference",
              [...bendPath, "part"],
              `Unknown child occurrence "${bend.part}" in assembly bends.`,
              bend.part,
            );
            continue;
          }
          const singleChild: IChildEntry | undefined =
            group.size === 1 ? group.get(undefined) : undefined;
          if (!singleChild) {
            issues.tell(
              "model.assembly",
              "unsupported",
              [...bendPath, "part"],
              `Bend part "${bend.part}" must name one unrepeated solid leaf.`,
              bend.part,
            );
            continue;
          }
          const childPlaced: IPlacedChild | undefined = placed.get(singleChild);
          if (!childPlaced) continue;

          const meta: ISubtreeLeafMeta | undefined = singleChild.subtree.leafMeta;
          const freeCourse: boolean = bend.form === "free" && (
            meta?.shape.type === "path" ||
            (meta?.shape.type === "loft" && !meta.shape.inner && !meta.shape.holes?.length)
          );
          if (
            !meta ||
            meta.drawnOnly ||
            meta.hasYield ||
            meta.hasForm ||
            !meta.cells.length ||
            singleChild.subtree.parts.length !== meta.cells.length ||
            singleChild.subtree.links.size !== 1 ||
            (!freeCourse && (meta.cells.length !== 1 || !bendableShapes.has(meta.shape.type)))
          ) {
            issues.tell(
              "model.assembly",
              "unsupported",
              [...bendPath, "part"],
              `Bend part "${bend.part}" needs a straight solid leaf or a free bend on a path or solid loft, without yields or morph form.`,
              bend.part,
            );
            continue;
          }
          if (meta.shape.type === "box") {
            const dims: number[] = [
              meta.shape.width,
              meta.shape.height,
              meta.shape.depth,
            ].sort((a, b) => b - a);
            if (dims[0]! - dims[1]! <= weldDistance(dims[0]!)) {
              issues.tell(
                "model.assembly",
                "range",
                [...bendPath, "part"],
                `Bending box "${bend.part}" requires a unique longest side.`,
                bend.part,
              );
              continue;
            }
          } else if (meta.shape.type === "tube" && meta.shape.arc !== undefined) {
            issues.tell(
              "model.assembly",
              "unsupported",
              [...bendPath, "part"],
              `Bending tube "${bend.part}" must span a full cross-section without an arc cut.`,
              bend.part,
            );
            continue;
          }

          let lowered: ReturnType<typeof bendPartFree> | undefined;
          let free: IAutoMoviePartAssembly.IFreeBend.ISpec | undefined;
          if (bend.form === "free") {
            free = issues.attempt("model.bind", [...bendPath, "bend"], () =>
              bindPartPayload<IAutoMoviePartAssembly.IFreeBend.ISpec>(
                bend.bend, values, units, {}, undefined, {
                  fields: { ...MODEL_BEND_FIELD.fields, links: { number: "" } },
                },
              ),
            );
            if (!free) continue;
            const drawing = singleChild.subtree.occurrences[0]?.drawingForm;
            if (drawing && drawing.type !== "finish")
              issues.tell("model.drawing", "unsupported", [...singleChild.sourcePath, "drawing"],
                "A bent leaf needs a finish that can follow each link.", drawing.type);
            const leader = free.by?.coordinate;
            if (leader && !localJoinLinkIds.has(leader.of)) bindChannels();
            const id = leader && (localJoinLinkIds.get(leader.of) ?? localChannelIds.get(leader.of));
            if (leader && !id) {
              issues.tell("model.assembly", "reference", [...bendPath, "bend", "by", "coordinate", "of"],
                "A bend driver must name a local joint or rig channel.", leader.of);
              continue;
            }
            const resolved = free.by && id
              ? { ...free, by: { ...free.by, coordinate: { ...free.by.coordinate, of: id } } }
              : free;
            lowered = issues.attempt("model.assembly", bendPath, () =>
              bendPartFree({
                bend: resolved,
                part: bend.part,
                cells: meta.cells,
                shape: meta.shape,
                drawing: drawing ?? null,
                rootToMount: childPlaced.rootToMount,
                mountLink: childPlaced.mountLink,
                allocateId: (preferred) => allocateId(usedNames, preferred),
                moments: !rigOnly,
              }),
            );
          } else {
            const slideLinkId: string | undefined = localJoinLinkIds.get(bend.by);
            const slideNode: ILinkNode | undefined =
              slideLinkId !== undefined ? tree.links.get(slideLinkId) : undefined;
            if (!slideLinkId || !slideNode?.joint) {
              issues.tell(
                "model.assembly",
                "reference",
                [...bendPath, "by"],
                `Assembly has no local slide join "${bend.by}" for bend "${bend.part}".`,
                bend.by,
              );
              continue;
            }
            if (slideNode.joint.kind !== "slide" || slideNode.joint.range === null) {
              issues.tell(
                "model.assembly",
                "unsupported",
                [...bendPath, "by"],
                `Bend driver "${bend.by}" must be a bounded local slide join.`,
                bend.by,
              );
              continue;
            }
            if (childPlaced.mountLink !== slideLinkId) {
              issues.tell(
                "model.assembly",
                "unsupported",
                [...bendPath, "by"],
                `Bending leaf "${bend.part}" must be carried by slide "${bend.by}" directly or through fixed joins.`,
                bend.by,
              );
              continue;
            }

            const suf: string = bendSuffix(bend.part);
            const prefix: string =
              (suffixCounts.get(suf) ?? 0) > 1 ? bend.part : suf;
            lowered = issues.attempt("model.assembly", bendPath, () =>
              bendPartSpan({
                form: bend.form,
                prefix,
                cell: meta.cells[0]!,
                shapeType: meta.shape.type,
                rootToMount: childPlaced.rootToMount,
                slideLinkId,
                slideRange: slideNode.joint!.range!,
                slideHome: slideNode.joint!.home,
                allocateId: (preferred: string): string =>
                  allocateId(usedNames, preferred),
              }),
            );
          }
          if (!lowered) continue;

          const keys: string[] = [];
          for (const seg of lowered.segments) {
            if (!seg.hingeRange) continue;
            const drive = seg.coupling ? "follower" : "independent";
            tree.links.set(seg.linkId, {
              parent: seg.parent,
              restInParent: seg.restInParent,
              joint: {
                id: seg.linkId,
                kind: "hinge",
                unit: "deg",
                range: seg.hingeRange,
                home: 0,
                drive,
                explicitDrive: drive,
                path: bendPath,
              },
            });
            if (seg.coupling) tree.couplings.push({ row: seg.coupling, path: bendPath });
            if (seg.controlName && free) {
              const name = seg.controlName;
              if (localJoinLinkIds.has(name) || Object.hasOwn(assembly.controls ?? {}, name)) {
                issues.tell("model.assembly", "duplicate", bendPath, "Duplicate bend control.", name);
                continue;
              }
              localJoinLinkIds.set(name, seg.linkId);
              publishedChainControls.push({ controlName: name, joinName: name, path: bendPath });
              keys.push(name.slice(free.id.length));
            }
          }
          if (free && keys.length) {
            tree.courseKeys = {
              ...tree.courseKeys,
              controls: { ...tree.courseKeys?.controls, [free.id]: keys },
            };
          }
          if (free?.carries) {
            const toLeaf = invertFrame(childPlaced.rootToMount);
            for (const [i, name] of free.carries.entries()) {
              const path = [...bendPath, "bend", "carries", i];
              const child = children.get(name)?.get(undefined);
              const sibling = child && placed.get(child);
              if (!child || !sibling) {
                issues.tell("model.assembly", "reference", path,
                  "A carried part must name one unrepeated sibling.", name);
                continue;
              }
              if (carried.has(child) || bendParts.has(name) || child.subtree.links.size !== 1 ||
                  sibling.mountLink !== childPlaced.mountLink || name === assembly.base) {
                issues.tell("model.assembly", "conflict", path,
                  "Only a rigid sibling fixed to the same mount can follow one bending leaf.", name);
                continue;
              }
              // Choose a link by the sibling's centre, keeping its mounting frame intact.
              const frame: IAutoMovieTransform = compose(toLeaf, sibling.rootToMount);
              let center: IAutoMovieVector3 | undefined;
              if (child.subtree.parts.length) {
                const { min, max } = restExtent(child.subtree.parts.map((piece) => ({
                  geometry: piece.geometry,
                  transform: compose(sibling.rootToMount, piece.frameInLink),
                })));
                center = preparePoint(rigidFrame(toLeaf))({
                  x: min.x / 2 + max.x / 2,
                  y: min.y / 2 + max.y / 2,
                  z: min.z / 2 + max.z / 2,
                });
              }
              const attached = lowered.reattach(frame, center);
              sibling.linkMap.set(child.subtree.rootLink, attached.link);
              placed.set(child, {
                ...sibling, mountLink: attached.link, rootToMount: attached.frame,
              });
              carried.add(child);
            }
          }
          addedBendLinks = true;
          bentChildren.set(singleChild, { lowered, bendPath });
        }
      }

      // Merge placed child subtrees into this assembly's subtree.
      // The named rows of a child are placed here when a statement of this assembly names one.
      const childPortMaps: Map<IChildEntry, ReturnType<typeof prepareScopedRows<ISubtreePort>>> = new Map();
      const childControlMaps: Map<IChildEntry, ReturnType<typeof prepareScopedRows<ISubtreeControl>>> = new Map();
      const childSiteMaps: Map<IChildEntry, ReturnType<typeof prepareScopedRows<ISubtreeSite>>> = new Map();
      const childBandMaps: Map<IChildEntry, ReturnType<typeof prepareScopedRows<ISubtreeBand>>> = new Map();
      const childBoundaryMaps: Map<IChildEntry, ReturnType<typeof prepareScopedRows<ISubtreeBoundary>>> = new Map();
      const childFragmentMaps: Map<IChildEntry, Map<string, readonly string[]>> = new Map();
      const childPartIds: Map<IChildEntry, Map<string, string>> = new Map();
      /** The parts of the model that each name is drawn as, gathered when a statement asks. */
      const childParts: Map<string, string[]> = new Map();
      /** The parts of each child drawn under a use, all its copies together and each as `use[key]`. */
      const useParts: Map<string, ReadonlyMap<string, string>[]> = new Map();
      const partsNamed = (name: string): string[] => {
        let list: string[] | undefined = childParts.get(name);
        if (list === undefined) {
          list = [];
          for (const drawn of useParts.get(name) ?? []) for (const id of drawn.values()) list.push(id);
          childParts.set(name, list);
        }
        return list;
      };
      let cachedLocalLinkFrames: ReadonlyMap<string, IAutoMovieTransform> | undefined =
        !placedUnjoinedCopy && !addedBendLinks && preCopyLinkFrames !== undefined
          ? preCopyLinkFrames
          : undefined;
      const getLocalLinkFrames = (): ReadonlyMap<string, IAutoMovieTransform> =>
        (cachedLocalLinkFrames ??= computeLocalLinkFrames(tree));

      // Sort placed children deterministically by label so merged tables are independent of authoring order.
      const orderedPlaced: readonly IPlacedChild[] = [...placed.values()].sort(
        (a: IPlacedChild, b: IPlacedChild): number =>
          compareCodeUnits(a.child.label, b.child.label),
      );

      let charges: {
        readonly source: readonly string[];
        readonly path: readonly (string | number)[];
        readonly target: IPendingAllocated;
      }[] | undefined;
      for (const placedChild of orderedPlaced) {
        const sub: ISubtree = placedChild.child.subtree;
        if (sub.partLaws) for (const scope of sub.partLaws) (tree.partLaws ??= []).push(scope);
        const mapLink = (childLink: string): string =>
          placedChild.linkMap.get(childLink) ?? placedChild.mountLink;
        const mapFrame = (
          childLink: string,
          localFrame: IAutoMovieTransform,
        ): IAutoMovieTransform => {
          if (childLink !== sub.rootLink) return localFrame;
          const composed: IAutoMovieTransform = compose(
            placedChild.rootToMount,
            localFrame,
          );
          const ps = placedChild.rootToMount.scale;
          if (ps.x === 1 && ps.y === 1 && ps.z === 1) return composed;
          return {
            ...composed,
            scale: {
              x: ps.x * composed.scale.x,
              y: ps.y * composed.scale.y,
              z: ps.z * composed.scale.z,
            },
          };
        };

        // Scope child materials driven by material outputs so sibling copies remain independent.
        let materialIdMap: Map<string, string> | undefined;
        if (sub.outputs.length > 0) {
          const drivenMaterialIds: Set<string> = new Set();
          for (const out of sub.outputs) {
            if (out.to.type === "material") drivenMaterialIds.add(out.to.material);
          }
          if (drivenMaterialIds.size > 0) {
            materialIdMap = new Map();
            for (const matId of drivenMaterialIds) {
              materialIdMap.set(
                matId,
                allocateId(usedNames, `${placedChild.child.label}:${matId}`),
              );
            }
          }
        }

        const bent = bentChildren.get(placedChild.child);
        let lazyRootMount: ReturnType<typeof prepareCompose> | undefined;
        const getRootMount = (): ReturnType<typeof prepareCompose> =>
          (lazyRootMount ??= prepareCompose({
            position: placedChild.rootToMount.translation,
            rotation: placedChild.rootToMount.rotation,
          }));
        let partIdMap: Map<string, string>;
        const targeted: number[] = [];
        if (bent) {
          partIdMap = new Map();
          const origPart = sub.parts[0]!;
          const mappedMaterial: string | null =
            origPart.material !== null
              ? (materialIdMap?.get(origPart.material) ?? origPart.material)
              : null;
          for (const [segIdx, seg] of bent.lowered.segments.entries()) {
            if (segIdx === 0) partIdMap.set(origPart.id, seg.partId);
            else partIdMap.set(`${origPart.id}#bend#${segIdx}`, seg.partId);
            const segSolids: IAutoMoviePhysicalShape[] = seg.form.solid
              ? [
                  {
                    ...seg.form.solid,
                    id: seg.partId,
                    material: origPart.surface ?? "",
                    transform: {
                      position: seg.frameInLink.translation,
                      rotation: seg.frameInLink.rotation,
                    },
                  },
                ]
              : [];
            tree.parts.push({
              id: seg.partId,
              name: seg.partId,
              link: seg.linkId,
              frameInLink: seg.frameInLink,
              geometry: seg.form.geometry,
              material: mappedMaterial,
              surface: origPart.surface,
              cell: seg.form.cell ?? null,
              solids: segSolids,
              drawnOnly: false,
              ...(origPart.weightless ? { weightless: true } : {}),
              occurrence: origPart.occurrence,
              featureIndex: segIdx,
              ...(bent.lowered.segments.length > 1 ? { feature: segIdx } :
                origPart.feature === undefined ? {} : { feature: origPart.feature }),
              sourcePath: origPart.sourcePath,
            });
          }
        } else {
          const deferred = !materialized && orderedPlaced.length === 1 && !materialIdMap &&
            mapLink(sub.rootLink) === tree.rootLink
            ? partRows.defer(tree, sub, placedChild.child.label, placedChild.rootToMount, usedNames)
            : undefined;
          partIdMap = deferred ?? copyChildPartRows(sub.parts, {
            label: placedChild.child.label,
            rootLink: sub.rootLink,
            usedNames,
            materialIdMap,
            targeted,
            target: tree.parts,
            mapLink,
            mapFrame,
            getRootMount,
          });
        }
        childPartIds.set(placedChild.child, partIdMap);
        if (sub.absentCourse) tree.absentCourse = true;
        if (sub.fragments && sub.fragments.size > 0) {
          const fMap: Map<string, readonly string[]> = new Map();
          for (const [fragId, fragParts] of sub.fragments) {
            fMap.set(
              fragId,
              fragParts.map((pid) => partIdMap.get(pid) ?? pid),
            );
          }
          childFragmentMaps.set(placedChild.child, fMap);
        }
        const bodyIds = sub.bodyGroups && new Map<string, string>();
        if (sub.bodyGroups && bodyIds)
          for (const group of sub.bodyGroups) {
            const id = allocateId(usedNames, `${placedChild.child.label}:${group.id}`);
            bodyIds.set(group.id, id);
            const root = group.link === sub.rootLink;
            (tree.bodyGroups ??= []).push({
              id, link: mapLink(group.link),
              solids: group.solids.map((shape) => ({
                ...shape,
                id: group.solids.length === 1 ? id : allocateId(usedNames, `${id}#s`),
                transform: root ? getRootMount()(shape.transform) : shape.transform,
              })),
            });
          }
        if (sub.looseParts)
          for (const id of sub.looseParts) (tree.looseParts ??= []).push(partIdMap.get(id)!);

        let holdIdMap: Map<string, string> | undefined;
        if (sub.yieldHolds.size > 0) {
          holdIdMap = new Map();
          for (const [holdId, hold] of sub.yieldHolds) {
            const newHoldId: string = allocateId(usedNames, `${placedChild.child.label}:${holdId}`);
            holdIdMap.set(holdId, newHoldId);
            tree.yieldHolds.set(newHoldId, {
              ...(hold.surface && { surface: hold.surface }),
              link: mapLink(hold.link),
              frame: mapFrame(hold.link, hold.frame),
              ...(hold.carrierPart !== undefined
                ? { carrierPart: partIdMap.get(hold.carrierPart) ?? hold.carrierPart }
                : {}),
              occurrence: hold.occurrence,
            });
          }
        }
        for (const [partId, give] of sub.yields) {
          const newPartId: string = partIdMap.get(partId) ?? partId;
          if (give.type === "squeeze") {
            tree.yields.set(newPartId, give);
          } else {
            const held: string[] = give.held.map((id) => holdIdMap?.get(id) ?? id);
            const carries: string[] | undefined = give.carries?.map(
              (id) => partIdMap.get(id) ?? id,
            );
            tree.yields.set(newPartId, {
              ...give,
              held,
              ...(carries !== undefined ? { carries } : {}),
            });
          }
        }

        let lazyRootPoint: ReturnType<typeof preparePoint> | undefined;
        const getRootPoint = (): ReturnType<typeof preparePoint> =>
          (lazyRootPoint ??= preparePoint({
            position: placedChild.rootToMount.translation,
            rotation: placedChild.rootToMount.rotation,
          }));
        if (!rigOnly) {
        const firstPending = tree.pendingAllocated.length;
        if (bent) {
          const segs = bent.lowered.segments;
          const segCount: number = segs.length;
          const totalVolume = segs.reduce((sum, seg) => sum + seg.form.volume, 0);
          const fractions = segs.map((seg) => seg.form.volume / totalVolume);
          const segComs = segs.map((seg) =>
            preparePoint({
              position: seg.frameInLink.translation,
              rotation: seg.frameInLink.rotation,
            })(seg.form.centroid),
          );
          const segInertiaRots = segs.map((seg) =>
            multiply(seg.frameInLink.rotation, seg.form.inertiaRotation),
          );
          // One mass per cut segment, even when the leaf had several loft cells.
          if (sub.massItems.length) {
            const mass: number = sub.massItems.reduce((sum, item) => sum + item.mass, 0);
            for (let si: number = 0; si < segCount; ++si) {
              const seg = segs[si]!;
              const segMass = mass * fractions[si]!;
              tree.massItems.push({
                partId: seg.partId,
                link: seg.linkId,
                mass: segMass,
                localCom: segComs[si]!,
                inertia: scale(seg.form.unit, segMass),
                localInertiaRotation: segInertiaRots[si]!,
                path: sub.massItems[0]!.path,
              });
            }
          }
          const emitBentPending = (
            share: number | null,
            volume: number,
            path: readonly (string | number)[],
          ): void => {
            tree.pendingAllocated.push({
              share,
              volume,
              use: placedChild.child.useName,
              path,
              cells: segs.map((seg, si) => ({
                partId: seg.partId,
                link: seg.linkId,
                volumeFraction: fractions[si]!,
                localCom: segComs[si]!,
                unitInertia: seg.form.unit,
                localInertiaRotation: segInertiaRots[si]!,
              })),
            });
          };
          if (placedChild.child.useShare !== undefined) {
            if (sub.pendingAllocated.length === 0) {
              issues.tell(
                "model.mass",
                "conflict",
                [...placedChild.child.sourcePath, "share"],
                `Occurrence "${placedChild.child.label}" states a parent share, but has no open allocated leaves.`,
                placedChild.child.useShare,
              );
            } else {
              const groupVolume: number = sub.pendingAllocated.reduce(
                (sum, pend) => sum + pend.volume,
                0,
              );
              emitBentPending(
                placedChild.child.useShare,
                groupVolume,
                [...placedChild.child.sourcePath, "share"],
              );
            }
          } else {
            for (const pend of sub.pendingAllocated) {
              emitBentPending(pend.share, pend.volume, pend.path);
            }
          }
        } else {
          for (const m of sub.massItems) {
            const newPartId: string = partIdMap.get(m.partId) ?? bodyIds?.get(m.partId) ??
              allocateId(usedNames, `${placedChild.child.label}:${m.partId}`);
            const isRoot: boolean = m.link === sub.rootLink;
            tree.massItems.push({
              ...m,
              partId: newPartId,
              link: mapLink(m.link),
              localCom: isRoot ? getRootPoint()(m.localCom) : m.localCom,
              localInertiaRotation: isRoot
                ? multiply(placedChild.rootToMount.rotation, m.localInertiaRotation)
                : m.localInertiaRotation,
            });
          }

          if (placedChild.child.useShare !== undefined) {
            if (sub.pendingAllocated.length === 0) {
              issues.tell(
                "model.mass",
                "conflict",
                [...placedChild.child.sourcePath, "share"],
                `Occurrence "${placedChild.child.label}" states a parent share, but has no open allocated leaves.`,
                placedChild.child.useShare,
              );
            } else {
              // Normalize open child assembly's active siblings locally once (#8822) so scaling
              // inner shares leaves the parent's sibling allocation and lever balance invariant.
              const localWeights: readonly number[] = divideAllocated(
                sub.pendingAllocated,
                1,
              );
              let groupVolume: number = 0;
              const groupCells: IPendingAllocated["cells"][number][] = [];
              for (let pi: number = 0; pi < sub.pendingAllocated.length; ++pi) {
                const pend = sub.pendingAllocated[pi]!;
                const weight: number = localWeights[pi]!;
                groupVolume += pend.volume;
                for (const cell of pend.cells) {
                  const isRoot: boolean = cell.link === sub.rootLink;
                  groupCells.push({
                    ...cell,
                    partId: partIdMap.get(cell.partId) ?? cell.partId,
                    link: mapLink(cell.link),
                    volumeFraction: weight * cell.volumeFraction,
                    localCom: isRoot ? getRootPoint()(cell.localCom) : cell.localCom,
                    localInertiaRotation: isRoot
                      ? multiply(placedChild.rootToMount.rotation, cell.localInertiaRotation)
                      : cell.localInertiaRotation,
                  });
                }
              }
              tree.pendingAllocated.push({
                share: placedChild.child.useShare,
                volume: groupVolume,
                use: placedChild.child.useName,
                path: [...placedChild.child.sourcePath, "share"],
                cells: groupCells,
              });
            }
          } else {
            for (const pend of sub.pendingAllocated) {
              tree.pendingAllocated.push({
                ...pend,
                use: placedChild.child.useName,
                cells: pend.cells.map((cell) => {
                  const isRoot: boolean = cell.link === sub.rootLink;
                  return {
                    ...cell,
                    partId: partIdMap.get(cell.partId) ?? cell.partId,
                    link: mapLink(cell.link),
                    localCom: isRoot ? getRootPoint()(cell.localCom) : cell.localCom,
                    localInertiaRotation: isRoot
                      ? multiply(placedChild.rootToMount.rotation, cell.localInertiaRotation)
                      : cell.localInertiaRotation,
                  };
                }),
              });
            }
          }
        }
        const use = assembly.uses[placedChild.child.useName]!;
        if (use.densityFrom !== undefined) {
          const path = [...authoredUsePath(sourcePath), "part", "uses", placedChild.child.useName, "densityFrom"];
          const target = tree.pendingAllocated[firstPending];
          // A failed relation cannot silently become a share of the remainder.
          tree.pendingAllocated.length = firstPending;
          if (use.share !== undefined || sub.pendingAllocated.length !== 1 ||
              !sub.pendingAllocated[0]!.plain || !target ||
              sub.occurrences.length !== 1 || sub.occurrences[0]!.path.length !== occPath.length + 1)
            issues.tell("model.mass", "conflict", path,
              "A density reference requires a direct allocated leaf without a share or relative density.");
          else (charges ??= []).push({ source: use.densityFrom, path, target });
        }
        }
        if (sub.drawingGroups && sub.drawingGroups.length > 0) {
          tree.drawingGroups ??= [];
          const target = tree.drawingGroups;
          for (const grp of sub.drawingGroups) {
            target.push({
              ...grp,
              partId: partIdMap.get(grp.partId) ?? grp.partId,
              material: grp.material === null ? null : materialIdMap?.get(grp.material) ?? grp.material,
            });
          }
        }

        let channelMap: Map<string, string> | undefined;
        if (sub.channels.size > 0) {
          channelMap = new Map();
          for (const [chId, ch] of sub.channels) {
            const newChId: string = allocateId(
              usedNames,
              `${placedChild.child.label}:${chId}`,
            );
            channelMap.set(chId, newChId);
            tree.channels.set(newChId, { ...ch, id: newChId });
          }
        }
        // Targets and their drivers must receive the same occurrence name, including collisions.
        for (const index of targeted) {
          const part = tree.parts[index]!;
          if (part.geometry.type !== "mesh") continue;
          const mesh = part.geometry.mesh;
          const targets = mesh.targets!.map((target) => ({
            ...target, name: channelMap?.get(target.name) ?? target.name,
          }));
          tree.parts[index] = { ...part, geometry: { type: "mesh", mesh: { ...mesh, targets } } };
        }

        const { useName, label } = placedChild.child;
        for (const name of label === useName || children.has(label) ? [useName] : [useName, label]) {
          let drawn: ReadonlyMap<string, string>[] | undefined = useParts.get(name);
          if (!drawn) useParts.set(name, (drawn = []));
          drawn.push(partIdMap);
        }

        // Give the statements of the child for its rig the names and the frames that they have here.
        let rigNames: Map<string, string> | undefined;
        if (sub.keyedSites.size > 0 || sub.stated.length > 0 || sub.couplings.length > 0) {
          rigNames = new Map<string, string>();
          for (const [k, v] of partIdMap) rigNames.set(k, v);
          for (const [k, v] of placedChild.linkMap) rigNames.set(k, v);
          if (channelMap) for (const [k, v] of channelMap) rigNames.set(k, v);
          for (const [key, site] of sub.keyedSites) {
            const newKey: string = allocateId(usedNames, `${placedChild.child.label}:${key}`);
            rigNames.set(key, newKey);
            tree.keyedSites.set(newKey, {
              ...site,
              ...(site.carrierPart && { carrierPart: partIdMap.get(site.carrierPart)! }),
              key: newKey,
              link: mapLink(site.link),
              frame: mapFrame(site.link, site.frame),
            });
          }
          if (sub.stated.length > 0 || sub.couplings.length > 0) {
            const { rootToMount } = placedChild;
            const localLinkFrames = getLocalLinkFrames();
            const nest = (
              stated: IAutoMovieModelProducts.IStatedRig,
            ): IAutoMovieModelProducts.IStatedRig =>
              nestStatedRig(
                {
                  stated,
                  root: sub.rootLink,
                  rename: (id, space) =>
                    space === "member"
                      ? (rigNames!.get(id) ?? id)
                      : space === "part"
                        ? (partIdMap.get(id) ?? id)
                        : `${placedChild.child.label}:${id}`,
                },
                placedChild.mountLink,
                rigidFrame(rootToMount),
                rigidFrame(
                  compose(localLinkFrames.get(placedChild.mountLink)!, rootToMount),
                ),
              );
            for (const stated of sub.stated) {
              for (const { id } of [
                ...(stated.shares ?? []),
                ...(stated.loose ?? []),
                ...(stated.sites ?? []),
              ])
                rigNames.set(id, allocateId(usedNames, `${placedChild.child.label}:${id}`));
              tree.stated.push(nest(stated));
            }
            if (sub.couplings.length > 0) {
              const rows: readonly IAutoMovieRigCoupling[] =
                nest({ couplings: sub.couplings.map(({ row }) => row) }).couplings!;
              for (const [index, { path }] of sub.couplings.entries())
                tree.couplings.push({ row: rows[index]!, path });
            }
          }
        }
        // The links of the child are registered before its channels and shares have names here.
        for (const [childLink, { joint }] of sub.links) {
          if (joint?.motion === undefined) continue;
          const linkId: string = placedChild.linkMap.get(childLink)!;
          const node: ILinkNode = tree.links.get(linkId)!;
          const motion: IAutoMovieRigJointBall = mapBallFreedoms(joint.motion, (freedom) =>
            renameFreedomLeader(freedom, (coordinate) => ({
              ...coordinate,
              of: placedChild.linkMap.get(coordinate.of) ??
                channelMap?.get(coordinate.of) ??
                rigNames?.get(coordinate.of) ??
                coordinate.of,
            })),
          );
          tree.links.set(linkId, { ...node, joint: { ...node.joint!, motion } });
        }
        for (const { row, path } of sub.rigMaterials.values())
          addRigMaterial(tree, row, path, issues);

        let lightIdMap: Map<string, string> | undefined;
        if (sub.lights.length > 0) {
          lightIdMap = new Map();
          for (const entry of sub.lights) {
            const newLightId: string = allocateId(
              usedNames,
              `${placedChild.child.label}:${entry.light.id}`,
            );
            lightIdMap.set(entry.light.id, newLightId);
            tree.lights.push({
              link: mapLink(entry.link),
              light: {
                ...entry.light,
                id: newLightId,
                transform: mapFrame(entry.link, entry.light.transform),
              },
            });
          }
        }

        const remapLineAnchor = (anchor: IPartLineSpec.IAnchor): IPartLineSpec.IAnchor => ({
          ...anchor,
          link: mapLink(anchor.link),
          portFrame: mapFrame(anchor.link, anchor.portFrame),
        });
        for (const f of sub.forms) {
          tree.forms.push({
            ...f,
            link: mapLink(f.link),
            partIds: f.partIds.map((pid) => partIdMap.get(pid) ?? pid),
            solidId: partIdMap.get(f.solidId) ?? f.solidId,
            frameInLink: mapFrame(f.link, f.frameInLink),
            channel: channelMap?.get(f.channel) ?? f.channel,
          });
        }
        for (const lineSpec of sub.lines) {
          tree.lines.push({
            ...lineSpec,
            partId: partIdMap.get(lineSpec.partId) ?? lineSpec.partId,
            from: remapLineAnchor(lineSpec.from),
            to: remapLineAnchor(lineSpec.to),
            ...(lineSpec.through !== undefined
              ? {
                  through: lineSpec.through.map((pass) => ({
                    ...pass,
                    at: remapLineAnchor(pass.at),
                  })),
                }
              : {}),
          });
        }
        for (const webSpec of sub.webs) {
          tree.webs.push({
            ...webSpec,
            moved: true,
            partId: partIdMap.get(webSpec.partId) ?? webSpec.partId,
            anchors: webSpec.anchors.map((anchor) => {
              const mappedLink: string = mapLink(anchor.link);
              const mappedPoint: IAutoMovieVector3 =
                anchor.link === sub.rootLink
                  ? getRootPoint()(anchor.localPoint)
                  : anchor.localPoint;
              return { link: mappedLink, localPoint: mappedPoint };
            }),
          });
        }

        for (const out of sub.outputs) {
          const mappedChannel: string =
            channelMap?.get(out.channel) ??
            placedChild.linkMap.get(out.channel) ??
            out.channel;
          const mappedTo: IAutoMovieModelOutput["to"] =
            out.to.type === "material"
              ? {
                  ...out.to,
                  material: materialIdMap?.get(out.to.material) ?? out.to.material,
                }
              : out.to.type === "light"
                ? {
                    ...out.to,
                    light: lightIdMap?.get(out.to.light) ?? out.to.light,
                  }
                : "part" in out.to
                  ? { ...out.to, part: partIdMap.get(out.to.part)! }
                  : out.to;
          tree.outputs.push({
            ...out,
            channel: mappedChannel,
            to: mappedTo,
          });
        }

        childPortMaps.set(placedChild.child, prepareScopedRows(sub.ports, (port) => {
          if (bent) {
            const attached = bent.lowered.reattach(port.frame);
            return { ...port, link: attached.link, frame: attached.frame };
          }
          return { ...port, link: mapLink(port.link), frame: mapFrame(port.link, port.frame) };
        }));

        childControlMaps.set(placedChild.child, prepareScopedRows(sub.controls, (ctrl) => ({
          ...ctrl,
          target: ctrl.kind === "joint"
            ? mapLink(ctrl.target)
            : (channelMap?.get(ctrl.target) ?? ctrl.target),
        })));

        childSiteMaps.set(placedChild.child, prepareScopedRows(sub.sites, (site) => {
          if (bent) {
            const attached = bent.lowered.reattach(site.frame);
            const carrierPart: string | undefined = attached.partId ?? bent.lowered.segments.find(
              (seg) => seg.linkId === attached.link,
            )?.partId;
            return {
              ...site,
              ...(carrierPart && { carrierPart }),
              ...(site.key !== undefined ? { key: rigNames!.get(site.key)! } : {}),
              link: attached.link,
              frame: attached.frame,
            };
          }
          return {
            ...site,
            ...(site.carrierPart && { carrierPart: partIdMap.get(site.carrierPart)! }),
            ...(site.key !== undefined ? { key: rigNames!.get(site.key)! } : {}),
            link: mapLink(site.link),
            frame: mapFrame(site.link, site.frame),
          };
        }));

        childBandMaps.set(placedChild.child, prepareScopedRows(sub.bands, (band) => {
          const newFrame: IAutoMovieTransform = mapFrame(band.link, band.frame);
          return {
            ...band,
            link: mapLink(band.link),
            joint: mapLink(band.joint),
            frame: newFrame,
            partFrame: transformToPartFrame(newFrame),
            axisInLink: rotateVector(newFrame.rotation, { x: 0, y: 1, z: 0 }),
          };
        }));

        childBoundaryMaps.set(placedChild.child, prepareScopedRows(sub.boundaries, (bn) => ({
          ...bn,
          link: mapLink(bn.link),
          partIds: bn.partIds.map((pid) => partIdMap.get(pid) ?? pid),
          frameInLink: mapFrame(bn.link, bn.frameInLink),
        })));

        for (const seam of sub.seams) {
          tree.seams.push({
            ...seam,
            a: seam.a
              ? {
                  ...seam.a,
                  link: mapLink(seam.a.link),
                  partIds: seam.a.partIds.map((pid) => partIdMap.get(pid) ?? pid),
                  frameInLink: mapFrame(seam.a.link, seam.a.frameInLink),
                }
              : null,
            b: seam.b
              ? {
                  ...seam.b,
                  link: mapLink(seam.b.link),
                  partIds: seam.b.partIds.map((pid) => partIdMap.get(pid) ?? pid),
                  frameInLink: mapFrame(seam.b.link, seam.b.frameInLink),
                }
              : null,
          });
        }

        for (const occ of sub.occurrences) {
          if (bent && bent.lowered.segments.some((seg) => seg.drawingForm)) {
            for (const [index, seg] of bent.lowered.segments.entries())
              tree.occurrences.push({
                ...occ,
                ...(index > 0 && { continuation: true as const }),
                link: seg.linkId,
                frameInLink: seg.frameInLink,
                partIds: [seg.partId],
                drawingForm: seg.drawingForm ?? null,
                material: occ.material === null ? null : materialIdMap?.get(occ.material) ?? occ.material,
              });
            continue;
          }
          tree.occurrences.push({
            ...occ,
            link: mapLink(occ.link),
            frameInLink: mapFrame(occ.link, occ.frameInLink),
            partIds: bent
              ? bent.lowered.segments.map((seg) => seg.partId)
              : occ.partIds.map((pid) => partIdMap.get(pid) ?? pid),
            ...(bent ? { drawingForm: null } : {}),
            material:
              occ.material !== null
                ? (materialIdMap?.get(occ.material) ?? occ.material)
                : null,
          });
        }

        for (const one of sub.materials) {
          const remapped: string | undefined = materialIdMap?.get(one.id);
          tree.materials.push(
            remapped !== undefined ? { ...one, id: remapped, name: remapped } : one,
          );
        }
        for (const one of sub.images) tree.images.push(one);
      }

      if (charges) {
        // Index the completed assembly once. A literal label can coincide with
        // a generated copy label. Neither occurrence wins that ambiguity.
        const sources = new Map<string, ISubtreeOccurrence | null>();
        for (const occurrence of tree.occurrences) {
          if (occurrence.continuation) continue;
          const key = JSON.stringify(occurrence.path.slice(occPath.length));
          sources.set(key, sources.has(key) ? null : occurrence);
        }
        for (const { source, path, target } of charges) {
          const key = JSON.stringify(source);
          const measured = sources.get(key)?.measured;
          if (!measured) {
            issues.tell("model.mass", sources.has(key) ? "conflict" : "reference", path,
              "The density source must identify exactly one measured leaf.", key);
            continue;
          }
          const { kg, volume } = measured;
          // Cubic scaling may overflow or erase a measured input.
          if (kg > 0 && kg < Infinity && volume > 0 && volume < Infinity &&
              target.volume > 0 && target.volume < Infinity) {
            const mass = massAtMeasuredDensity(kg, target.volume, volume);
            if (mass > 0 && mass < Infinity &&
                target.cells.every((cell) => mass * cell.volumeFraction > 0)) {
              for (const cell of target.cells) {
                const partMass = mass * cell.volumeFraction;
                tree.massItems.push({
                  partId: cell.partId,
                  link: cell.link,
                  mass: partMass,
                  localCom: cell.localCom,
                  inertia: scale(cell.unitInertia, partMass),
                  localInertiaRotation: cell.localInertiaRotation,
                  path,
                });
              }
              continue;
            }
          }
          issues.tell("model.mass", "range", path,
            "The measured mass, both volumes and the resulting mass must be positive and representable.", key);
        }
      }

      // Compile assembly lines routed between child occurrence ports (before totalKg so line shares/densities participate).
      for (const [lineName, rawLine] of Object.entries(assembly.lines ?? {})) {
        const linePath: readonly (string | number)[] = [
          ...sourcePath,
          "lines",
          lineName,
        ];
        if (!lineName) {
          issues.tell(
            "model.line",
            "range",
            linePath,
            `Line name cannot be empty.`,
            lineName,
          );
          continue;
        }
        if (children.has(lineName)) {
          issues.tell(
            "model.line",
            "duplicate",
            linePath,
            `Line "${lineName}" cannot share its name with a child occurrence.`,
            lineName,
          );
          continue;
        }
        const boundLine: IAutoMoviePartLine | undefined = issues.attempt(
          "model.bind",
          linePath,
          (): IAutoMoviePartLine =>
            bindPartPayload<IAutoMoviePartLine>(rawLine, values, units),
        );
        if (!boundLine) continue;
        if (
          absentCourseUses.has(boundLine.from.at.use) ||
          absentCourseUses.has(boundLine.to.at.use) ||
          (boundLine.through?.some((pass) => absentCourseUses.has(pass.at.at.use)) ?? false)
        )
          continue;
        const partId: string = allocateId(usedNames, lineName);
        const compiledLine = compilePartLine(
          lineName,
          partId,
          boundLine,
          (place, placePath) => {
            const child: IChildEntry | null = resolveChild(place.at, [
              ...placePath,
              "at",
            ]);
            if (!child) return null;
            const port: ISubtreePort | undefined = childPortMaps
              .get(child)
              ?.get(place.at.name);
            if (!port) {
              issues.tell(
                "model.line",
                "reference",
                [...placePath, "at", "name"],
                `Child "${child.label}" exposes no port "${place.at.name}".`,
                place.at.name,
              );
              return null;
            }
            return {
              link: port.link,
              portFrame: port.frame,
              ...(place.offset !== undefined ? { offset: place.offset } : {}),
              occurrence: port.occurrence,
            };
          },
          getLocalLinkFrames(),
          linePath,
          issues,
          !rigOnly,
        );
        if (!compiledLine) continue;
        const { tension } = boundLine;
        if (tension) {
          const path = [...linePath, "tension"];
          const row = issues.attempt("model.line", path, () =>
            tensionPartLine(
              compiledLine.spec,
              localJoinLinkIds.get(tension.leader),
              localJoinLinkIds.get(tension.follower),
              tree.links,
              getLocalLinkFrames(),
              tree.couplings.map(({ row }) => row),
            ),
          );
          if (row) tree.couplings.push({ row: { ...row, id: allocateId(usedNames, row.id) }, path });
        }
        let lineMaterial: string | null = null;
        if (compiledLine.material !== null) {
          lineMaterial = compiledLine.material.id;
          tree.materials.push(compiledLine.material);
        }
        for (const field of compiledLine.unstated) {
          const row: IUnstatedLook | undefined = unstatedLooks.get(field);
          if (row) row.names.push(lineName);
          else unstatedLooks.set(field, { path: [...linePath, field], names: [lineName] });
        }
        tree.parts.push({
          id: partId,
          name: lineName,
          link: tree.rootLink,
          frameInLink: compiledLine.form.frame,
          geometry: compiledLine.form.geometry,
          material: lineMaterial,
          surface: boundLine.material ?? null,
          cell: null,
          solids: [],
          drawnOnly: true,
          occurrence: [...occPath, lineName],
          featureIndex: 0,
          sourcePath: linePath,
        });
        tree.lines.push(compiledLine.spec);
        childParts.set(lineName, [partId]);
        if (
          !rigOnly &&
          compiledLine.form.volume > 0 &&
          (compiledLine.share !== undefined || compiledLine.density !== undefined)
        ) {
          if (
            compiledLine.share !== undefined &&
            compiledLine.density !== undefined
          ) {
            issues.tell(
              "model.mass",
              "conflict",
              linePath,
              `Line "${lineName}" cannot state both \`share\` and \`density\`.`,
              compiledLine.density,
            );
          } else if (compiledLine.share !== undefined && compiledLine.share > 0) {
            const localCom: IAutoMovieVector3 = preparePoint({
              position: compiledLine.form.frame.translation,
              rotation: compiledLine.form.frame.rotation,
            })(compiledLine.form.centroid);
            tree.pendingAllocated.push({
              share: compiledLine.share,
              volume: compiledLine.form.volume,
              use: lineName,
              path: [...linePath, "share"],
              cells: [
                {
                  partId,
                  link: tree.rootLink,
                  volumeFraction: 1,
                  localCom,
                  unitInertia: compiledLine.form.unit,
                  localInertiaRotation: multiply(
                    compiledLine.form.frame.rotation,
                    compiledLine.form.inertiaRotation,
                  ),
                },
              ],
            });
          } else if (compiledLine.density !== undefined) {
            const localCom: IAutoMovieVector3 = preparePoint({
              position: compiledLine.form.frame.translation,
              rotation: compiledLine.form.frame.rotation,
            })(compiledLine.form.centroid);
            tree.pendingAllocated.push({
              share: null,
              volume: compiledLine.form.volume * compiledLine.density,
              use: lineName,
              path: [...linePath, "density"],
              cells: [
                {
                  partId,
                  link: tree.rootLink,
                  volumeFraction: 1,
                  localCom,
                  unitInertia: compiledLine.form.unit,
                  localInertiaRotation: multiply(
                    compiledLine.form.frame.rotation,
                    compiledLine.form.inertiaRotation,
                  ),
                },
              ],
            });
          }
        }
      }

      // Bind fixed joins to cord/sheet holds (`to`) and carried parts (`from`).
      const sortedYieldFixed: readonly IResolvedJoinEdge[] = [...yieldFixedEdges].sort(
        (a, b) => compareCodeUnits(a.joinName, b.joinName),
      );
      for (const edge of sortedYieldFixed) {
        const fromPlaced: IPlacedChild | undefined = placed.get(edge.fromChild);
        const toPlaced: IPlacedChild | undefined = placed.get(edge.toChild);
        if (!fromPlaced || !toPlaced) continue;
        const fromPartMap = childPartIds.get(edge.fromChild);
        const toPartMap = childPartIds.get(edge.toChild);
        const to = atPort(edge.toChild.subtree, edge.toPort);
        const from = atPort(edge.fromChild.subtree, edge.fromPort);
        if (toPartMap && to?.limp.length) {
          const sourceLink: string =
            fromPlaced.linkMap.get(edge.fromPort.link) ?? fromPlaced.mountLink;
          const sourcePortInLink: IAutoMovieTransform =
            edge.fromPort.link === edge.fromChild.subtree.rootLink
              ? compose(fromPlaced.rootToMount, edge.fromPort.frame)
              : edge.fromPort.frame;
          const rigidCarrier = from?.carrier;
          const carrierPart: string | undefined =
            rigidCarrier && fromPartMap ? fromPartMap.get(rigidCarrier.id) : undefined;
          const holdId: string = allocateId(
            usedNames,
            `${edge.toChild.label}:${edge.join.to.name}`,
          );
          const edgeRun = edge.toPort.edgeRun ?? edge.fromPort.edgeRun;
          const surface: IAutoMovieModelPlaceSurface | undefined = edgeRun && {
            type: "line", closed: false, radius: 0,
            points: [edgeRun.from, edgeRun.to].map(([x, y, z]) => ({ x, y, z })),
          };
          tree.yieldHolds.set(holdId, {
            ...(surface && { surface }),
            link: sourceLink,
            frame: sourcePortInLink,
            ...(carrierPart !== undefined ? { carrierPart } : {}),
            occurrence: edge.toPort.occurrence,
          });
          for (const p of to.limp) {
            const newPartId: string | undefined = toPartMap.get(p.id);
            if (newPartId === undefined) continue;
            const give = tree.yields.get(newPartId);
            if (give && (give.type === "cord" || give.type === "sheet")) {
              tree.yields.set(newPartId, { ...give, held: [...give.held, holdId] });
            }
          }
        }
        if (fromPartMap && toPartMap && from?.limp.length) {
          const carriedIds: readonly string[] = [...toPartMap.values()];
          if (carriedIds.length > 0) {
            for (const p of from.limp) {
              const newPartId: string | undefined = fromPartMap.get(p.id);
              if (newPartId === undefined) continue;
              const give = tree.yields.get(newPartId);
              if (give && (give.type === "cord" || give.type === "sheet")) {
                const existing: ReadonlySet<string> = new Set(give.carries ?? []);
                const extra: readonly string[] = carriedIds.filter(
                  (id) => id !== newPartId && !existing.has(id),
                );
                if (extra.length > 0) {
                  tree.yields.set(newPartId, {
                    ...give,
                    carries: [...(give.carries ?? []), ...extra],
                  });
                }
              }
            }
          }
        }
      }

      /** Divide what the total leaves by the stated balance, or tell what keeps it from that. */
      const balanced = (
        kilograms: number,
        knownKg: number,
        known: readonly ISubtreeMassItem[],
        pending: readonly IPendingAllocated[],
      ): { readonly masses: readonly number[]; readonly empty: readonly boolean[] } | null => {
        const { balance } = assembly;
        if (balance === undefined) return null;
        const path: readonly (string | number)[] = [...sourcePath, "balance"];
        const child: IChildEntry | null = resolveChild(balance.at, [...path, "at"]);
        if (child === null) return null;
        const port: ISubtreePort | undefined = childPortMaps
          .get(child)
          ?.get(balance.at.name);
        if (!port) {
          issues.tell(
            "model.mass",
            "reference",
            [...path, "at", "name"],
            `Child "${child.label}" exposes no port "${balance.at.name}".`,
            balance.at.name,
          );
          return null;
        }
        const measures: Map<object, IModelMeasure> = new Map();
        const offset: number | undefined = balance.offset === undefined
          ? 0
          : issues.attempt("model.bind", [...path, "offset"], (): number =>
              evaluatePartExpression(balance.offset!, values, units, "m", measures));
        if (offset === undefined) return null;
        const offsetError: number = typeof balance.offset === "object"
          ? measures.get(balance.offset)?.error ?? 0
          : 0;
        const againstSet: ReadonlySet<string> = new Set(balance.against);
        for (const [index, use] of balance.against.entries())
          if (!children.has(use))
            issues.tell(
              "model.mass",
              "reference",
              [...path, "against", index],
              `Unknown child occurrence "${use}".`,
              use,
            );
        const { translation, rotation }: IAutoMovieTransform = compose(
          getLocalLinkFrames().get(port.link)!,
          port.frame,
        );
        const normal: IAutoMovieVector3 = rotateVector(rotation, { x: 0, y: 1, z: 0 });
        const pointByLink: Map<string, (p: IAutoMovieVector3) => IAutoMovieVector3> = new Map();
        // The size of the figure that the arms are measured on decides how far
        // rounding may part two arms of one length. A centre near the origin
        // does not show that size, because larger coordinates cancelled there.
        let reach: number = Math.abs(offset);
        const coverBody = ({ x, y, z }: IAutoMovieVector3, mass: number): void => {
          // The farthest matter lies no nearer than the root mean square
          // distance from the centre, whose square is half the trace.
          if (mass > 0) reach = Math.max(reach, Math.sqrt((x + y + z) / (2 * mass)));
        };
        const cover = ({ x, y, z }: IAutoMovieVector3): void => {
          reach = Math.max(reach, Math.abs(x), Math.abs(y), Math.abs(z));
        };
        cover(translation);
        cover(port.frame.translation);
        for (const { rootToMount } of placed.values()) cover(rootToMount.translation);
        for (const { inertia, mass } of known) coverBody(inertia, mass);
        for (const { cells } of pending)
          for (const { unitInertia } of cells) coverBody(unitInertia, 1);
        const armOf = (link: string, center: IAutoMovieVector3): number => {
          let toWorld = pointByLink.get(link);
          if (toWorld === undefined) {
            const frame: IAutoMovieTransform = getLocalLinkFrames().get(link)!;
            toWorld = preparePoint({
              position: frame.translation,
              rotation: frame.rotation,
            });
            pointByLink.set(link, toWorld);
            cover(frame.translation);
          }
          const at: IAutoMovieVector3 = toWorld(center);
          cover(center);
          cover(at);
          return dot(subtract(at, translation), normal) - offset;
        };
        const parts = pending.map(({ share, volume, use, cells }) => ({
          share,
          volume,
          first: againstSet.has(use!),
          arm: cells.reduce(
            (sum, { link, localCom, volumeFraction }) =>
              sum + volumeFraction * armOf(link, localCom),
            0,
          ),
        }));
        if (parts.every(({ first }) => first === parts[0]!.first)) {
          issues.tell(
            "model.mass",
            "unsupported",
            [...path, "against"],
            "A balance divides the mass between two groups, and only one of them has an allocated part.",
          );
          return null;
        }
        const loads = known.map(({ mass, link, localCom }) => ({
          factor: mass, arm: armOf(link, localCom),
        }));
        const near: number = weldDistance(reach) + offsetError;
        const { masses, split, off } = balanceAllocated(parts, kilograms, {
          kilograms: knownKg,
          moment: loads.reduce((sum, { factor, arm }) => sum + factor * arm, 0),
          error: roundedSum(loads.map(({ factor, arm }) => ({
            factor, term: { value: arm, error: near },
          }))),
        }, near);
        if (off !== null)
          issues.tell(
            "model.mass",
            "range",
            path,
            `No split of the ${kilograms} kg that are left balances the assembly there. The nearest one balances ${off} m from it.`,
            off,
          );
        return { masses, empty: parts.map(({ first }) => split === (first ? 0 : 1)) };
      };
      if (
        assembly.balance !== undefined &&
        (assembly.totalKg === undefined || tree.pendingAllocated.length === 0)
      )
        issues.tell(
          "model.mass",
          "reference",
          [...sourcePath, "balance"],
          assembly.totalKg === undefined
            ? "A balance divides what totalKg leaves, and the assembly states no totalKg."
            : "A balance divides what totalKg leaves, and the assembly has no allocated part to take it.",
        );

      for (const [name, cage] of Object.entries(assembly.cages ?? {})) {
        const path = [...sourcePath, "cages", name];
        if (!name || children.has(name) || Object.hasOwn(assembly.webs ?? {}, name) ||
          Object.hasOwn(assembly.covers ?? {}, name) ||
          Object.hasOwn(assembly.lines ?? {}, name)) {
          issues.tell("model.assembly", name ? "conflict" : "range", path,
            "A cage needs its own nonempty name in the assembly.", name);
          continue;
        }
        const mesh = (refineCage ??= prepareCage())(cage, issues, path);
        if (!mesh) continue;
        const look = partLook(cage, issues, path);
        if (look.material) tree.materials.push(look.material);
        for (const field of look.unstated) {
          const row = unstatedLooks.get(field);
          if (row) row.names.push(name);
          else unstatedLooks.set(field, { path: [...path, field], names: [name] });
        }
        const id = allocateId(usedNames, name);
        tree.parts.push({
          id, name, link: tree.rootLink, frameInLink: identity(),
          geometry: { type: "mesh", mesh }, material: look.material?.id ?? null,
          surface: null, cell: null, solids: [], drawnOnly: true,
          occurrence: [...occPath, name], featureIndex: 0, sourcePath: path,
        });
        childParts.set(name, [id]);
      }

      // Compile assembly webs: drawn-only double-sided surfaces spanning moving child ports (no mass, solid or contact).
      for (const [webName, rawWeb] of Object.entries(assembly.webs ?? {})) {
        const webPath: readonly (string | number)[] = [
          ...sourcePath,
          "webs",
          webName,
        ];
        if (!webName) {
          issues.tell("model.web", "range", webPath, "Web name cannot be empty.", webName);
          continue;
        }
        if (children.has(webName)) {
          issues.tell(
            "model.web",
            "conflict",
            webPath,
            `Web name "${webName}" conflicts with a child use of the same name.`,
            webName,
          );
          continue;
        }
        const boundWeb: IAutoMoviePartWeb | undefined = issues.attempt(
          "model.bind",
          webPath,
          (): IAutoMoviePartWeb =>
            bindPartPayload<IAutoMoviePartWeb>(rawWeb, values, units),
        );
        if (!boundWeb) continue;
        const partId: string = allocateId(usedNames, webName);
        const compiledWeb = compilePartWeb(
          webName,
          partId,
          boundWeb,
          (place, placePath): IPartWebSpec.IAnchor | null => {
            const child: IChildEntry | null = resolveChild(place.at, [
              ...placePath,
              "at",
            ]);
            if (!child) return null;
            const port: ISubtreePort | undefined = childPortMaps
              .get(child)
              ?.get(place.at.name);
            if (!port) {
              issues.tell(
                "model.web",
                "reference",
                [...placePath, "at", "name"],
                `Child "${child.label}" exposes no port "${place.at.name}".`,
                place.at.name,
              );
              return null;
            }
            const localPoint: IAutoMovieVector3 = place.offset
              ? preparePoint({
                  position: port.frame.translation,
                  rotation: port.frame.rotation,
                })({
                  x: place.offset[0],
                  y: place.offset[1],
                  z: place.offset[2],
                })
              : port.frame.translation;
            return { link: port.link, localPoint };
          },
          getLocalLinkFrames(),
          webPath,
          issues,
        );
        if (!compiledWeb) continue;
        let webMaterial: string | null = null;
        if (compiledWeb.material !== null) {
          webMaterial = compiledWeb.material.id;
          tree.materials.push(compiledWeb.material);
        }
        for (const field of compiledWeb.unstated) {
          const row: IUnstatedLook | undefined = unstatedLooks.get(field);
          if (row) row.names.push(webName);
          else unstatedLooks.set(field, { path: [...webPath, field], names: [webName] });
        }
        tree.parts.push({
          id: partId,
          name: webName,
          link: tree.rootLink,
          frameInLink: identity(),
          geometry: { type: "mesh", mesh: compiledWeb.mesh },
          material: webMaterial,
          surface: null,
          cell: null,
          solids: [],
          drawnOnly: true,
          occurrence: [...occPath, webName],
          featureIndex: 0,
          sourcePath: webPath,
        });
        tree.webs.push(compiledWeb.spec);
        childParts.set(webName, [partId]);
      }

      // Compile assembly covers: closed double-sided webs over coaxial moving sector leaves.
      for (const [coverName, rawCover] of Object.entries(assembly.covers ?? {})) {
        const coverPath: readonly (string | number)[] = [
          ...sourcePath,
          "covers",
          coverName,
        ];
        if (!coverName) {
          issues.tell("model.web", "range", coverPath, "Cover name cannot be empty.", coverName);
          continue;
        }
        if (
          children.has(coverName) ||
          Object.hasOwn(assembly.cages ?? {}, coverName) ||
          Object.hasOwn(assembly.webs ?? {}, coverName) ||
          Object.hasOwn(assembly.lines ?? {}, coverName)
        ) {
          issues.tell(
            "model.web",
            "conflict",
            coverPath,
            `Cover name "${coverName}" conflicts with another member of the same name.`,
            coverName,
          );
          continue;
        }
        const boundCover: IAutoMoviePartWeb.ICover | undefined = issues.attempt(
          "model.bind",
          coverPath,
          (): IAutoMoviePartWeb.ICover =>
            bindPartPayload<IAutoMoviePartWeb.ICover>(rawCover, values, units),
        );
        if (!boundCover) continue;
        if (boundCover.parts.length === 0) {
          issues.tell(
            "model.web",
            "range",
            [...coverPath, "parts"],
            `Cover "${coverName}" requires at least one sector use.`,
            0,
          );
          continue;
        }
        const sectors: Parameters<typeof compilePartCover>[3][number][] = [];
        let sawAbsent: boolean = false;
        let sawPresent: boolean = false;
        let sectorsValid: boolean = true;
        for (const [idx, useKey] of boundCover.parts.entries()) {
          if (absentCourseUses.has(useKey)) {
            sawAbsent = true;
            continue;
          }
          const group: Map<string | undefined, IChildEntry> | undefined =
            children.get(useKey);
          if (!group || group.size === 0) {
            issues.tell(
              "model.web",
              "reference",
              [...coverPath, "parts", idx],
              `Cover "${coverName}" names unknown child occurrence "${useKey}".`,
              useKey,
            );
            sectorsValid = false;
            continue;
          }
          sawPresent = true;
          for (const child of group.values()) {
            const childPlaced: IPlacedChild | undefined = placed.get(child);
            if (!childPlaced) {
              sectorsValid = false;
              continue;
            }
            const meta: ISubtreeLeafMeta | undefined = child.subtree.leafMeta;
            if (
              !meta ||
              meta.drawnOnly ||
              (meta.shape.type !== "ellipsoid" &&
                meta.shape.type !== "dome" &&
                meta.shape.type !== "tube")
            ) {
              issues.tell(
                "model.web",
                "unsupported",
                [...coverPath, "parts", idx],
                `Cover "${coverName}" part "${child.label}" must be a solid ellipsoid, dome, or tube leaf.`,
                useKey,
              );
              sectorsValid = false;
              continue;
            }
            sectors.push({
              label: child.label,
              shape: meta.shape,
              link: childPlaced.mountLink,
              frameInLink: childPlaced.rootToMount,
              ...(meta.mirror !== undefined ? { mirror: meta.mirror } : {}),
              ...(meta.scale !== undefined ? { scale: meta.scale } : {}),
            });
          }
        }
        if (sawAbsent && !sawPresent) continue;
        if (!sectorsValid) continue;
        const partId: string = allocateId(usedNames, coverName);
        const compiledCover = compilePartCover(
          coverName,
          partId,
          boundCover,
          sectors,
          getLocalLinkFrames(),
          coverPath,
          issues,
        );
        if (!compiledCover) continue;
        let coverMaterial: string | null = null;
        if (compiledCover.material !== null) {
          coverMaterial = compiledCover.material.id;
          tree.materials.push(compiledCover.material);
        }
        for (const field of compiledCover.unstated) {
          const row: IUnstatedLook | undefined = unstatedLooks.get(field);
          if (row) row.names.push(coverName);
          else unstatedLooks.set(field, { path: [...coverPath, field], names: [coverName] });
        }
        tree.parts.push({
          id: partId,
          name: coverName,
          link: tree.rootLink,
          frameInLink: identity(),
          geometry: { type: "mesh", mesh: compiledCover.mesh },
          material: coverMaterial,
          surface: null,
          cell: null,
          solids: [],
          drawnOnly: true,
          occurrence: [...occPath, coverName],
          featureIndex: 0,
          sourcePath: coverPath,
        });
        tree.webs.push(compiledCover.spec);
        childParts.set(coverName, [partId]);
      }

      // Apply assembly totalKg mass budget to eligible unallocated descendants (own mass excludes double claims).
      if (!rigOnly && assembly.totalKg !== undefined) {
        const totalPath: readonly (string | number)[] = [...sourcePath, "totalKg"];
        const totalKg: number | undefined = issues.attempt(
          "model.bind",
          totalPath,
          (): number => evaluatePartExpression(assembly.totalKg!, values, units, "kg"),
        );
        // A total that nothing gives has been told, and leaves nothing to share out.
        if (totalKg === undefined) tree.pendingAllocated.length = 0;
        else if (totalKg > 0 && totalKg !== Infinity) {
          // Sum in the order of `aggregatePartMass`, so that the order in which
          // the parts are written cannot move a split.
          const known: readonly ISubtreeMassItem[] = [...tree.massItems].sort(byPart);
          let knownKg: number = 0;
          for (const item of known) knownKg += item.mass;
          const residual: number = totalKg - knownKg;
          const tol: number = SAME_MASS * totalKg;
          if (tree.pendingAllocated.length > 0) {
            if (residual > tol) {
              const pending: readonly IPendingAllocated[] = tree.pendingAllocated
                .map((row) => ({ ...row, cells: [...row.cells].sort(byPart) }))
                .sort((a, b) => byPart(a.cells[0]!, b.cells[0]!));
              const split = balanced(residual, knownKg, known, pending);
              const leafMasses: readonly number[] = split?.masses ?? divideAllocated(pending, residual);
              let weightless: Set<string> | undefined;
              for (const [index, p] of pending.entries()) {
                const leafMass: number = leafMasses[index]!;
                if (leafMass === 0) {
                  if (!split?.empty[index]) {
                    issues.tell("model.mass", "range", p.path,
                      "The mass allocated to this part vanished in binary64.", leafMass);
                    continue;
                  }
                  // At the end of the lever's range the opposite group
                  // carries no weight. Its colliders still have known mass.
                  weightless ??= new Set();
                  for (const cell of p.cells) weightless.add(cell.partId);
                  continue;
                }
                for (const cell of p.cells) {
                  const cellMass: number = leafMass * cell.volumeFraction;
                  tree.massItems.push({
                    partId: cell.partId,
                    link: cell.link,
                    mass: cellMass,
                    localCom: cell.localCom,
                    inertia: scale(cell.unitInertia, cellMass),
                    localInertiaRotation: cell.localInertiaRotation,
                    path: p.path,
                  });
                }
              }
              if (weightless)
                for (const [index, part] of tree.parts.entries())
                  if (weightless.has(part.id)) tree.parts[index] = { ...part, weightless: true };
            } else {
              issues.tell(
                "model.mass",
                "range",
                totalPath,
                `Assembly totalKg ${totalKg} kg is oversubscribed by known child masses ${knownKg} kg (residual ${residual} kg).`,
                knownKg,
              );
            }
            // Claim all pending leaves within this budget so enclosing assemblies cannot double-claim them.
            tree.pendingAllocated.length = 0;
          } else if (residual < -tol) {
            issues.tell(
              "model.mass",
              "range",
              totalPath,
              `Assembly totalKg ${totalKg} kg is less than known child masses ${knownKg} kg.`,
              knownKg,
            );
          } else if (residual > tol) {
            issues.tell(
              "model.mass",
              "range",
              totalPath,
              `Assembly totalKg ${totalKg} kg leaves nonzero residual ${residual} kg with no allocated recipient.`,
              residual,
            );
          }
        } else {
          issues.tell(
            "model.mass",
            "range",
            totalPath,
            `Expected positive totalKg in kilograms; received ${totalKg} kg.`,
            totalKg,
          );
          tree.pendingAllocated.length = 0;
        }
      }

      bindChannels();

      // Forward exact groups, since an ordinary name can share a course prefix.
      const absentCourseSites: Set<string> = new Set();
      const absentExports: Partial<Record<keyof NonNullable<ISubtree["absentExports"]>, string[]>> = {};
      function omit(field: keyof typeof absentExports, name: string): void {
        (absentExports[field] ??= []).push(name);
      }
      function publish<T extends ISubtreePort | ISubtreeSite | ISubtreeControl | ISubtreeBand>(
        field: "ports" | "sites" | "controls" | "bands",
        sources: ReadonlyMap<IChildEntry, ReturnType<typeof prepareScopedRows<T>>>,
        target: Map<string, T>,
      ): void {
        const kind = field === "bands" ? "rolling band" : field.slice(0, -1);
        const groups: [string, readonly string[]][] = [];
        const absentGroups: string[] = [];
        for (const [name, ref] of Object.entries(assembly[field] ?? {})) {
          if (!("use" in ref)) continue;
          if ((field === "controls" || field === "bands") && !("each" in ref)) continue;
          const path: readonly (string | number)[] = [...sourcePath, field, name];
          if (!enabled(ref.enabled, path) || absentCourseUses.has(ref.use)) {
            if ("each" in ref) {
              absentGroups.push(name);
              if (field === "sites") absentCourseSites.add(name);
            } else omit(field, name);
            continue;
          }
          const emit = (child: IChildEntry, from: string, to: string): boolean => {
            const item: T | undefined = sources.get(child)?.get(from);
            if (!item && child.subtree.absentExports?.[field]?.includes(from)) {
              omit(field, to);
              return false;
            }
            if (!item)
              issues.tell("model.assembly", "reference", [...path, "name"],
                `Child "${child.label}" exposes no ${kind} "${from}".`, from);
            else if (target.has(to))
              issues.tell("model.assembly", "duplicate", path, `Duplicate public ${kind} "${to}".`, to);
            else target.set(to, item);
            return true;
          };
          if (!("each" in ref)) {
            const child: IChildEntry | null = resolveChild(ref, path);
            if (child) emit(child, ref.name, name);
            continue;
          }
          const group = children.get(ref.use);
          const nested = group?.get(undefined);
          const keys: string[] = [];
          let nestedAbsent: boolean = false;
          if (nested) {
            const inherited = nested.subtree.courseKeys?.[field];
            if (inherited && Object.hasOwn(inherited, ref.name))
              for (const key of inherited[ref.name]!) {
                if (emit(nested, ref.name + key, name + key)) keys.push(key);
                else nestedAbsent = true;
              }
            else if (nested.subtree.absentCourseKeys?.[field]?.includes(ref.name))
              nestedAbsent = true;
          } else if (group) {
            for (const [key, child] of group) {
              if (key === undefined || !child.fromCourse) continue;
              if (emit(child, ref.name, name + key)) keys.push(key);
              else nestedAbsent = true;
            }
          }
          if (keys.length) groups.push([name, keys]);
          else if (nestedAbsent) {
            absentGroups.push(name);
            if (field === "sites") absentCourseSites.add(name);
          } else issues.tell("model.assembly", "reference", path,
            `No course copies of ${kind} "${ref.name}" on "${ref.use}".`, ref.use);
        }
        if (groups.length)
          tree.courseKeys = {
            ...tree.courseKeys,
            [field]: { ...tree.courseKeys?.[field], ...Object.fromEntries(groups) },
          };
        if (absentGroups.length)
          tree.absentCourseKeys = { ...tree.absentCourseKeys, [field]: absentGroups };
      }
      publish("ports", childPortMaps, tree.ports);

      // Export public controls.
      const absentControls: Set<string> = new Set();
      for (const { controlName, joinName, path: ctrlPath } of publishedChainControls) {
        const jointLinkId: string | undefined = localJoinLinkIds.get(joinName);
        const node: ILinkNode | undefined =
          jointLinkId !== undefined ? tree.links.get(jointLinkId) : undefined;
        if (!jointLinkId || !node?.joint || node.joint.kind === "ball") continue;
        if (tree.controls.has(controlName)) {
          issues.tell(
            "model.assembly",
            "duplicate",
            ctrlPath,
            `Duplicate public control "${controlName}".`,
            controlName,
          );
          continue;
        }
        tree.controls.set(controlName, {
          kind: "joint",
          target: jointLinkId,
          drive: node.joint.drive,
          unit: node.joint.unit,
          range: node.joint.range,
          home: node.joint.home,
          occurrence: occPath,
        });
      }
      for (const [ctrlName, spec] of Object.entries(assembly.controls ?? {})) {
        if ("each" in spec) continue;
        const ctrlPath: readonly (string | number)[] = [
          ...sourcePath,
          "controls",
          ctrlName,
        ];
        if (!enabled(spec.enabled, ctrlPath)) {
          absentControls.add(ctrlName);
          continue;
        }
        if ("joint" in spec) {
          if (absentJoins.has(spec.joint)) {
            absentControls.add(ctrlName);
            continue;
          }
          const jointLinkId: string | undefined = localJoinLinkIds.get(spec.joint);
          const node: ILinkNode | undefined =
            jointLinkId !== undefined ? tree.links.get(jointLinkId) : undefined;
          if (!jointLinkId || !node?.joint) {
            issues.tell(
              "model.assembly",
              "reference",
              [...ctrlPath, "joint"],
              `Assembly has no articulated join "${spec.joint}" to expose as control "${ctrlName}".`,
              spec.joint,
            );
            continue;
          }
          if (node.joint.kind === "ball" && node.joint.motion) {
            if (spec.axis !== "x" && spec.axis !== "y" && spec.axis !== "twist") {
              issues.tell(
                "model.assembly",
                "range",
                [...ctrlPath, "axis"],
                `Ball join "${spec.joint}" requires axis "x", "y", or "twist" for control "${ctrlName}".`,
                spec.axis ?? null,
              );
              continue;
            }
            const freedom = node.joint.motion[spec.axis];
            tree.controls.set(ctrlName, {
              kind: "joint",
              target: jointLinkId,
              axisId: spec.axis,
              drive: node.joint.drive,
              unit: "deg",
              range: freedom.range ? [freedom.range.least, freedom.range.most] : null,
              home: freedom.rest,
              occurrence: occPath,
            });
            continue;
          }
          if (spec.axis !== undefined) {
            issues.tell(
              "model.assembly",
              "unsupported",
              [...ctrlPath, "axis"],
              `Join "${spec.joint}" is a ${node.joint.kind} and does not accept axis "${spec.axis}".`,
              spec.axis,
            );
            continue;
          }
          tree.controls.set(ctrlName, {
            kind: "joint",
            target: jointLinkId,
            drive: node.joint.drive,
            unit: node.joint.unit,
            range: node.joint.range,
            home: node.joint.home,
            occurrence: occPath,
          });
        } else if ("channel" in spec) {
          const internalId: string | undefined = localChannelIds.get(spec.channel);
          const ch: IAutoMovieGeometryPartCompiled.IChannel | undefined =
            internalId !== undefined ? tree.channels.get(internalId) : undefined;
          if (!internalId || !ch) {
            issues.tell(
              "model.assembly",
              "reference",
              [...ctrlPath, "channel"],
              `Assembly has no rig channel "${spec.channel}" to expose as control "${ctrlName}".`,
              spec.channel,
            );
            continue;
          }
          tree.controls.set(ctrlName, {
            kind: "channel",
            target: internalId,
            drive: "independent",
            unit: ch.unit,
            range: ch.range,
            home: ch.rest,
            occurrence: occPath,
          });
        } else {
          if (absentCourseUses.has(spec.use)) {
            absentControls.add(ctrlName);
            continue;
          }
          const child: IChildEntry | null = resolveChild(spec, ctrlPath);
          if (!child) continue;
          const found: ISubtreeControl | undefined = childControlMaps
            .get(child)
            ?.get(spec.name);
          if (!found && child.subtree.absentExports?.controls?.includes(spec.name)) {
            absentControls.add(ctrlName);
            continue;
          }
          if (!found) {
            issues.tell(
              "model.assembly",
              "reference",
              [...ctrlPath, "name"],
              `Child "${child.label}" exposes no control "${spec.name}".`,
              spec.name,
            );
            continue;
          }
          tree.controls.set(ctrlName, found);
        }
      }

      for (const name of absentControls) omit("controls", name);
      publish("controls", childControlMaps, tree.controls);

      // Resolve pending course travel couplings against local joints, channels and public controls.
      const missingTravelDrivers: Set<string> = new Set();
      for (const tc of pendingTravelCouplings) {
        const driverId: string | undefined =
          localJoinLinkIds.get(tc.driverName) ??
          localChannelIds.get(tc.driverName) ??
          tree.controls.get(tc.driverName)?.target;
        if (driverId === undefined) {
          if (!missingTravelDrivers.has(tc.driverName)) {
            missingTravelDrivers.add(tc.driverName);
            issues.tell(
              "model.assembly",
              "reference",
              [...tc.path, "by"],
              `Course travel driver "${tc.driverName}" does not name a local joint, channel or public control.`,
              tc.driverName,
            );
          }
          continue;
        }
        tree.couplings.push({
          row: {
            type: "table",
            id: allocateId(usedNames, `${tc.followerId}#travel`),
            leader: { of: driverId },
            follower: { of: tc.followerId },
            rows: tc.rows,
            ...(tc.repeats ? { repeats: true as const } : {}),
          },
          path: tc.path,
        });
      }

      // Mount assembly lights on child occurrence ports before processing outputs.
      const localLightIds: Map<string, string> = new Map();
      for (const [lightName, rawLight] of Object.entries(assembly.lights ?? {})) {
        const lightPath: readonly (string | number)[] = [
          ...sourcePath,
          "lights",
          lightName,
        ];
        if (!lightName) {
          issues.tell(
            "model.light",
            "range",
            lightPath,
            `Light name cannot be empty.`,
            lightName,
          );
          continue;
        }
        const boundLight: IAutoMoviePartLight | undefined = issues.attempt(
          "model.bind",
          lightPath,
          (): IAutoMoviePartLight =>
            bindPartPayload<IAutoMoviePartLight>(rawLight, values, units),
        );
        if (!boundLight) continue;
        const child: IChildEntry | null = resolveChild(boundLight.at, [
          ...lightPath,
          "at",
        ]);
        if (!child) continue;
        const port: ISubtreePort | undefined = childPortMaps
          .get(child)
          ?.get(boundLight.at.name);
        if (!port) {
          issues.tell(
            "model.light",
            "reference",
            [...lightPath, "at", "name"],
            `Child "${child.label}" exposes no port "${boundLight.at.name}".`,
            boundLight.at.name,
          );
          continue;
        }
        const internalLightId: string = allocateId(usedNames, lightName);
        localLightIds.set(lightName, internalLightId);
        const placedLight: IAutoMovieLight = placeLight(
          { ...boundLight, id: internalLightId } as unknown as IAutoMovieModelLight,
          port.frame,
        );
        tree.lights.push({ link: port.link, light: placedLight });
      }

      // Collect local outputs mapped to internal channel, light and dedicated look material ids.
      // Index parts and materials lazily so assemblies without look outputs incur zero scan work.
      let partIndexById: Map<string, number> | undefined;
      let materialById: Map<string, IAutoMovieMaterial> | undefined;
      const dedicatedLookMaterials: Map<string, string> = new Map();
      const emissionRests: Map<string, number> = new Map();
      const partIndex = (id: string): number => {
        partIndexById ??= new Map(tree.parts.map((part, index) => [part.id, index]));
        return partIndexById.get(id)!;
      };
      const ensureDedicatedLookMaterial = (partId: string): string => {
        const existing: string | undefined = dedicatedLookMaterials.get(partId);
        if (existing !== undefined) return existing;
        if (materialById === undefined) {
          materialById = new Map();
          for (const mat of tree.materials) {
            if (!materialById.has(mat.id)) materialById.set(mat.id, mat);
          }
        }
        const partIdx = partIndex(partId);
        const partEntry: ISubtreePart = tree.parts[partIdx]!;
        const dedicatedId: string = allocateId(usedNames, `${partId}#look`);
        const baseMat: IAutoMovieMaterial | undefined =
          partEntry.material !== null
            ? materialById.get(partEntry.material)
            : undefined;
        const cloned: IAutoMovieMaterial = baseMat
          ? { ...baseMat, id: dedicatedId, name: dedicatedId }
          : {
              id: dedicatedId,
              name: dedicatedId,
              baseColor: srgbHexToLinearColor(UNSTATED_LOOK.color),
              metallic: 0,
              roughness: UNSTATED_LOOK.roughness,
              emissive: null,
              opacity: 1,
              baseColorTexture: null,
            };
        tree.materials.push(cloned);
        materialById.set(dedicatedId, cloned);
        tree.parts[partIdx] = { ...partEntry, material: dedicatedId };
        dedicatedLookMaterials.set(partId, dedicatedId);
        return dedicatedId;
      };

      let rooms: Map<string, IAutoMovieModelPart> | undefined;
      let preparedRooms: Parameters<typeof resolveFillOutput>[4];
      // Targets and factors share the same assembly dimensions and units.
      const outputScope: NonNullable<Parameters<typeof bindPartPayload>[3]> = {};
      for (const [index, rawOutput] of (assembly.outputs ?? []).entries()) {
        const outputPath = [...sourcePath, "outputs", index];
        if (rawOutput.when && !activeMount(choices, rawOutput.when, outputPath, issues)) continue;
        const target = rawOutput.to;
        if ("part" in target && absentCourseUses.has(target.part)) continue;
        const to = target.type !== "fill" && target.type !== "stream" ? target : issues.attempt(
          "model.bind",
          [...outputPath, "to"],
          () => bindPartPayload<IAutoMovieModelOutputFill | IAutoMovieModelOutputFill.IByDepth | IAutoMovieModelOutputStream>(
            target, values, units, outputScope, undefined, MODEL_OUTPUT_FIELD.fields.to,
          ),
        );
        const expression = rawOutput.factor;
        const factor = typeof expression === "number" ? expression :
          issues.attempt("model.bind", [...outputPath, "factor"], () => {
            outputScope.measures ??= new Map();
            return evaluatePartExpression(expression, values, units, undefined, outputScope.measures);
          });
        const validStream = to?.type !== "stream" || checkStream(to, outputPath, issues);
        if (!to || factor === undefined) continue;
        const { rest } = rawOutput;
        const output = { channel: rawOutput.channel, factor, ...(rest !== undefined && { rest }) };
        const mappedChannel: string | undefined =
          localChannelIds.get(output.channel) ??
          tree.controls.get(output.channel)?.target;
        if (mappedChannel === undefined) {
          issues.tell(
            "model.assembly",
            "reference",
            [...outputPath, "channel"],
            `Assembly has no channel "${output.channel}" to move an output.`,
            output.channel,
          );
          continue;
        }
        const isEmission: boolean =
          (to.type === "light" || to.type === "material" || to.type === "look") &&
          to.property === "emission";
        if (rest !== undefined && !isEmission) {
          issues.tell(
            "model.output",
            "unsupported",
            [...outputPath, "rest"],
            `Only an emission rests at what its output states.`,
            rest,
          );
        }
        if (to.type === "look") {
          if (absentCourseUses.has(to.part)) continue;
          const group = children.get(to.part);
          if (!group) {
            issues.tell(
              "model.assembly",
              "reference",
              [...outputPath, "to", "part"],
              `Assembly has no child occurrence "${to.part}" for a look output.`,
              to.part,
            );
            continue;
          }
          let targetPartIds: readonly string[];
          if (to.key !== undefined) {
            const entry = group.get(to.key);
            if (!entry) {
              issues.tell(
                "model.assembly",
                "reference",
                [...outputPath, "to", "key"],
                `Child "${to.part}" has no copy key "${to.key}" for a look output.`,
                to.key,
              );
              continue;
            }
            targetPartIds = [...(childPartIds.get(entry)?.values() ?? [])];
          } else {
            targetPartIds = partsNamed(to.part);
          }
          if (targetPartIds.length === 0) {
            issues.tell(
              "model.assembly",
              "reference",
              [...outputPath, "to", "part"],
              `Assembly draws no part "${to.part}" that a look output could modulate.`,
              to.part,
            );
            continue;
          }
          for (const partId of targetPartIds) {
            const dedicatedMatId: string = ensureDedicatedLookMaterial(partId);
            if (isEmission && rest !== undefined) {
              const key: string = JSON.stringify(["material", dedicatedMatId]);
              const known: number | undefined = emissionRests.get(key);
              if (known === undefined) emissionRests.set(key, rest);
              if (rest < 0 || rest === Infinity || (known !== undefined && known !== rest)) {
                issues.tell(
                  "model.output",
                  "range",
                  [...outputPath, "rest"],
                  `An emission rests at one factor of at least 0 for all of its channels.`,
                  rest,
                );
              }
            }
            tree.outputs.push({
              ...output,
              channel: mappedChannel,
              to: {
                type: "material",
                material: dedicatedMatId,
                property: to.property,
              },
            });
          }
          continue;
        }
        if (to.type === "light") {
          const mappedLight: string | undefined = localLightIds.get(to.light);
          if (mappedLight === undefined) {
            issues.tell(
              "model.output",
              "reference",
              [...outputPath, "to", "light"],
              `Assembly has no light "${to.light}" that an output could modulate.`,
              to.light,
            );
            continue;
          }
          if (isEmission && rest !== undefined) {
            const key: string = JSON.stringify(["light", mappedLight]);
            const known: number | undefined = emissionRests.get(key);
            if (known === undefined) emissionRests.set(key, rest);
            if (rest < 0 || rest === Infinity || (known !== undefined && known !== rest)) {
              issues.tell(
                "model.output",
                "range",
                [...outputPath, "rest"],
                `An emission rests at one factor of at least 0 for all of its channels.`,
                rest,
              );
            }
          }
          tree.outputs.push({
            ...output,
            channel: mappedChannel,
            to: { ...to, light: mappedLight },
          });
          continue;
        }
        if (isEmission && rest !== undefined && to.type === "material") {
          const key: string = JSON.stringify(["material", to.material]);
          const known: number | undefined = emissionRests.get(key);
          if (known === undefined) emissionRests.set(key, rest);
          if (rest < 0 || rest === Infinity || (known !== undefined && known !== rest)) {
            issues.tell(
              "model.output",
              "range",
              [...outputPath, "rest"],
              `An emission rests at one factor of at least 0 for all of its channels.`,
              rest,
            );
          }
        }
        if (!("part" in to)) {
          tree.outputs.push({ ...output, channel: mappedChannel, to });
          continue;
        }
        if (absentCourseUses.has(to.part)) continue;
        const moved: readonly string[] = partsNamed(to.part);
        if (moved.length === 0)
          issues.tell(
            "model.assembly",
            "reference",
            [...outputPath, "to", "part"],
            `Assembly draws no part "${to.part}" that an output could move.`,
            to.part,
          );
        if (!validStream) continue;
        for (const part of moved) {
          if (to.type !== "fill") {
            tree.outputs.push({ ...output, channel: mappedChannel, to: { ...to, part } });
            continue;
          }
          let room = rooms?.get(part);
          if (!room) {
            const item = tree.parts[partIndex(part)]!;
            room = {
              id: part,
              name: item.name,
              geometry: item.geometry,
              transform: compose(getLocalLinkFrames().get(item.link) ?? identity(), item.frameInLink),
              material: item.material,
              attachedBone: null,
            };
            (rooms ??= new Map()).set(part, room);
          }
          const fill = resolveFillOutput(room, to, outputPath, issues, preparedRooms ??= new Map());
          if (fill) tree.outputs.push({ ...output, channel: mappedChannel, to: fill });
        }
      }

      publish("sites", childSiteMaps, tree.sites);
      if (assembly.fragments?.length) {
        const paths: Map<object, readonly (string | number)[]> = new Map();
        const ownedParts: Set<string> = new Set();
        const publishedFragments: Map<string, readonly string[]> = new Map();
        const declarations: IAutoMovieModelFragment[] = [];
        for (const [index, fragment] of assembly.fragments.entries()) {
          const path = [...sourcePath, "fragments", index];
          const parts: string[] = [];
          let sawAbsentCourse: boolean = false;
          let sawNonAbsent: boolean = false;
          for (const [i, use] of fragment.uses.entries()) {
            const name: string = typeof use === "string" ? use : use.use;
            if (absentCourseUses.has(name)) {
              sawAbsentCourse = true;
              continue;
            }
            sawNonAbsent = true;
            const group = children.get(name);
            if (typeof use !== "string" && "fragment" in use) {
              const entries = use.key !== undefined ? [group?.get(use.key)] : group?.values();
              if (!group?.size || !entries) {
                issues.tell("model.fragment", "reference", [...path, "uses", i], "Missing fracture use", name);
                continue;
              }
              for (const entry of entries) {
                if (!entry) {
                  issues.tell("model.fragment", "reference", [...path, "uses", i], "Missing fracture use", name);
                  continue;
                }
                const forwarded: readonly string[] | undefined =
                  childFragmentMaps.get(entry)?.get(use.fragment);
                if (!forwarded) {
                  issues.tell(
                    "model.fragment",
                    "reference",
                    [...path, "uses", i],
                    `Child "${entry.label}" publishes no fragment "${use.fragment}".`,
                    use.fragment,
                  );
                  continue;
                }
                let repeated: boolean = false;
                for (const id of forwarded) {
                  if (ownedParts.has(id)) {
                    repeated = true;
                    break;
                  }
                }
                if (repeated || forwarded.length === 0) {
                  issues.tell(
                    "model.fragment",
                    "reference",
                    [...path, "uses", i],
                    "Missing or repeated fracture use",
                    `${entry.label}:${use.fragment}`,
                  );
                  continue;
                }
                for (const id of forwarded) {
                  ownedParts.add(id);
                  parts.push(id);
                }
              }
              continue;
            }
            const entries = typeof use === "string" ? group?.values() : [group?.get(use.key)];
            if (!group?.size || !entries) {
              issues.tell("model.fragment", "reference", [...path, "uses", i], "Missing fracture use", name);
              continue;
            }
            for (const entry of entries) {
              const ids = entry && childPartIds.get(entry);
              let repeated: boolean = false;
              if (ids) {
                for (const id of ids.values()) {
                  if (ownedParts.has(id)) {
                    repeated = true;
                    break;
                  }
                }
              }
              if (!entry || !ids?.size || repeated) {
                issues.tell("model.fragment", "reference", [...path, "uses", i],
                  "Missing or repeated fracture use", entry?.label ?? name);
                continue;
              }
              for (const id of ids.values()) {
                ownedParts.add(id);
                parts.push(id);
              }
            }
          }
          if (sawAbsentCourse && !sawNonAbsent) continue;
          if (!isRootOccurrence(occPath) && publishedFragments.has(fragment.id)) {
            issues.tell(
              "model.fragment",
              "duplicate",
              [...path, "id"],
              `Duplicate fragment "${fragment.id}".`,
              fragment.id,
            );
          } else {
            publishedFragments.set(fragment.id, parts);
          }
          const row: IAutoMovieModelFragment = {
            id: fragment.id,
            parts,
            ...(fragment.each && { each: fragment.each }),
            ...(fragment.sites && { sites: fragment.sites }),
          };
          paths.set(row, path);
          declarations.push(row);
        }
        if (publishedFragments.size > 0) tree.fragments = publishedFragments;
        if (isRootOccurrence(occPath) && declarations.length > 0) {
          const loose: Set<string> = new Set(tree.looseParts);
          tree.fractures = modelFragments(
            declarations,
            tree.parts.map(({ id }) => ({ id, loose: loose.has(id) })),
            Array.from(tree.sites.keys(), (id) => ({ id })),
            issues,
            (node) => paths.get(node)!,
          );
        }
      }

      // Forward a child's flight (and its fragments when none are restated here) via `flight: { use, key? }`.
      if (assembly.flight !== undefined && "use" in assembly.flight) {
        const flightPath: readonly (string | number)[] = [...sourcePath, "flight"];
        const targetChild: IChildEntry | null = resolveChild(
          { use: assembly.flight.use, name: "", ...(assembly.flight.key !== undefined ? { key: assembly.flight.key } : {}) },
          flightPath,
        );
        if (targetChild) {
          const childFlight = targetChild.subtree.ownFlight;
          if (!childFlight) {
            issues.tell(
              "model.assembly",
              "reference",
              flightPath,
              `Child "${targetChild.label}" declares no flight to forward.`,
              assembly.flight.use,
            );
          } else {
            tree.ownFlight = childFlight;
            if (isRootOccurrence(occPath)) tree.flight = childFlight;
            // Inherit forwarded child fragments when the wrapper declares none of its own.
            if (!assembly.fragments?.length) {
              const childFrags = childFragmentMaps.get(targetChild);
              if (childFrags && childFrags.size > 0) {
                const inherited: IAutoMovieModelFragment[] = [];
                const published: Map<string, readonly string[]> = new Map();
                for (const [fragId, fragParts] of childFrags) {
                  published.set(fragId, fragParts);
                  inherited.push({ id: fragId, parts: [...fragParts] });
                }
                tree.fragments = published;
                if (isRootOccurrence(occPath)) {
                  const loose: Set<string> = new Set(tree.looseParts);
                  tree.fractures = modelFragments(
                    inherited,
                    tree.parts.map(({ id }) => ({ id, loose: loose.has(id) })),
                    Array.from(tree.sites.keys(), (id) => ({ id })),
                    issues,
                    () => flightPath,
                  );
                }
              }
            }
          }
        }
      }

      // State the rest of the rig, now that everything it may name is there.
      const stopLaws: StopLaws | undefined = coupledStops && new Map();
      let strokes: (() => void)[] | undefined;
      const coordinateOf = (name: string): string | null =>
        localJoinLinkIds.get(name) ??
        localChannelIds.get(name) ??
        tree.controls.get(name)?.target ??
        null;
      const axisOf = (name: string): string | undefined =>
        localJoinLinkIds.has(name) || localChannelIds.has(name)
          ? undefined
          : tree.controls.get(name)?.axisId;
      let statedShares: ReadonlyMap<string, string> | undefined;
      if (rig) {
        const rigPath: readonly (string | number)[] = [...sourcePath, "rig"];
        for (const [index, stated] of (rig.materials ?? []).entries()) {
          const path: readonly (string | number)[] = [...rigPath, "materials", index];
          const row: IAutoMovieRigMaterial | undefined = issues.attempt(
            "model.bind",
            path,
            () => bindRow(stated),
          );
          if (row) addRigMaterial(tree, row, path, issues);
        }
        const jointOf = (name: string): string | null => {
          const control: ISubtreeControl | undefined = tree.controls.get(name);
          return localJoinLinkIds.get(name) ??
            (control?.kind === "joint" ? control.target : null);
        };
        const carrierOf = (id: string): string | null => {
          const parent: string | null = tree.links.get(id)?.parent ?? null;
          return parent === tree.rootLink ? null : parent;
        };
        let origin: string | undefined;
        const placedByLabel: Map<string, IPlacedChild> = new Map();
        for (const entry of orderedPlaced)
          if (!placedByLabel.has(entry.child.label))
            placedByLabel.set(entry.child.label, entry);
        const names: IAssemblyNames = {
          coordinate: coordinateOf,
          axis: axisOf,
          link: (name) =>
            jointOf(name) ?? (name === tree.rootLink ? tree.rootLink : null),
          site: (name) => {
            const site: ISubtreeSite | undefined = tree.sites.get(name);
            if (site === undefined) return null;
            if (site.key !== undefined) return site.key;
            const key: string = allocateId(usedNames, name);
            const keyed: ISubtreeSite = { ...site, key };
            tree.keyedSites.set(key, keyed);
            // Another public name of the same site keeps standing for the same one.
            for (const [other, one] of tree.sites)
              if (one === site) tree.sites.set(other, keyed);
            return key;
          },
          end: (name) => {
            const own: string | null = jointOf(name) ?? names.site(name);
            if (own !== null || name !== tree.rootLink) return own;
            if (origin === undefined) {
              origin = allocateId(usedNames, name);
              tree.keyedSites.set(origin, {
                key: origin,
                link: tree.rootLink,
                frame: identity(),
                surface: { type: "point" },
                touches: { type: "point" },
                occurrence: occPath,
              });
            }
            return origin;
          },
          range: (id) =>
            tree.links.get(id)?.joint?.range ??
            tree.channels.get(id)?.range ??
            null,
          parts: partsNamed,
          frame: (id) => {
            const localLinkFrames = getLocalLinkFrames();
            const site: ISubtreeSite | undefined = tree.keyedSites.get(id);
            return site === undefined
              ? localLinkFrames.get(id)!
              : compose(localLinkFrames.get(site.link)!, site.frame);
          },
          joint: (id) => {
            const j: IPartJointInfo | undefined = tree.links.get(id)?.joint;
            return j !== undefined && j.kind !== "ball"
              ? { kind: j.kind, range: j.range, home: j.home }
              : null;
          },
          parent: carrierOf,
          place: (use, contact) => {
            const child: IPlacedChild | undefined = use === null
              ? undefined
              : placedByLabel.get(use);
            if (use !== null && child === undefined) return null;
            const at: Pick<ISubtreePort, "link" | "frame"> | undefined =
              child === undefined
                ? tree.sites.get(contact!)
                : contact === undefined
                  ? { link: child.mountLink, frame: child.rootToMount }
                  : (childSiteMaps.get(child.child)!.get(contact) ??
                    childPortMaps.get(child.child)!.get(contact));
            const link: string | null = at?.link ??
              (use === null ? jointOf(contact!) : null);
            return link === null
              ? null
              : {
                  link: link === tree.rootLink ? null : link,
                  frame: compose(
                    getLocalLinkFrames().get(link)!,
                    at?.frame ?? identity(),
                  ),
                };
          },
          add: (name) => allocateId(usedNames, name),
          courseSites: (name) => {
            if (absentCourseSites.has(name)) return [];
            const keys = tree.courseKeys?.sites?.[name];
            if (!keys) return null;
            const ids: string[] = [];
            for (const key of keys) {
              const resolved = names.site(name + key);
              if (resolved !== null) ids.push(resolved);
            }
            return ids;
          },
          isCourseUse: (name) => courseUses.has(name),
          isAbsentMember: (name) =>
            absentCourseUses.has(name) ||
            absentJoins.has(name) ||
            absentControls.has(name) ||
            absentCourseSites.has(name),
        };
        const { stated, shares } = stateAssemblyRig(
          rig,
          names,
          rigPath,
          bindRow,
          issues,
          () => new Set([...localJoinLinkIds.values(), ...Array.from(tree.controls.values(), ({ target }) => target)]),
          enabled,
        );
        tree.stated.push(stated);
        statedShares = shares;
        const resolved: IAssemblyNames = {
          ...names,
          coordinate: (name) => shares.get(name) ?? coordinateOf(name),
          axis: (name) => (shares.has(name) ? undefined : axisOf(name)),
        };
        const stopped = coupledStops && new Set(coupledStops.map(({ axis }) => axis));
        for (const [index, coupling] of (rig.couplings ?? []).entries()) {
          const path: readonly (string | number)[] = [...rigPath, "couplings", index];
          const row: IAutoMovieRigCoupling | null | undefined = issues.attempt(
            "model.assembly",
            path,
            () => {
              const bound = bindRow(coupling);
              if (stopped && bound.type === "stroke") {
                const leader = resolved.coordinate(bound.leader.of);
                const follower = resolved.coordinate(bound.follower.of);
                if (leader && follower && (stopped.has(leader) ||
                    (bound.travel === undefined && stopped.has(follower)))) {
                  // The ratio needs the final travel. If a stop itself needs
                  // that ratio, its path is circular and has no fixed law.
                  stopLaws!.set(follower, undefined);
                  const position = tree.couplings.length;
                  (strokes ??= []).push(() => {
                    const row = issues.attempt("model.assembly", path, () =>
                      stateAssemblyCoupling(bound, resolved, path, issues));
                    if (row) tree.couplings.splice(position, 0, { row, path });
                  });
                  return null;
                }
              }
              return stateAssemblyCoupling(bound, resolved, path, issues);
            },
          );
          if (row) tree.couplings.push({ row, path });
        }
      }

      // A ball names what narrows its ranges as the rig of its assembly does.
      for (const { joinName, join, path } of edges) {
        const linkId: string | undefined =
          join.type === "ball" ? localJoinLinkIds.get(joinName) : undefined;
        const node: ILinkNode | undefined = linkId === undefined ? undefined : tree.links.get(linkId);
        if (linkId === undefined || node?.joint?.motion === undefined) continue;
        const motion: IAutoMovieRigJointBall = mapBallFreedoms(node.joint.motion, (freedom, own) =>
          renameFreedomLeader(freedom, (coordinate) => {
            if (statedShares?.has(coordinate.of)) {
              issues.tell(
                "model.assembly",
                "unsupported",
                [...path, own, "rangeBy", "coordinate", "of"],
                `The share "${coordinate.of}" is divided among several joints and has no value of its own to narrow the ball "${joinName}", which one joint of the share can do.`,
                coordinate.of,
              );
              return null;
            }
            const named: string | null = coordinateOf(coordinate.of);
            if (named !== null) {
              const axis: string | undefined = coordinate.axis ?? axisOf(coordinate.of);
              return { of: named, ...(axis !== undefined && { axis }) };
            }
            if (absentJoins.has(coordinate.of) === false && absentControls.has(coordinate.of) === false)
              issues.tell(
                "model.assembly",
                "reference",
                [...path, own, "rangeBy", "coordinate", "of"],
                `The assembly has no joint, channel or control "${coordinate.of}" to narrow the ball "${joinName}".`,
                coordinate.of,
              );
            return null;
          }),
        );
        tree.links.set(linkId, { ...node, joint: { ...node.joint, motion } });
      }

      if (coupledStops && stopLaws) {
        for (const { row } of tree.couplings) {
          if (row.type !== "sum" && row.type !== "table") continue;
          const law = readPartLaw(row, ({ of, axis }) => axis === undefined ? of : null);
          if (law && !stopLaws.has(law.id)) stopLaws.set(law.id, law);
        }
        for (const stop of coupledStops) stop.apply(stopLaws);
        // Insert in reverse so each saved row position is still valid.
        if (strokes) for (const state of strokes.reverse()) state();
      }

      // Export public boundaries.
      for (const [boundaryName, ref] of Object.entries(assembly.boundaries ?? {})) {
        const refPath: readonly (string | number)[] = [
          ...sourcePath,
          "boundaries",
          boundaryName,
        ];
        if (!enabled(ref.enabled, refPath) || absentCourseUses.has(ref.use)) {
          omit("boundaries", boundaryName);
          continue;
        }
        const child: IChildEntry | null = resolveChild(ref, refPath);
        if (!child) continue;
        const found: ISubtreeBoundary | undefined = childBoundaryMaps
          .get(child)
          ?.get(ref.name);
        if (!found && child.subtree.absentExports?.boundaries?.includes(ref.name)) {
          omit("boundaries", boundaryName);
          continue;
        }
        if (!found) {
          issues.tell(
            "model.assembly",
            "reference",
            [...refPath, "name"],
            `Child "${child.label}" exposes no boundary "${ref.name}".`,
            ref.name,
          );
          continue;
        }
        tree.boundaries.set(boundaryName, found);
      }

      // Collect visual seams declared on this assembly (realized during appearance / AC23).
      for (const [seamIndex, seam] of (assembly.seams ?? []).entries()) {
        const seamPath: readonly (string | number)[] = [
          ...sourcePath,
          "seams",
          seamIndex,
        ];
        const childA: IChildEntry | null = resolveChild(seam.a, [
          ...seamPath,
          "a",
        ]);
        const childB: IChildEntry | null = resolveChild(seam.b, [
          ...seamPath,
          "b",
        ]);
        const boundA: ISubtreeBoundary | null =
          childA !== null
            ? (childBoundaryMaps.get(childA)?.get(seam.a.name) ?? null)
            : null;
        const boundB: ISubtreeBoundary | null =
          childB !== null
            ? (childBoundaryMaps.get(childB)?.get(seam.b.name) ?? null)
            : null;
        tree.seams.push({
          a: boundA,
          b: boundB,
          policy: seam.policy,
          assembly: occPath,
          sourcePath: seamPath,
        });
      }

      // Read the joints of this assembly only when guides or locally declared bands need them.
      const rawGuides = assembly.guides ?? [];
      const rawBandEntries = Object.entries(assembly.bands ?? {});
      const needsLocalJointIndex: boolean =
        rawGuides.length > 0 ||
        rawBandEntries.some(([, rawBand]) => !isPartRef(rawBand));
      const localLinkParents: Map<string, string | null> = new Map();
      const localJoints: Map<string, IAutoMovieModelProducts.IJoint> = new Map();
      const localHomes: Map<string, number> = new Map();
      if (needsLocalJointIndex) {
        for (const [linkId, node] of tree.links) {
          localLinkParents.set(linkId, node.parent);
          if (node.joint) {
            localHomes.set(linkId, node.joint.home);
            localJoints.set(linkId, assembleJoint(linkId, tree.rootLink, node));
          }
        }
      }

      // Validate guides over active joint strokes.
      for (const [guideIndex, guide] of rawGuides.entries()) {
        const guidePath: readonly (string | number)[] = [
          ...sourcePath,
          "guides",
          guideIndex,
        ];
        const childA: IChildEntry | null = resolveChild(guide.a, [
          ...guidePath,
          "a",
        ]);
        const childB: IChildEntry | null = resolveChild(guide.b, [
          ...guidePath,
          "b",
        ]);
        if (!childA || !childB) continue;
        const portA: ISubtreePort | undefined = childPortMaps
          .get(childA)
          ?.get(guide.a.name);
        const portB: ISubtreePort | undefined = childPortMaps
          .get(childB)
          ?.get(guide.b.name);
        if (!portA) {
          issues.tell(
            "model.assembly",
            "reference",
            [...guidePath, "a", "name"],
            `Child "${childA.label}" exposes no port "${guide.a.name}".`,
            guide.a.name,
          );
          continue;
        }
        if (!portB) {
          issues.tell(
            "model.assembly",
            "reference",
            [...guidePath, "b", "name"],
            `Child "${childB.label}" exposes no port "${guide.b.name}".`,
            guide.b.name,
          );
          continue;
        }
        const gap: number | undefined = issues.attempt(
          "model.bind",
          [...guidePath, "gap"],
          (): number =>
            evaluatePartExpression(guide.gap, values, units, "m"),
        );
        if (gap === undefined) continue;
        const localLinkFrames = getLocalLinkFrames();
        const restA: IAutoMovieTransform = compose(
          localLinkFrames.get(portA.link) ?? identity(),
          portA.frame,
        );
        const restB: IAutoMovieTransform = compose(
          localLinkFrames.get(portB.link) ?? identity(),
          portB.frame,
        );
        validatePartGuide(
          { ...portA, restFrame: restA },
          { ...portB, restFrame: restB },
          gap,
          localJoints,
          localHomes,
          localLinkFrames,
          localLinkParents,
          guidePath,
          issues,
        );
      }

      // Validate and export rolling contact bands.
      for (const [bandName, rawBand] of Object.entries(assembly.bands ?? {})) {
        if ("each" in rawBand) continue;
        const bandPath: readonly (string | number)[] = [
          ...sourcePath,
          "bands",
          bandName,
        ];
        if ("enabled" in rawBand && !enabled(rawBand.enabled, bandPath)) {
          omit("bands", bandName);
          continue;
        }
        if (isPartRef(rawBand)) {
          if (absentCourseUses.has(rawBand.use)) {
            omit("bands", bandName);
            continue;
          }
          const child: IChildEntry | null = resolveChild(rawBand, bandPath);
          if (!child) continue;
          const forwarded: ISubtreeBand | undefined = childBandMaps
            .get(child)
            ?.get(rawBand.name);
          if (!forwarded && child.subtree.absentExports?.bands?.includes(rawBand.name)) {
            omit("bands", bandName);
            continue;
          }
          if (!forwarded) {
            issues.tell(
              "model.assembly",
              "reference",
              [...bandPath, "name"],
              `Child "${child.label}" exposes no rolling band "${rawBand.name}".`,
              rawBand.name,
            );
            continue;
          }
          tree.bands.set(bandName, forwarded);
          continue;
        }

        const boundBand: IAutoMoviePartBand | undefined = issues.attempt(
          "model.bind",
          bandPath,
          (): IAutoMoviePartBand =>
            bindPartPayload<IAutoMoviePartBand>(rawBand, values, units),
        );
        if (!boundBand) continue;
        const atChild: IChildEntry | null = resolveChild(boundBand.at, [
          ...bandPath,
          "at",
        ]);
        if (!atChild) continue;
        const atPort: ISubtreePort | undefined = childPortMaps
          .get(atChild)
          ?.get(boundBand.at.name);
        if (!atPort) {
          issues.tell(
            "model.assembly",
            "reference",
            [...bandPath, "at", "name"],
            `Child "${atChild.label}" exposes no port "${boundBand.at.name}".`,
            boundBand.at.name,
          );
          continue;
        }
        let axisJointId: string | undefined;
        if ("joint" in boundBand.axis) {
          axisJointId = localJoinLinkIds.get(boundBand.axis.joint);
          if (!axisJointId) {
            issues.tell(
              "model.assembly",
              "reference",
              [...bandPath, "axis", "joint"],
              `Assembly has no articulated join "${boundBand.axis.joint}" for rolling band "${bandName}".`,
              boundBand.axis.joint,
            );
            continue;
          }
        } else {
          const axisChild: IChildEntry | null = resolveChild(boundBand.axis, [
            ...bandPath,
            "axis",
          ]);
          if (!axisChild) continue;
          const ctrl: ISubtreeControl | undefined = childControlMaps
            .get(axisChild)
            ?.get(boundBand.axis.name);
          if (!ctrl || ctrl.kind !== "joint") {
            issues.tell(
              "model.assembly",
              "reference",
              [...bandPath, "axis", "name"],
              `Child "${axisChild.label}" exposes no joint control "${boundBand.axis.name}" for rolling band "${bandName}".`,
              boundBand.axis.name,
            );
            continue;
          }
          axisJointId = ctrl.target;
        }
        const jointNode: ILinkNode | undefined = tree.links.get(axisJointId);
        if (!jointNode?.joint) continue;
        if (jointNode.joint.kind === "ball") {
          issues.tell(
            "model.assembly",
            "unsupported",
            [...bandPath, "axis"],
            `Rolling band "${bandName}" requires a hinge join, not ball join "${axisJointId}".`,
            axisJointId,
          );
          continue;
        }
        let resolvedRadius: number;
        if (typeof boundBand.radius === "number") {
          resolvedRadius = boundBand.radius;
        } else {
          const radiusPath: readonly (string | number)[] = [...bandPath, "radius"];
          const radiusChild: IChildEntry | null = resolveChild(
            boundBand.radius,
            radiusPath,
          );
          if (!radiusChild) continue;
          const radiusPort: ISubtreePort | undefined = childPortMaps
            .get(radiusChild)
            ?.get(boundBand.radius.name);
          if (!radiusPort) {
            issues.tell(
              "model.assembly",
              "reference",
              [...radiusPath, "name"],
              `Child "${radiusChild.label}" exposes no port "${boundBand.radius.name}" for rolling band "${bandName}".`,
              boundBand.radius.name,
            );
            continue;
          }
          if (radiusPort.link !== atPort.link) {
            issues.tell(
              "model.assembly",
              "conflict",
              radiusPath,
              `Rolling band "${bandName}" radius port "${boundBand.radius.name}" on link "${radiusPort.link}" must lie on the same rigid link "${atPort.link}" as band port "${boundBand.at.name}".`,
              boundBand.radius.name,
            );
            continue;
          }
          const markInAt: IAutoMovieTransform = compose(
            invertFrame(atPort.frame),
            radiusPort.frame,
          );
          const perpDistance: number = hypotBinary64(
            markInAt.translation.x,
            markInAt.translation.z,
          );
          const reach: number = Math.max(
            Math.abs(atPort.frame.translation.x),
            Math.abs(atPort.frame.translation.y),
            Math.abs(atPort.frame.translation.z),
            Math.abs(radiusPort.frame.translation.x),
            Math.abs(radiusPort.frame.translation.y),
            Math.abs(radiusPort.frame.translation.z),
          );
          const axisTol: number = reach > 0 ? weldDistance(reach) : 0;
          if (perpDistance > axisTol && perpDistance < Infinity) {
            resolvedRadius = perpDistance;
          } else {
            issues.tell(
              "model.assembly",
              "range",
              radiusPath,
              `Rolling band "${bandName}" radius port "${boundBand.radius.name}" lies on or too close to the "${boundBand.at.name}" axis (perpendicular distance ${perpDistance} m).`,
              perpDistance,
            );
            continue;
          }
        }
        let interval: readonly [number, number];
        if ("middle" in boundBand.interval) {
          const { middle, fractions } = boundBand.interval;
          const path = [...bandPath, "interval", "middle"];
          const child = resolveChild(middle, path);
          if (!child) continue;
          const mark = childPortMaps.get(child)?.get(middle.name);
          if (!mark) {
            issues.tell("model.assembly", "reference", [...path, "name"],
              `Child "${child.label}" exposes no port "${middle.name}".`, middle.name);
            continue;
          }
          if (mark.link !== atPort.link) {
            issues.tell("model.assembly", "conflict", path,
              "A rolling band midpoint must lie on the same rigid link as its port.", middle.name);
            continue;
          }
          const axis = rotateVector(atPort.frame.rotation, { x: 0, y: 1, z: 0 });
          const distanceAlong = dot(subtract(mark.frame.translation, atPort.frame.translation), axis);
          interval = [fractions[0] * distanceAlong, fractions[1] * distanceAlong];
        } else interval = boundBand.interval;
        const localLinkFrames = getLocalLinkFrames();
        const portRest: IAutoMovieTransform = compose(
          localLinkFrames.get(atPort.link) ?? identity(),
          atPort.frame,
        );
        const jointRest: IAutoMovieTransform =
          localLinkFrames.get(axisJointId) ?? identity();
        const validated: IAutoMovieGeometryPartCompiled.IBand | null =
          validatePartBand(
            { ...boundBand, radius: resolvedRadius, interval },
            { ...atPort, restFrame: portRest },
            axisJointId,
            jointNode.joint.kind,
            jointRest,
            localLinkParents,
            bandPath,
            issues,
          );
        if (validated) {
          tree.bands.set(bandName, validated);
        }
      }

      if (absentCourseUses.size > 0) tree.absentCourse = true;
      publish("bands", childBandMaps, tree.bands);
      if (Object.keys(absentExports).length) tree.absentExports = absentExports;
      if (isRootOccurrence(occPath) && localJoinLinkIds.size > 0)
        tree.ownLinks = [...localJoinLinkIds.values()];

      return tree;
    }
  });

  if (result.success) return result;
  return {
    success: false,
    value: result.value,
    errors: result.errors,
    ...(result.warnings ? { warnings: result.warnings } : {}),
  };
}

/**
 * Share of a total by which the sum of the parts may miss it. Both may follow from the same
 * sizes by other formulas, and the volume of a thin wall loses digits by its radius over its
 * thickness.
 */
const SAME_MASS: number = 1e-9;

type IPartJointInfo = NonNullable<ILinkNode["joint"]>;

/** A look that some parts leave open, at the first of them. */
interface IUnstatedLook {
  readonly path: readonly (string | number)[];
  readonly names: string[];
}

type ISubtreeMassItem = IAutoMovieGeometryPartCompiled.IMassItem;

/** The order in which `aggregatePartMass` sums what parts weigh. */
function byPart(
  a: Readonly<Record<"partId", string>>, b: Readonly<Record<"partId", string>>,
): number {
  return compareCodeUnits(a.partId, b.partId);
}

type IPendingAllocated = IAutoMovieGeometryPartCompiled.IPendingAllocated;

function mapEdgeRun(
  run: IAutoMoviePartPort.IEdgeRun, x: number, y: number, z: number,
): IAutoMoviePartPort.IEdgeRun {
  const map = ([a, b, c]: readonly [number, number, number]): readonly [number, number, number] =>
    [x * a, y * b, z * c];
  return { from: map(run.from), to: map(run.to) };
}

interface ISubtreePort {
  readonly edgeRun?: IAutoMoviePartPort.IEdgeRun;
  readonly link: string;
  readonly frame: IAutoMovieTransform;
  readonly accepts: IAutoMoviePartPort["accepts"];
  readonly fit?: IAutoMoviePartPort.IFit;
  readonly occurrence: readonly string[];
}

interface ISubtreeControl {
  readonly kind: "joint" | "channel";
  readonly target: string;
  readonly axisId?: string;
  readonly drive: "independent" | "follower" | "passive";
  readonly unit: string;
  readonly range: readonly [number, number] | null;
  readonly home: number;
  readonly occurrence: readonly string[];
}

interface ISubtreeSite {
  readonly carrierPart?: string;
  /** Its name among the links, once a statement for the rig names it. */
  readonly key?: string;
  readonly link: string;
  readonly frame: IAutoMovieTransform;
  readonly surface: IAutoMoviePartSurface["surface"];
  /** Its surface by points, or absent where the stated one has none here. */
  readonly touches?: IAutoMovieModelPlaceSurface;
  readonly width?: number;
  readonly depth?: number;
  readonly height?: number;
  readonly holds?: IAutoMoviePartSurface["holds"];
  readonly load?: number;
  readonly material?: string;
  readonly occurrence: readonly string[];
}

interface ISubtreeLeafMeta {
  readonly shape: IAutoMoviePartLeaf.Shape;
  readonly drawnOnly: boolean;
  readonly hasYield: boolean;
  readonly hasForm: boolean;
  readonly cells: readonly IModelForm[];
  readonly mirror?: readonly [number, number, number];
  readonly scale?: number;
}

type ISubtreeBand = IAutoMovieGeometryPartCompiled.IBand;

/** The detail in which an occurrence is drawn, and whether a use inside the model states it. */
type IDetail = Pick<IAutoMovieGeometryPartCompiled.IOccurrence, "detail" | "detailStated">;

interface ISubtreeBoundary extends IDetail {
  readonly link: string;
  readonly occurrence: readonly string[];
  readonly partIds: readonly string[];
  readonly frameInLink: IAutoMovieTransform;
  readonly boundary: IAutoMoviePartBoundary;
  readonly drawingForm: IAutoMovieModelDrawing["form"] | null;
  readonly deforming: boolean;
  readonly breakable: boolean;
  readonly unmappedImport: boolean;
  readonly mirror?: readonly [number, number, number];
  readonly scale?: number;
  readonly sourcePath: readonly (string | number)[];
}

interface ISubtreeSeam {
  readonly a: ISubtreeBoundary | null;
  readonly b: ISubtreeBoundary | null;
  readonly policy: IAutoMovieGeometryPartCompiled.ISeam["policy"];
  readonly assembly: readonly string[];
  readonly sourcePath: readonly (string | number)[];
}

interface ISubtreeOccurrence extends IDetail {
  readonly continuation?: true;
  readonly measured?: IAutoMovieGeometryPartCompiled.IOccurrence["measured"];
  readonly shape?: IAutoMovieGeometryPartCompiled.IOccurrence["shape"];
  readonly strutWall?: IModelForm["strutWall"];
  readonly path: readonly string[];
  readonly link: string;
  readonly frameInLink: IAutoMovieTransform;
  readonly partIds: readonly string[];
  readonly drawingForm: IAutoMovieModelDrawing["form"] | null;
  readonly requiresDrawing: boolean;
  readonly deforming: boolean;
  readonly drawnOnly: boolean;
  readonly imported?: true;
  readonly mirror?: readonly [number, number, number];
  readonly scale?: number;
  readonly material: string | null;
  readonly sourcePath: readonly (string | number)[];
}

type IBodyGroup = NonNullable<IAutoMovieGeometryPartCompiled["bodyGroups"]>[number];

interface ISubtree {
  /** A surface stop needs its sibling's placement, which is known after the joins. */
  finishSpan?: (lookup: (name: string) => readonly IAutoMoviePhysicalShape[]) => ISubtree;
  partLaws?: AutoMovieGeometryPartLaws.IScope[];
  /** The filling's demanded mount did not resolve to a published port. */
  unmounted?: true;
  bodyGroups?: IBodyGroup[];
  courseKeys?: IAutoMovieGeometryPartCompiled["courseKeys"];
  absentCourse?: true;
  absentCourseKeys?: IAutoMovieGeometryPartCompiled["absentCourseKeys"];
  absentExports?: IAutoMovieGeometryPartCompiled["absentExports"];
  ownLinks?: readonly string[];
  fragments?: Map<string, readonly string[]>;
  looseParts?: string[];
  fractures?: IAutoMovieCompiledModel["fractures"];
  readonly rootLink: string;
  readonly links: Map<string, ILinkNode>;
  readonly parts: ISubtreePart[];
  readonly massItems: ISubtreeMassItem[];
  readonly pendingAllocated: IPendingAllocated[];
  readonly ports: Map<string, ISubtreePort>;
  readonly controls: Map<string, ISubtreeControl>;
  readonly sites: Map<string, ISubtreeSite>;
  readonly bands: Map<string, ISubtreeBand>;
  readonly boundaries: Map<string, ISubtreeBoundary>;
  readonly seams: ISubtreeSeam[];
  readonly occurrences: ISubtreeOccurrence[];
  readonly channels: Map<string, IAutoMovieGeometryPartCompiled.IChannel>;
  readonly couplings: {
    readonly row: IAutoMovieRigCoupling;
    readonly path: readonly (string | number)[];
  }[];
  readonly outputs: IAutoMovieModelOutput[];
  readonly lights: ISubtreeLight[];
  readonly lines: IPartLineSpec[];
  readonly webs: IPartWebSpec[];
  readonly materials: IAutoMovieMaterial[];
  readonly images: IAutoMovieImage[];
  /** What it states for its rig beside channels, couplings and materials. */
  readonly stated: IAutoMovieModelProducts.IStatedRig[];
  /** The sites that `stated` names, by their names among the links. */
  readonly keyedSites: Map<string, ISubtreeSite>;
  /** The stated materials of its rig, which keep their names. */
  readonly rigMaterials: Map<string, IStatedMaterial>;
  /** Validated part yields keyed by local compiled part id. */
  readonly yields: Map<string, IAutoMovieModelYield>;
  /** Internal hold frames created by fixed joins fastening cords or sheets. */
  readonly yieldHolds: Map<string, ISubtreeYieldHold>;
  /** Changing solid descriptors from leaf forms with `follows`. */
  readonly forms: ISubtreeForm[];
  /** Disjoint drawing groups collected from keyed paint zones and face layers (#8822). */
  drawingGroups?: IAutoMovieGeometryPartCompiled.IDrawingGroup[];
  /** How this part or assembly flies if referenced by a wrapper assembly. */
  ownFlight?: Pick<IAutoMovieCompiledModel, "restitution" | "drag" | "contact">;
  /** How it flies, where it is the root of the model. Absent, that is unknown. */
  flight?: Pick<IAutoMovieCompiledModel, "restitution" | "drag" | "contact">;
  /** Direct solid leaf metadata retained for enclosing assembly bends and covers. */
  leafMeta?: ISubtreeLeafMeta;
}

interface ISubtreeForm {
  readonly link: string;
  readonly partIds: readonly string[];
  readonly solidId: string;
  readonly material: string;
  readonly frameInLink: IAutoMovieTransform;
  readonly mirror?: "x" | "y" | "z";
  readonly channel: string;
  readonly mass: "kept" | "volume";
  readonly restVolume: number;
  readonly rows: readonly IAutoMovieRigForm.IRow[];
}

interface IStatedMaterial {
  readonly row: IAutoMovieRigMaterial;
  readonly path: readonly (string | number)[];
}

interface ISubtreeLight {
  readonly link: string;
  readonly light: IAutoMovieLight;
}

interface ISubtreeYieldHold {
  readonly surface?: IAutoMovieModelPlaceSurface;
  readonly link: string;
  readonly frame: IAutoMovieTransform;
  readonly carrierPart?: string;
  readonly occurrence: readonly string[];
}

interface IChildEntry {
  readonly useName: string;
  readonly copyKey: string | undefined;
  readonly label: string;
  readonly sourcePath: readonly (string | number)[];
  subtree: ISubtree;
  readonly useShare?: number;
  readonly rawCopyFrame?: IAutoMoviePartDeclaredFrame;
  readonly fromCourse?: true;
  readonly chainedCourse?: true;
  readonly courseFrame?: IAutoMovieTransform;
  readonly courseTravel?: ICourseTravel;
}

interface ICourseTravel {
  readonly copyIndex: number;
  readonly closed: boolean;
  readonly by: string;
  readonly stations: ReturnType<typeof travelPlaces>;
  readonly path: readonly (string | number)[];
  /** Frame of the copy at rest in the assembly. */
  readonly frame: IAutoMovieTransform;
  /** What the names of its joints begin with. */
  readonly idPrefix: string;
  /** The copy in which this one travels, for links that share their ends. */
  readonly before?: ICourseTravel;
}

interface IPlacedChild {
  readonly child: IChildEntry;
  readonly mountLink: string;
  readonly rootToMount: IAutoMovieTransform;
  readonly linkMap: Map<string, string>;
}

interface IBoundPort {
  readonly frame: IAutoMovieTransform;
  readonly accepts: IAutoMoviePartPort["accepts"];
  readonly fit?: IAutoMoviePartPort.IFit;
}

interface IResolvedAxisSpec {
  readonly kind: "hinge" | "slide" | "ball";
  readonly unit: "deg" | "m";
  readonly range: readonly [number, number] | null;
  readonly home: number;
  readonly motion?: IAutoMovieRigJointBall;
  readonly drive: "independent" | "follower" | "passive";
  readonly explicitDrive?: "independent" | "follower" | "passive";
}

interface IResolvedJoinEdge {
  readonly joinName: string;
  readonly join: IAutoMoviePartFixed | IAutoMoviePartAxis | IAutoMoviePartBall;
  readonly fromChild: IChildEntry;
  readonly fromPort: ISubtreePort;
  readonly toChild: IChildEntry;
  readonly toPort: ISubtreePort;
  readonly path: readonly (string | number)[];
  readonly axisSpec?: IResolvedAxisSpec;
}

/**
 * Rebase a cached path-independent course copy subtree from `oldLabel` to `newLabel` at
 * occurrence index `prefixLen`, sharing all immutable geometry, meshes, cells, solids,
 * materials, images, links, couplings, and rig tables across copies.
 */
function rebaseCourseSubtree(
  sub: ISubtree,
  oldLabel: string,
  newLabel: string,
  prefixLen: number,
): ISubtree {
  const occMemo: Map<readonly string[], readonly string[]> = new Map();
  const rebaseOcc = (occ: readonly string[]): readonly string[] => {
    const cached = occMemo.get(occ);
    if (cached !== undefined) return cached;
    if (occ.length <= prefixLen || occ[prefixLen] !== oldLabel) {
      occMemo.set(occ, occ);
      return occ;
    }
    const next: string[] = occ.slice();
    next[prefixLen] = newLabel;
    occMemo.set(occ, next);
    return next;
  };

  let idMap: Map<string, string> | undefined;
  let coverPrefix: readonly [string, string] | undefined;
  const parts: ISubtreePart[] = sub.parts.map((p): ISubtreePart => {
    const occurrence = rebaseOcc(p.occurrence);
    if (p.occurrence.length !== prefixLen + 1) {
      return occurrence === p.occurrence ? p : { ...p, occurrence };
    }
    idMap ??= new Map();
    const newId: string =
      sub.parts.length === 1 ? newLabel : JSON.stringify([newLabel, p.featureIndex]);
    idMap.set(p.id, newId);
    if (coverPrefix === undefined) coverPrefix = [`${p.id}#cover-`, `${newId}#cover-`];
    const solids: readonly IAutoMoviePhysicalShape[] =
      p.solids.length === 0
        ? p.solids
        : p.solids.map((s) => (s.id === p.id ? { ...s, id: newId } : s));
    return {
      ...p,
      id: newId,
      name: newLabel,
      solids,
      occurrence,
    };
  });

  const remapPartId = (pid: string): string => {
    if (!idMap) return pid;
    const direct = idMap.get(pid);
    if (direct !== undefined) return direct;
    if (coverPrefix !== undefined && pid.startsWith(coverPrefix[0])) {
      return coverPrefix[1] + pid.slice(coverPrefix[0].length);
    }
    return pid;
  };

  const massItems: ISubtreeMassItem[] =
    idMap === undefined
      ? sub.massItems
      : sub.massItems.map((m) => {
          const partId = remapPartId(m.partId);
          return partId === m.partId ? m : { ...m, partId };
        });

  const pendingAllocated: IPendingAllocated[] =
    idMap === undefined
      ? sub.pendingAllocated
      : sub.pendingAllocated.map((pend) => ({
          ...pend,
          cells: pend.cells.map((cell) => {
            const partId = remapPartId(cell.partId);
            return partId === cell.partId ? cell : { ...cell, partId };
          }),
        }));

  const yields: Map<string, IAutoMovieModelYield> =
    idMap === undefined || sub.yields.size === 0
      ? sub.yields
      : (() => {
          const next = new Map<string, IAutoMovieModelYield>();
          for (const [k, v] of sub.yields) next.set(remapPartId(k), v);
          return next;
        })();

  const looseParts: string[] | undefined =
    sub.looseParts === undefined
      ? undefined
      : idMap === undefined
        ? sub.looseParts
        : sub.looseParts.map(remapPartId);

  const ports: Map<string, ISubtreePort> = new Map();
  for (const [k, v] of sub.ports) {
    const occurrence = rebaseOcc(v.occurrence);
    ports.set(k, occurrence === v.occurrence ? v : { ...v, occurrence });
  }

  const controls: Map<string, ISubtreeControl> =
    sub.controls.size === 0
      ? sub.controls
      : (() => {
          const next = new Map<string, ISubtreeControl>();
          for (const [k, v] of sub.controls) {
            const occurrence = rebaseOcc(v.occurrence);
            next.set(k, occurrence === v.occurrence ? v : { ...v, occurrence });
          }
          return next;
        })();

  function rebaseSites(source: Map<string, ISubtreeSite>): Map<string, ISubtreeSite> {
    if (!source.size) return source;
    const next = new Map<string, ISubtreeSite>();
    for (const [name, site] of source) {
      const occurrence = rebaseOcc(site.occurrence);
      const carrier = site.carrierPart === undefined ? undefined : remapPartId(site.carrierPart);
      next.set(name, occurrence === site.occurrence && carrier === site.carrierPart ? site : {
        ...site, occurrence, ...(carrier !== undefined && { carrierPart: carrier }),
      });
    }
    return next;
  }
  const sites = rebaseSites(sub.sites);
  const keyedSites = rebaseSites(sub.keyedSites);

  const bands: Map<string, ISubtreeBand> =
    sub.bands.size === 0
      ? sub.bands
      : (() => {
          const next = new Map<string, ISubtreeBand>();
          for (const [k, v] of sub.bands) {
            const occurrence = rebaseOcc(v.occurrence);
            next.set(k, occurrence === v.occurrence ? v : { ...v, occurrence });
          }
          return next;
        })();

  const rebaseBoundary = (bn: ISubtreeBoundary): ISubtreeBoundary => {
    const occurrence = rebaseOcc(bn.occurrence);
    const partIds = idMap === undefined ? bn.partIds : bn.partIds.map(remapPartId);
    return occurrence === bn.occurrence && partIds === bn.partIds
      ? bn
      : { ...bn, occurrence, partIds };
  };

  const boundaries: Map<string, ISubtreeBoundary> =
    sub.boundaries.size === 0
      ? sub.boundaries
      : (() => {
          const next = new Map<string, ISubtreeBoundary>();
          for (const [k, v] of sub.boundaries) next.set(k, rebaseBoundary(v));
          return next;
        })();

  const seams: ISubtreeSeam[] =
    sub.seams.length === 0
      ? sub.seams
      : sub.seams.map((s) => ({
          ...s,
          a: s.a ? rebaseBoundary(s.a) : null,
          b: s.b ? rebaseBoundary(s.b) : null,
          assembly: rebaseOcc(s.assembly),
        }));

  const occurrences: ISubtreeOccurrence[] = sub.occurrences.map((occ) => {
    const path = rebaseOcc(occ.path);
    const partIds = idMap === undefined ? occ.partIds : occ.partIds.map(remapPartId);
    return path === occ.path && partIds === occ.partIds
      ? occ
      : { ...occ, path, partIds };
  });

  const yieldHolds: Map<string, ISubtreeYieldHold> =
    sub.yieldHolds.size === 0
      ? sub.yieldHolds
      : (() => {
          const next = new Map<string, ISubtreeYieldHold>();
          for (const [k, v] of sub.yieldHolds) {
            const occurrence = rebaseOcc(v.occurrence);
            const carrierPart =
              v.carrierPart !== undefined ? remapPartId(v.carrierPart) : undefined;
            next.set(k, {
              ...v,
              occurrence,
              ...(carrierPart !== undefined ? { carrierPart } : {}),
            });
          }
          return next;
        })();

  const rebaseLineAnchor = (anchor: IPartLineSpec.IAnchor): IPartLineSpec.IAnchor => {
    const occurrence = rebaseOcc(anchor.occurrence);
    return occurrence === anchor.occurrence ? anchor : { ...anchor, occurrence };
  };

  const lines: IPartLineSpec[] =
    sub.lines.length === 0
      ? sub.lines
      : sub.lines.map((line) => ({
          ...line,
          from: rebaseLineAnchor(line.from),
          to: rebaseLineAnchor(line.to),
          ...(line.through !== undefined
            ? {
                through: line.through.map((pass) => ({
                  ...pass,
                  at: rebaseLineAnchor(pass.at),
                })),
              }
            : {}),
        }));

  const drawingGroups: IAutoMovieGeometryPartCompiled.IDrawingGroup[] | undefined =
    sub.drawingGroups === undefined
      ? undefined
      : sub.drawingGroups.map((g) => {
          const occurrence = rebaseOcc(g.occurrence);
          return occurrence === g.occurrence ? g : { ...g, occurrence };
        });

  return {
    ...sub,
    ...(sub.partLaws && { partLaws: sub.partLaws.map((scope) => ({ ...scope, path: rebaseOcc(scope.path) })) }),
    parts,
    massItems,
    pendingAllocated,
    ports,
    controls,
    sites,
    keyedSites,
    bands,
    boundaries,
    seams,
    occurrences,
    yields,
    yieldHolds,
    lines,
    ...(looseParts !== undefined ? { looseParts } : {}),
    ...(drawingGroups !== undefined ? { drawingGroups } : {}),
  };
}

/**
 * Align a resolved frame's `+Y` to an outward surface `normal`, projecting the frame's
 * `+X` onto the tangent plane or preserving its `+Z` when `+X` is parallel to `normal`.
 */
function alignFrameToOutwardNormal(
  frame: IAutoMovieTransform,
  normal: IAutoMovieVector3,
): IAutoMovieTransform {
  const n: IAutoMovieVector3 = normalize(normal);
  const authoredX: IAutoMovieVector3 = rotateVector(frame.rotation, { x: 1, y: 0, z: 0 });
  const perpX: IAutoMovieVector3 = subtract(authoredX, scale(n, dot(authoredX, n)));
  if (hypotBinary64(perpX.x, perpX.y, perpX.z) > 1e-9) {
    return facing(frame.translation, n, perpX);
  }
  const authoredZ: IAutoMovieVector3 = rotateVector(frame.rotation, { x: 0, y: 0, z: 1 });
  const perpZ: IAutoMovieVector3 = subtract(authoredZ, scale(n, dot(authoredZ, n)));
  return facing(frame.translation, n, cross(n, perpZ));
}

/** Address a finding on the authored use. The assembly traversal otherwise
 * names children relative to the part, omitting its wrapper. Consume the
 * literal use name with its field even when the name itself is "uses". */
function authoredUsePath(path: readonly (string | number)[]): readonly (string | number)[] {
  const result: (string | number)[] = [];
  for (let i = 0; i < path.length; ++i) {
    if (path[i] === "uses") result.push("part", "uses", path[++i]!);
    else result.push(path[i]!);
  }
  return result;
}

/** Whether an occurrence is the model itself and no part of an assembly in it. */
function isRootOccurrence(occPath: readonly string[]): boolean {
  return occPath.length === 1;
}

function emptySubtree(read?: (owner: ISubtree) => ISubtreePart[]): ISubtree {
  let parts: ISubtreePart[] | undefined;
  const rootLink: string = "root";
  return {
    rootLink,
    links: new Map([[rootLink, { parent: null, restInParent: identity() }]]),
    get parts(): ISubtreePart[] {
      return (parts ??= read?.(this) ?? []);
    },
    massItems: [],
    pendingAllocated: [],
    ports: new Map(),
    controls: new Map(),
    sites: new Map(),
    bands: new Map(),
    boundaries: new Map(),
    seams: [],
    occurrences: [],
    channels: new Map(),
    couplings: [],
    outputs: [],
    lights: [],
    lines: [],
    webs: [],
    materials: [],
    images: [],
    stated: [],
    keyedSites: new Map(),
    rigMaterials: new Map(),
    yields: new Map(),
    yieldHolds: new Map(),
    forms: [],
  };
}

/** Fixed joins merge links. Only a port of the yielding leaf can fasten it or load it. */
function indexLinkParts(sub: ISubtree) {
  const links = new Map<string, { carrier: ISubtreePart; limp?: Map<string, ISubtreePart[]> }>();
  for (const part of sub.parts) {
    let entry = links.get(part.link);
    if (!entry) links.set(part.link, entry = { carrier: part });
    const give = sub.yields.get(part.id);
    if (!give && sub.yields.has(entry.carrier.id)) entry.carrier = part;
    if (give?.type !== "cord" && give?.type !== "sheet") continue;
    entry.limp ??= new Map();
    const byLeaf = entry.limp;
    const key: string = JSON.stringify(part.occurrence);
    const pieces: ISubtreePart[] | undefined = byLeaf.get(key);
    if (pieces) pieces.push(part);
    else byLeaf.set(key, [part]);
  }
  return links;
}

/** A stated surface beside the same one by its points. One that has none here is told. */
function touchOf(
  surface: IAutoMoviePartSurface["surface"],
  path: readonly (string | number)[],
  issues: ModelIssues,
): Pick<ISubtreeSite, "surface" | "touches"> {
  const touches: IAutoMovieModelPlaceSurface | undefined = surface &&
    issues.attempt("model.assembly", [...path, "surface"], () =>
      partSurface(surface),
    );
  return { surface, ...(touches === undefined ? {} : { touches }) };
}

/**
 * The surface of a supplied site: the stated one, or a patch of its outline or its sizes. One
 * that states none of them touches with the face of its link in its plane.
 */
function importedTouch(
  { surface, outline, width, depth }: IAutoMovieModelPlace,
): Pick<ISubtreeSite, "surface" | "touches"> {
  const touches: IAutoMovieModelPlaceSurface | undefined = surface ??
    (outline !== undefined
      ? { type: "patch", outline: outline.map(({ x, z }) => ({ x, z })) }
      : width !== undefined && depth !== undefined
        ? partSurface({ type: "rectangle", width, depth })
        : undefined);
  return touches === undefined ? { surface: { type: "point" } } : { surface: touches, touches };
}

/** Keep a stated material. The same name means the same matter in the whole model. */
function addRigMaterial(
  tree: ISubtree,
  row: IAutoMovieRigMaterial,
  path: readonly (string | number)[],
  issues: ModelIssues,
): void {
  const known: IStatedMaterial | undefined = tree.rigMaterials.get(row.id);
  if (known === undefined) tree.rigMaterials.set(row.id, { row, path });
  else if (digestPlainContent(known.row) !== digestPlainContent(row))
    issues.tell(
      "model.assembly",
      "conflict",
      path,
      `The rig material "${row.id}" is stated with other numbers at ${JSON.stringify(known.path)}, which count.`,
      row.id,
    );
}

/** What the whole model states for its rig, with each named site under its public name. */
function publishStatedRig(
  tree: ISubtree,
  couplings: readonly IAutoMovieRigCoupling[],
): IAutoMovieModelProducts.IStatedRig {
  const sites: IAutoMovieModelProducts.IStatedSite[] = [];
  /** A link keeps a name that a site has too, so that site goes by its other name. */
  const open: readonly (readonly [string, ISubtreeSite])[] =
    [...tree.sites].filter(([name]) => !tree.links.has(name));
  for (const [name, site] of open)
    if (site.material !== undefined || site.load !== undefined) sites.push(stateSite(name, site));
  const publicNames: Map<string, string> = new Map();
  for (const [name, { key }] of open)
    if (key !== undefined && !publicNames.has(key)) publicNames.set(key, name);
  for (const [key, site] of tree.keyedSites)
    if (!publicNames.has(key)) sites.push(stateSite(key, site));
  const still = rigidFrame(identity());
  const joined: IAutoMovieModelProducts.IStatedRig | null = joinStatedRigs([
    ...(sites.length > 0 ? [{ sites }] : []),
    ...(couplings.length > 0 ? [{ couplings }] : []),
    ...tree.stated,
  ]);
  return {
    ...(joined &&
      nestStatedRig(
        {
          stated: joined,
          root: tree.rootLink,
          rename: (id, space) =>
            space === "member" ? (publicNames.get(id) ?? id) : id,
        },
        tree.rootLink,
        still,
        still,
      )),
    ...(tree.rigMaterials.size > 0
      ? { materials: [...tree.rigMaterials.values()].map(({ row }) => row) }
      : {}),
  };
}

function stateSite(
  id: string,
  { link, frame, touches, holds, material, load }: ISubtreeSite,
): IAutoMovieModelProducts.IStatedSite {
  const { frame: laid, ...surface } = touches ?? { type: "point" as const };
  const own: IAutoMovieRigidTransform = rigidFrame(frame);
  return {
    id,
    on: {
      type: "link",
      id: link,
      frame: laid === undefined ? own : prepareCompose(own)(laid),
    },
    ...(touches === undefined ? {} : { surface }),
    ...(holds === undefined ? {} : { holds }),
    ...(load === undefined ? {} : { load }),
    ...(material === undefined ? {} : { material }),
  };
}

/** A shared local shape can be reflected in different planes in one assembly. */
function preparePartReflection(): typeof mirrorPartGeometry {
  type Reflected = ReturnType<typeof mirrorPartGeometry>;
  const cache = new Map<readonly IAutoMoviePhysicalShape[], {
    readonly geometry: ISubtreePart["geometry"];
    readonly cell: ISubtreePart["cell"];
    readonly result: Partial<Record<"x" | "y" | "z", Reflected>>;
  }>();
  return (geometry, cell, solids, across) => {
    let known = cache.get(solids);
    if (!known || known.geometry !== geometry || known.cell !== cell)
      cache.set(solids, known = { geometry, cell, result: {} });
    known.result[across] ??= mirrorPartGeometry(geometry, cell, solids, across);
    return known.result[across];
  };
}

function rigidFrame(
  { translation, rotation }: IAutoMovieTransform,
): IAutoMovieRigidTransform {
  return { position: translation, rotation };
}

/** Convert immutable compiled properties to link coordinates once per referenced record. */
function prepareCompiledParts(compiled: IAutoMovieGeometryPartCompiled) {
  const rootLink = compiled.rootLink;
  const unknown = new Set(compiled.unknownMass ?? compiled.unweighed);
  const unweighed = new Set(compiled.unweighed);
  const parts: Omit<ISubtreePart, "sourcePath">[] = [];
  const massItems: Omit<ISubtreeMassItem, "path">[] = [];
  const frames = new Map<string, IAutoMovieTransform>();
  const invLinkCache: Map<
    string,
    {
      readonly invLink: IAutoMovieTransform;
      readonly toLink: ReturnType<typeof prepareCompose>;
      readonly toPoint: ReturnType<typeof preparePoint>;
    }
  > = new Map();
  const getInvLink = (link: string) => {
    let cached = invLinkCache.get(link);
    if (cached === undefined) {
      const linkFrame: IAutoMovieTransform = compiled.linkFrames[link] ?? identity();
      const invLink: IAutoMovieTransform = invertFrame(linkFrame);
      const rigid = { position: invLink.translation, rotation: invLink.rotation };
      cached = {
        invLink,
        toLink: prepareCompose(rigid),
        toPoint: preparePoint(rigid),
      };
      invLinkCache.set(link, cached);
    }
    return cached;
  };
  for (const [index, part] of compiled.model.parts.entries()) {
    // Assembly publishes features in part order. Their source records keep
    // occurrence names separate from the generated names of pattern cells.
    const source = compiled.features[index]?.source;
    const link: string = compiled.links[part.id] ?? rootLink;
    const { invLink, toLink } = getInvLink(link);
    const frameInLink: IAutoMovieTransform = compose(
      invLink,
      part.transform ?? identity(),
    );
    const partSolids: readonly IAutoMoviePhysicalShape[] = Object.hasOwn(
      compiled.solids,
      part.id,
    )
      ? compiled.solids[part.id]!.map((s) => ({
          ...s,
          transform: toLink(s.transform),
        }))
      : [];
    if (compiled.model.spans.length) frames.set(part.id, frameInLink);
    parts.push({
      id: part.id,
      name: part.name ?? part.id,
      link,
      frameInLink,
      geometry: part.geometry,
      material: part.material,
      surface: Object.hasOwn(compiled.model.surfaces, part.id)
        ? compiled.model.surfaces[part.id]!
        : null,
      cell: compiled.model.cells.get(part.id) ?? null,
      ...(Object.hasOwn(compiled.model.stems, part.id) && { stem: compiled.model.stems[part.id] }),
      solids: partSolids,
      drawnOnly: unweighed.has(part.id) && partSolids.length === 0 && !unknown.has(part.id),
      weightless: !unknown.has(part.id) && unweighed.has(part.id),
      featureIndex: typeof source?.feature === "number" ? source.feature : 0,
      ...(source?.feature !== undefined && { feature: source.feature }),
      occurrence: source?.path.slice(1) ?? [part.id],
    });
  }
  // Deferred rows already live in the link frame. Do not round-trip
  // their centres or axes through world coordinates at each reference.
  if (compiled.deferredMass) return { parts, massItems: compiled.deferredMass, frames };
  for (const [partId, moment] of Object.entries(compiled.moments)) {
    const link: string = compiled.links[partId] ?? rootLink;
    const { invLink, toPoint } = getInvLink(link);
    massItems.push({
      partId,
      link,
      mass: moment.mass,
      localCom: toPoint(moment.centerOfMass),
      inertia: moment.inertia,
      localInertiaRotation: multiply(invLink.rotation, moment.inertiaRotation),
    });
  }

  return { parts, massItems, frames };
}

function subtreeFromCompiled(
  compiled: IAutoMovieGeometryPartCompiled,
  prepared: ReturnType<typeof prepareCompiledParts>,
  occPath: readonly string[],
  sourcePath: readonly (string | number)[],
  around: IDetail,
  issues: ModelIssues,
): ISubtree {
  const tree: ISubtree = emptySubtree();
  if (compiled.partLaws)
    tree.partLaws = compiled.partLaws.map((scope) => ({
      ...scope,
      path: [...occPath, ...scope.path.slice(1)],
      source: [...sourcePath, ...scope.source.slice(1)],
    }));
  const drawnIn = ({ detail, detailStated }: IDetail): IDetail =>
    detailStated ? { detail, detailStated } : around;
  const rootLink: string = compiled.rootLink;
  if (
    compiled.model.restitution !== null ||
    compiled.model.drag !== null ||
    compiled.model.contact !== null
  ) {
    tree.ownFlight = compiled.model;
  }
  if (isRootOccurrence(occPath)) {
    tree.flight = compiled.model;
    tree.fractures = compiled.model.fractures;
    if (compiled.ownLinks) tree.ownLinks = compiled.ownLinks;
  }
  if (compiled.model.fractures.length > 0) {
    const fMap: Map<string, readonly string[]> = new Map();
    for (const f of compiled.model.fractures) fMap.set(f.id, f.parts);
    tree.fragments = fMap;
  }
  if (compiled.courseKeys) tree.courseKeys = compiled.courseKeys;
  if (compiled.absentCourseKeys) tree.absentCourseKeys = compiled.absentCourseKeys;
  if (compiled.absentExports) tree.absentExports = compiled.absentExports;
  if (compiled.absentCourse) tree.absentCourse = true;
  if (compiled.bodyGroups) tree.bodyGroups = [...compiled.bodyGroups];
  if (compiled.looseParts) tree.looseParts = [...compiled.looseParts];
  tree.links.clear();
  tree.links.set(rootLink, { parent: null, restInParent: identity() });
  for (const joint of compiled.joints) {
    if (joint.kind === "ball" && joint.motion?.type === "ball") {
      tree.links.set(joint.id, {
        parent: joint.parent ?? rootLink,
        restInParent: joint.rest,
        joint: {
          id: joint.id,
          kind: "ball",
          unit: "deg",
          range: null,
          home: 0,
          motion: joint.motion,
          drive: compiled.jointDrives[joint.id] ?? "independent",
          path: sourcePath,
        },
      });
      continue;
    }
    const axis = joint.axes[0]!;
    tree.links.set(joint.id, {
      parent: joint.parent ?? rootLink,
      restInParent: joint.rest,
      joint: {
        id: joint.id,
        kind: joint.kind === "slider" ? "slide" : "hinge",
        unit: axis.unit === "m" ? "m" : "deg",
        range: axis.range,
        home: compiled.jointHomes[joint.id] ?? 0,
        drive: compiled.jointDrives[joint.id] ?? "independent",
        path: sourcePath,
      },
    });
  }
  for (const part of prepared.parts)
    tree.parts.push({ ...part, occurrence: [...occPath, ...part.occurrence], sourcePath });
  for (const item of prepared.massItems)
    tree.massItems.push({ ...item, path: sourcePath });
  for (const pending of compiled.pendingAllocated ?? [])
    tree.pendingAllocated.push({
      ...pending,
      path: [...sourcePath, "part", ...pending.path.slice(1)],
    });
  for (const [name, port] of Object.entries(compiled.ports)) {
    tree.ports.set(name, {
      link: port.link,
      frame: port.frame,
      accepts: port.accepts,
      ...(port.fit !== undefined ? { fit: port.fit } : {}),
        ...(port.edgeRun && { edgeRun: port.edgeRun }),
      occurrence: [...occPath, ...port.occurrence.slice(1)],
    });
  }
  for (const [name, ctrl] of Object.entries(compiled.controls)) {
    tree.controls.set(name, {
      kind: ctrl.kind,
      target: ctrl.target,
      ...(ctrl.axisId !== undefined ? { axisId: ctrl.axisId } : {}),
      drive: ctrl.drive,
      unit: ctrl.unit,
      range: ctrl.range,
      home: ctrl.home,
      occurrence: [...occPath, ...ctrl.occurrence.slice(1)],
    });
  }
  const {
    channels: _channels,
    couplings,
    materials,
    sites,
    ...others
  } = compiled.statedRig ?? {};
  for (const row of materials ?? []) addRigMaterial(tree, row, sourcePath, issues);
  // Sites stand by themselves only where the rig names one that is not public.
  const named: ReadonlySet<string> = new Set([
    ...(others.ends ?? []).map(({ site }) => site),
    ...(couplings ?? []).flatMap((row) =>
      row.type === "loop" ? [row.a, row.b] : []),
    ...(others.relations ?? []).flatMap((row) =>
      row.type === "covered" ? [row.of, row.on] : []),
    ...(others.restPairs ?? []).flatMap(({ from, to }) => [from, to]),
    ...(others.symmetries ?? []).flatMap(({ parts }) =>
      parts.flatMap(({ from, to }) => [from, to])),
    ...(others.landmarks ?? []).flatMap(({ points }) =>
      points.flatMap(({ source }) =>
        source.flatMap((one) => (one.type === "surface" ? [] : [one.joint])))),
  ]);
  const inner: readonly IAutoMovieModelProducts.IStatedSite[] = (sites ?? [])
    .filter(({ id }) => !Object.hasOwn(compiled.sites, id));
  if (Object.keys(others).length > 0 || inner.length > 0)
    tree.stated.push({ ...others, ...(inner.length > 0 ? { sites: inner } : {}) });
  const contactPartById: Map<string, string> = new Map(
    compiled.contacts.map((c): [string, string] => [c.id, c.part]),
  );
  for (const [name, site] of Object.entries(compiled.sites)) {
    const carrierPart = contactPartById.get(name);
    const placed: ISubtreeSite = {
      ...(carrierPart && { carrierPart }),
      ...(named.has(name) && !tree.links.has(name) ? { key: name } : {}),
      link: site.link,
      frame: site.frame,
      ...touchOf(site.surface, sourcePath, issues),
      ...(site.width !== undefined ? { width: site.width } : {}),
      ...(site.depth !== undefined ? { depth: site.depth } : {}),
      ...(site.height !== undefined ? { height: site.height } : {}),
      ...(site.holds !== undefined ? { holds: site.holds } : {}),
      ...(site.load !== undefined ? { load: site.load } : {}),
      ...(site.material !== undefined ? { material: site.material } : {}),
      occurrence: [...occPath, ...site.occurrence.slice(1)],
    };
    tree.sites.set(name, placed);
    if (placed.key !== undefined) tree.keyedSites.set(placed.key, placed);
  }
  for (const [name, band] of Object.entries(compiled.bands)) {
    tree.bands.set(name, {
      ...band,
      occurrence: [...occPath, ...band.occurrence.slice(1)],
    });
  }
  for (const [name, bn] of Object.entries(compiled.boundaries)) {
    tree.boundaries.set(name, {
      link: bn.link,
      occurrence: [...occPath, ...bn.occurrence.slice(1)],
      partIds: bn.partIds,
      frameInLink: bn.frameInLink,
      ...drawnIn(bn),
      boundary: bn.boundary,
      drawingForm: bn.drawingForm,
      deforming: bn.deforming,
      breakable: bn.breakable,
      unmappedImport: bn.unmappedImport,
      ...(bn.mirror !== undefined ? { mirror: bn.mirror } : {}),
      ...(bn.scale !== undefined ? { scale: bn.scale } : {}),
      sourcePath: bn.sourcePath,
    });
  }
  for (const seam of compiled.seams) {
    tree.seams.push({
      a: seam.a ? { ...seam.a, ...drawnIn(seam.a), occurrence: [...occPath, ...seam.a.occurrence.slice(1)] } : null,
      b: seam.b ? { ...seam.b, ...drawnIn(seam.b), occurrence: [...occPath, ...seam.b.occurrence.slice(1)] } : null,
      policy: seam.policy,
      assembly: [...occPath, ...seam.assembly.slice(1)],
      sourcePath: seam.sourcePath,
    });
  }
  if (compiled.drawingGroups?.length)
    tree.drawingGroups = compiled.drawingGroups.map((group) => ({
      ...group, occurrence: [...occPath, ...group.occurrence.slice(1)],
    }));
  for (const occ of compiled.occurrences) {
    tree.occurrences.push({
      path: [...occPath, ...occ.path.slice(1)],
      ...(occ.measured && { measured: occ.measured }),
      ...(occ.continuation && { continuation: true as const }),
      link: occ.link,
      frameInLink: occ.frameInLink,
      ...drawnIn(occ),
      partIds: occ.partIds,
      drawingForm: occ.drawingForm,
      ...(occ.shape && { shape: occ.shape }),
      ...(occ.strutWall && { strutWall: occ.strutWall }),
      requiresDrawing: occ.requiresDrawing,
      deforming: occ.deforming,
      drawnOnly: occ.drawnOnly,
      ...(occ.imported ? { imported: true as const } : {}),
      ...(occ.mirror !== undefined ? { mirror: occ.mirror } : {}),
      ...(occ.scale !== undefined ? { scale: occ.scale } : {}),
      material: occ.material,
      sourcePath: occ.sourcePath,
    });
  }
  for (const [chId, ch] of Object.entries(compiled.channels)) {
    tree.channels.set(chId, ch);
  }
  for (const row of couplings ?? [])
    tree.couplings.push({ row, path: sourcePath });
  for (const [partId, give] of Object.entries(compiled.model.yields)) {
    tree.yields.set(partId, give);
    if (give.type === "cord" || give.type === "sheet") {
      for (const holdId of give.held) {
        if (tree.yieldHolds.has(holdId)) continue;
        const site = compiled.sites[holdId];
        if (!site) continue;
        const carrierPart: string | undefined = contactPartById.get(holdId);
        tree.yieldHolds.set(holdId, {
          link: site.link,
          frame: site.frame,
          ...(site.surface?.type === "line" && { surface: site.surface }),
          ...(carrierPart !== undefined ? { carrierPart } : {}),
          occurrence: [...occPath, ...site.occurrence.slice(1)],
        });
      }
    }
  }
  for (const entry of compiled.scene.lights ?? []) {
    tree.lights.push({
      link: entry.link ?? rootLink,
      light: entry.light,
    });
  }
  for (const entry of compiled.forms ?? []) {
    tree.forms.push({
      link: entry.link,
      partIds: entry.form.replace,
      solidId: entry.form.solidId,
      material: entry.form.material,
      frameInLink: {
        translation: entry.form.transform.position,
        rotation: entry.form.transform.rotation,
        scale: { x: 1, y: 1, z: 1 },
      },
      ...(entry.form.mirror !== undefined ? { mirror: entry.form.mirror } : {}),
      channel: entry.form.channel,
      mass: entry.form.mass,
      restVolume: entry.form.restVolume,
      rows: entry.form.rows,
    });
  }
  const compiledEndToAnchor = (
    end: IAutoMovieCompiledModel.ILineEnd,
  ): { readonly anchor: IPartLineSpec.IAnchor } => {
    if (end.type === "affordance") {
      const site = compiled.sites[end.affordance];
      if (site) {
        return {
          anchor: {
            link: site.link,
            portFrame: site.frame,
            occurrence: [...occPath, ...site.occurrence.slice(1)],
          },
        };
      }
      return {
        anchor: {
          link: rootLink,
          portFrame: identity(),
          occurrence: occPath,
        },
      };
    }
    if (end.part === null) {
      return {
        anchor: {
          link: rootLink,
          portFrame: {
            translation: end.at,
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          occurrence: occPath,
        },
      };
    }
    const carrierLink: string = compiled.links[end.part] ?? rootLink;
    const partInLink = prepared.frames.get(end.part) ??
      invertFrame(compiled.linkFrames[carrierLink] ?? identity());
    const ptInLink: IAutoMovieVector3 = preparePoint(rigidFrame(partInLink))(end.at);
    return {
      anchor: {
        link: carrierLink,
        portFrame: {
          translation: ptInLink,
          rotation: partInLink.rotation,
          scale: { x: 1, y: 1, z: 1 },
        },
        occurrence: occPath,
      },
    };
  };
  for (const span of compiled.model.spans) {
    const fromA = compiledEndToAnchor(span.from);
    const toA = compiledEndToAnchor(span.to);
    tree.lines.push({
      partId: span.id,
      from: fromA.anchor,
      to: toA.anchor,
      ...(span.through
        ? {
            through: span.through.map((pass) => ({
              at: compiledEndToAnchor(pass.at).anchor,
              round: pass.round,
            })),
          }
        : {}),
      ...(span.hangs !== undefined ? { hangs: span.hangs } : {}),
      radius: span.radius,
      section: span.section,
      length: span.length,
      matter: span.matter,
      ...(span.deviation !== undefined ? { deviation: span.deviation } : {}),
      path: sourcePath,
    });
  }
  for (const [partId, web] of Object.entries(compiled.webs ?? {})) {
    tree.webs.push({
      name: partId,
      partId: web.partId,
      rows: web.rows,
      cols: web.cols,
      closed: web.closed,
      smooth: web.smooth,
      anchors: web.anchors,
      path: sourcePath,
    });
  }
  tree.outputs.push(...(compiled.scene.outputs ?? []));
  tree.materials.push(...compiled.model.materials);
  tree.images.push(...compiled.model.images);
  return { ...tree, rootLink };
}

function registerChildLinks(
  child: IChildEntry,
  placement: IPlacedChild,
  target: ISubtree,
  usedLinkIds: Map<string, number>,
): void {
  const sub: ISubtree = child.subtree;
  placement.linkMap.set(sub.rootLink, placement.mountLink);
  const ordered: readonly string[] = orderLinks(sub);
  for (const linkId of ordered) {
    if (linkId === sub.rootLink) continue;
    const node: ILinkNode = sub.links.get(linkId)!;
    const newId: string = allocateId(usedLinkIds, `${child.label}:${linkId}`);
    placement.linkMap.set(linkId, newId);
    const parentIsRoot: boolean = node.parent === sub.rootLink;
    const newParent: string =
      node.parent === null
        ? placement.mountLink
        : (placement.linkMap.get(node.parent) ?? placement.mountLink);
    target.links.set(newId, {
      parent: newParent,
      restInParent: parentIsRoot
        ? compose(placement.rootToMount, node.restInParent)
        : node.restInParent,
      ...(node.joint ? { joint: { ...node.joint, id: newId } } : {}),
    });
  }
}

function parseAxisJoin(
  join: IAutoMoviePartAxis,
  joinName: string,
  path: readonly (string | number)[],
  values: Readonly<Record<string, number>>,
  units: Readonly<Record<string, string>>,
  issues: ModelIssues,
): IResolvedAxisSpec | undefined {
  const isSlide: boolean = join.type === "slide";
  const unit: "deg" | "m" = isSlide ? "m" : "deg";
  const expectedUnit: string = isSlide ? "m" : "degrees";
  if (isSlide && join.range === "endless") {
    issues.tell(
      "model.assembly",
      "unsupported",
      [...path, "range"],
      `Slide join "${joinName}" cannot be endless.`,
      "endless",
    );
    return undefined;
  }
  let range: readonly [number, number] | null = null;
  if (join.range !== "endless") {
    const [rawLow, rawHigh] = join.range;
    const low: number | undefined = issues.attempt(
      "model.bind",
      [...path, "range", 0],
      (): number => evaluatePartExpression(rawLow, values, units, expectedUnit),
    );
    const high: number | undefined = issues.attempt(
      "model.bind",
      [...path, "range", 1],
      (): number => evaluatePartExpression(rawHigh, values, units, expectedUnit),
    );
    if (low === undefined || high === undefined) return undefined;
    if (low <= high && Math.abs(low) !== Infinity && Math.abs(high) !== Infinity) {
      range = [low, high];
    } else {
      issues.tell(
        "model.assembly",
        "range",
        [...path, "range"],
        `Join "${joinName}" limits [${low}, ${high}] ${unit} are invalid or unordered.`,
        low,
      );
      return undefined;
    }
  }
  const home: number | undefined =
    join.home !== undefined
      ? issues.attempt(
          "model.bind",
          [...path, "home"],
          (): number =>
            evaluatePartExpression(join.home!, values, units, expectedUnit),
        )
      : 0;
  if (home === undefined) return undefined;
  if (range !== null) {
    if (home >= range[0] && home <= range[1]) {
      // Valid rest coordinate inside declared limits.
    } else {
      issues.tell(
        "model.assembly",
        "range",
        [...path, "home"],
        `Join "${joinName}" home ${home} ${unit} lies outside limits [${range[0]}, ${range[1]}] ${unit}.`,
        home,
      );
      return undefined;
    }
  }
  return {
    kind: join.type,
    unit,
    range,
    home,
    drive: join.drive ?? "independent",
    explicitDrive: join.drive,
  };
}

/** Change only quantities expressed in the fixed root frame. A moving link carries its own rows. */
function placeOccurrence(sub: ISubtree, placement: IAutoMovieTransform): ISubtree {
  const root: string = sub.rootLink;
  const rigid = rigidFrame(placement);
  const move = prepareCompose(rigid);
  const point = preparePoint(rigid);
  const vector = (direction: IAutoMovieVector3): IAutoMovieVector3 =>
    rotateVector(placement.rotation, direction);
  const solids = (rows: readonly IAutoMoviePhysicalShape[]): IAutoMoviePhysicalShape[] =>
    rows.map((row) => ({ ...row, transform: move(row.transform) }));
  function frame<T extends { readonly link: string; readonly frame: IAutoMovieTransform }>(row: T): T {
    return row.link === root ? { ...row, frame: compose(placement, row.frame) } : row;
  }
  function placed<T extends { readonly link: string; readonly frameInLink: IAutoMovieTransform }>(row: T): T {
    return row.link === root ? { ...row, frameInLink: compose(placement, row.frameInLink) } : row;
  }
  function center<T extends {
    readonly link: string;
    readonly localCom: IAutoMovieVector3;
    readonly localInertiaRotation: IAutoMovieTransform["rotation"];
  }>(row: T): T {
    return row.link === root ? {
      ...row, localCom: point(row.localCom),
      localInertiaRotation: multiply(placement.rotation, row.localInertiaRotation),
    } : row;
  }
  const anchor = (row: IPartLineSpec.IAnchor): IPartLineSpec.IAnchor =>
    row.link === root ? { ...row, portFrame: compose(placement, row.portFrame) } : row;
  const links = new Map(sub.links);
  for (const [id, link] of links)
    if (link.parent === root) links.set(id, { ...link, restInParent: compose(placement, link.restInParent) });
  return {
    ...sub,
    links,
    parts: sub.parts.map((row) => row.link === root ? { ...placed(row), solids: solids(row.solids) } : row),
    ...(sub.bodyGroups && { bodyGroups: sub.bodyGroups.map((row) =>
      row.link === root ? { ...row, solids: solids(row.solids) } : row) }),
    forms: sub.forms.map(placed),
    occurrences: sub.occurrences.map(placed),
    massItems: sub.massItems.map(center),
    pendingAllocated: sub.pendingAllocated.map((row) => ({ ...row, cells: row.cells.map(center) })),
    sites: new Map([...sub.sites].map(([key, row]) => [key, frame(row)])),
    keyedSites: new Map([...sub.keyedSites].map(([key, row]) => [key, frame(row)])),
    ports: new Map([...sub.ports].map(([key, row]) => [key, frame(row)])),
    yieldHolds: new Map([...sub.yieldHolds].map(([key, row]) => [key, frame(row)])),
    boundaries: new Map([...sub.boundaries].map(([key, row]) => [key, placed(row)])),
    seams: sub.seams.map((row) => ({ ...row, a: row.a && placed(row.a), b: row.b && placed(row.b) })),
    lights: sub.lights.map((row) => row.link === root
      ? { ...row, light: { ...row.light, transform: compose(placement, row.light.transform) } } : row),
    lines: sub.lines.map((row) => ({
      ...row, from: anchor(row.from), to: anchor(row.to),
      ...(row.through && { through: row.through.map((pass) => ({ ...pass, at: anchor(pass.at) })) }),
    })),
    webs: sub.webs.map((web) => ({
      ...web, moved: true, anchors: web.anchors.map((row) =>
        row.link === root ? { ...row, localPoint: point(row.localPoint) } : row),
    })),
    stated: sub.stated.map((row) => ({
      ...row,
      ...moveStatedPlaces(row, {
        factor: 1,
        frame: (link, value) => link === root ? move(value) : value,
        point: (link, value) => link === root ? point(value) : value,
        direction: (link, value) => link === root ? vector(value) : value,
        offset: (link, value) => link === root ? vector(value) : value,
      }),
      ...(row.symmetries && { symmetries: row.symmetries.map((symmetry) => {
        const { map } = symmetry;
        return {
          ...symmetry,
          map: map.type === "mirror" ? { ...map, point: point(map.point), normal: vector(map.normal) }
            : { ...map, point: point(map.point), axis: vector(map.axis) },
        };
      }) }),
    })),
  };
}

function computeLocalLinkFrames(
  tree: ISubtree,
): Map<string, IAutoMovieTransform> {
  const frames: Map<string, IAutoMovieTransform> = new Map();
  for (const linkId of orderLinks(tree)) {
    const node: ILinkNode = tree.links.get(linkId)!;
    const parentFrame: IAutoMovieTransform =
      node.parent === null ? identity() : (frames.get(node.parent) ?? identity());
    frames.set(
      linkId,
      node.parent === null ? identity() : compose(parentFrame, node.restInParent),
    );
  }
  return frames;
}

function finalizeBoundary(
  boundary: ISubtreeBoundary,
  linkFrames: ReadonlyMap<string, IAutoMovieTransform>,
): IAutoMovieGeometryPartCompiled.IBoundary {
  const linkFrame: IAutoMovieTransform = linkFrames.get(boundary.link) ?? identity();
  return {
    ...boundary,
    restFrame: compose(linkFrame, boundary.frameInLink),
  };
}

/** The rows of a list with the first one alone of each id. */
function firstOfEach<Row extends Readonly<Record<"id", string>>>(
  rows: readonly Row[],
): Row[] {
  const byId: Map<string, Row> = new Map();
  for (const row of rows) if (!byId.has(row.id)) byId.set(row.id, row);
  return [...byId.values()];
}

/** A standalone scene has one namespace for sites and single-axis joints. */
function scenePlaces(
  sites: IAutoMovieModelPlace[],
  joints: readonly IAutoMovieModelProducts.IJoint[],
  frames: ReadonlyMap<string, IAutoMovieTransform>,
  renamed: (name: string, joint: string) => void,
): IAutoMovieModelPlace[] {
  if (!joints.length) return sites;
  const names: Map<string, number> = reserveIds(sites.map(({ id }) => id));
  const carriers: Map<string, IAutoMovieModelPlaceJoint> = new Map();
  const places: IAutoMovieModelPlace[] = [];
  for (const { id, kind, parent, parts, axes } of joints) {
    const carrier: IAutoMovieModelPlaceJoint | undefined = parent === null ? undefined : carriers.get(parent);
    // A ball has no scalar travel. Its frame stays at rest on its parent in this drawing.
    if (kind === "ball") {
      if (carrier) {
        carriers.set(id, carrier);
        for (const part of parts) carrier.parts!.push(part);
      }
      continue;
    }
    const { direction, range, home = 0 } = axes[0]!;
    const place: IAutoMovieModelPlaceJoint = {
      id: allocateId(names, id), kind, frame: frames.get(id)!, extent: null, axis: direction,
      parts: [...parts],
      ...(carrier && { rides: carrier.id }),
      ...(range === null
        ? { endless: true as const }
        : {
            ...(range[1] > home && { travel: range[1] - home }),
            ...(range[0] < home && { reverse: home - range[0] }),
          }),
    };
    if (place.id !== id) renamed(place.id, id);
    carriers.set(id, place);
    places.push(place);
  }
  const result: IAutoMovieModelPlace[] = sites.map((site) => {
    if (site.rides === undefined) return site;
    const carrier: string | undefined = carriers.get(site.rides)?.id;
    if (carrier === site.rides) return site;
    const { rides, ...fixed } = site;
    return carrier === undefined ? fixed : { ...fixed, rides: carrier };
  });
  return result.concat(places);
}

function isPartRef(value: unknown): value is IAutoMoviePartRef {
  return (
    value !== null &&
    typeof value === "object" &&
    "use" in value &&
    "name" in value &&
    typeof (value as { readonly use?: unknown }).use === "string" &&
    typeof (value as { readonly name?: unknown }).name === "string"
  );
}

/**
 * Strip per-use segment keys and paint-zone bindings from a valid keyed extrusion so equal
 * geometries hit the shared `formsCache` regardless of renamed faces or swatches (#8852).
 *
 * Returns `null` whenever keys or paint zones contain any invalid reference so the direct
 * construction path emits exact authored-key diagnostics.
 */
function canonicalizeKeyedExtrusion(shape: IAutoMovieModelShape): {
  readonly canonical: IAutoMovieModelShapeExtrusion;
  readonly outerKeys: readonly string[];
  readonly paintZones: ReadonlyMap<string, IAutoMovieModelShapeExtrusion.IPaintZone>;
} | null {
  if (shape.type !== "extrusion" || (!shape.keyedOuter && !(shape.course && shape.keyedHoles?.length))) return null;
  const outerKeys: string[] = [];
  const outerKeySet: Set<string> = new Set();
  for (const seg of shape.keyedOuter?.segments ?? []) {
    if (!seg.key.trim() || outerKeySet.has(seg.key)) return null;
    outerKeySet.add(seg.key);
    outerKeys.push(seg.key);
  }
  if (shape.keyedHoles !== undefined) {
    for (const hole of shape.keyedHoles) {
      const holeKeys: Set<string> = new Set();
      for (const seg of hole.segments) {
        if (!seg.key.trim() || holeKeys.has(seg.key)) return null;
        holeKeys.add(seg.key);
        if (shape.course) {
          if (outerKeySet.has(seg.key)) return null;
          outerKeySet.add(seg.key);
          outerKeys.push(seg.key);
        }
      }
    }
  }
  const paintZones: Map<string, IAutoMovieModelShapeExtrusion.IPaintZone> = new Map();
  if (shape.paintZones !== undefined) {
    for (const zone of shape.paintZones) {
      if (!outerKeySet.has(zone.segment)) return null;
      paintZones.set(zone.segment, zone);
    }
  }
  let ordinal: number = 0;
  const canonicalChain = (chain: IAutoMovieKeyedChain): IAutoMovieKeyedChain => ({
    ...chain,
    segments: chain.segments.map((seg, i) => ({ ...seg, key: String(shape.course ? ordinal++ : i) })),
  });
  const { paintZones: _omittedZones, ...restShape } = shape;
  const canonical: IAutoMovieModelShapeExtrusion = {
    ...restShape,
    ...(shape.keyedOuter && { keyedOuter: canonicalChain(shape.keyedOuter) }),
    ...(shape.keyedHoles !== undefined
      ? { keyedHoles: shape.keyedHoles.map(canonicalChain) }
      : {}),
  };
  return { canonical, outerKeys, paintZones };
}

/**
 * Bind per-use authored face keys and paint zones back onto cached ordinal-keyed extrusion
 * forms without duplicating immutable mesh geometry, solids, or cells (#8852).
 */
function relabelKeyedForms(
  baseForms: readonly IModelForm[],
  outerKeys: readonly string[],
  paintZones: ReadonlyMap<string, IAutoMovieModelShapeExtrusion.IPaintZone>,
): readonly IModelForm[] {
  return baseForms.map((form): IModelForm => {
    if (!form.faceGroups || form.faceGroups.length === 0) return form;
    const faceGroups: IModelForm.IFaceGroup[] = form.faceGroups.map(
      (grp): IModelForm.IFaceGroup => {
        const face: string =
          grp.segmentIndex !== undefined
            ? (outerKeys[grp.segmentIndex] ?? grp.face)
            : grp.face;
        const zone: IAutoMovieModelShapeExtrusion.IPaintZone | undefined =
          grp.segmentIndex !== undefined ? paintZones.get(face) : undefined;
        return {
          face,
          ...(grp.segmentIndex !== undefined ? { segmentIndex: grp.segmentIndex } : {}),
          ...(zone !== undefined ? { zoneId: zone.id } : {}),
          ...(zone?.material !== undefined ? { material: zone.material } : {}),
          ...(zone?.color !== undefined ? { color: zone.color } : {}),
          start: grp.start,
          count: grp.count,
        };
      },
    );
    return { ...form, faceGroups };
  });
}

/** 180-degree rotation about local +X (`F_flip^-1 === F_flip`), inverting local +Y and +Z. */
const FLIP_X_180: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 1, y: 0, z: 0, w: 0 },
  scale: { x: 1, y: 1, z: 1 },
};

/** 180-degree rotation about local +Z, aligning canonical `y`-reflected port/site `+Y` outward. */
const FLIP_Z_180: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 1, w: 0 },
  scale: { x: 1, y: 1, z: 1 },
};

/**
 * Reflect a compiled subtree across its local plane `x = 0`, `y = 0`, or `z = 0`.
 *
 * Geometry, hulls, ports, sites, bands, boundaries, lights, lines, webs, mass properties, and
 * joint senses are mirrored consistently so outward triangle winding and right-handed frames
 * are preserved across every link. A band keeps the gap and angle measured on the stated wheel,
 * though the sense of its axis against the hinge reverses.
 *
 * @param attempt Reads one statement that may have no reflection, and tells it then.
 */
function mirrorSubtree(
  sub: ISubtree,
  across: "x" | "y" | "z",
  reflect: typeof mirrorPartGeometry,
  attempt: <Value>(read: () => Value) => Value | undefined,
): ISubtree {
  const plane = {
    point: { x: 0, y: 0, z: 0 },
    normal: {
      x: across === "x" ? 1 : 0,
      y: across === "y" ? 1 : 0,
      z: across === "z" ? 1 : 0,
    },
  };
  const flipVec = (v: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: across === "x" ? -v.x : v.x,
    y: across === "y" ? -v.y : v.y,
    z: across === "z" ? -v.z : v.z,
  });
  const flipQuat = (
    q: IAutoMovieTransform["rotation"],
  ): IAutoMovieTransform["rotation"] =>
    across === "x"
      ? { x: q.x, y: -q.y, z: -q.z, w: q.w }
      : across === "y"
        ? { x: -q.x, y: q.y, z: -q.z, w: q.w }
        : { x: -q.x, y: -q.y, z: q.z, w: q.w };

  // Hinge sense reverses across x/z (and already reverses canonically across y);
  // slide sense preserves across x/z (and flips across y). Ball joints reflect their
  // local axes via `mirrorBallMotion` without flipping the link frame.
  const flippedLinks: Set<string> = new Set();
  for (const [linkId, node] of sub.links) {
    if (!node.joint || node.joint.kind === "ball") continue;
    const needsFlip: boolean =
      node.joint.kind === "hinge" ? across !== "y" : across === "y";
    if (needsFlip) flippedLinks.add(linkId);
  }

  const inLinkFrame = (
    linkId: string,
    frame: IAutoMovieTransform,
  ): IAutoMovieTransform => {
    const reflected: IAutoMovieTransform = mirrorFrame(frame, plane, across);
    return flippedLinks.has(linkId) ? compose(FLIP_X_180, reflected) : reflected;
  };
  const inLinkPoint = (
    linkId: string,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const reflected: IAutoMovieVector3 = flipVec(point);
    return flippedLinks.has(linkId)
      ? { x: reflected.x, y: -reflected.y, z: -reflected.z }
      : reflected;
  };
  const inLinkQuat = (
    linkId: string,
    q: IAutoMovieTransform["rotation"],
  ): IAutoMovieTransform["rotation"] => {
    const reflected = flipQuat(q);
    return flippedLinks.has(linkId)
      ? multiply(FLIP_X_180.rotation, reflected)
      : reflected;
  };
  const inLinkOriented = (
    linkId: string,
    frame: IAutoMovieTransform,
  ): IAutoMovieTransform => {
    const reflected: IAutoMovieTransform = mirrorFrame(frame, plane, across);
    const outward: IAutoMovieTransform =
      across === "y" ? compose(reflected, FLIP_Z_180) : reflected;
    return flippedLinks.has(linkId) ? compose(FLIP_X_180, outward) : outward;
  };

  const links: Map<string, ILinkNode> = new Map();
  for (const [linkId, node] of sub.links) {
    if (node.parent === null) {
      links.set(linkId, node);
      continue;
    }
    let rest: IAutoMovieTransform = mirrorFrame(node.restInParent, plane, across);
    if (flippedLinks.has(node.parent)) rest = compose(FLIP_X_180, rest);
    if (flippedLinks.has(linkId)) rest = compose(rest, FLIP_X_180);
    const joint: IPartJointInfo | undefined =
      node.joint?.kind === "ball" && node.joint.motion
        ? { ...node.joint, motion: mirrorBallMotion(node.joint.motion, across) }
        : node.joint;
    links.set(linkId, { ...node, restInParent: rest, ...(joint !== undefined ? { joint } : {}) });
  }

  // The own Y axis of a cone points at its tip, and that of a stream part along the flow.
  const streamParts: ReadonlySet<string> = new Set(
    sub.outputs.flatMap(({ to }) => (to.type === "stream" ? [to.part] : [])),
  );
  const parts: ISubtreePart[] = sub.parts.map((p): ISubtreePart => {
    const reflected = reflect(p.geometry, p.cell, p.solids, across);
    const directed: boolean =
      streamParts.has(p.id) ||
      (p.geometry.type === "primitive" && p.geometry.shape.type === "cone");
    // In a frame that is also turned about +Z, the reflection across y is the one across x.
    const drawn: Pick<ISubtreePart, "geometry" | "cell"> =
      directed && across === "y" ? reflect(p.geometry, p.cell, p.solids, "x") : reflected;
    const solids: readonly IAutoMoviePhysicalShape[] = flippedLinks.has(p.link)
      ? reflected.solids.map((s) => ({
          ...s,
          transform: prepareCompose({
            position: FLIP_X_180.translation,
            rotation: FLIP_X_180.rotation,
          })(s.transform),
        }))
      : reflected.solids;
    return {
      ...p,
      frameInLink: (directed ? inLinkOriented : inLinkFrame)(p.link, p.frameInLink),
      geometry: drawn.geometry,
      cell: drawn.cell,
      solids,
    };
  });

  const massItems: ISubtreeMassItem[] = sub.massItems.map((m) => ({
    ...m,
    localCom: inLinkPoint(m.link, m.localCom),
    localInertiaRotation: inLinkQuat(m.link, m.localInertiaRotation),
  }));

  const pendingAllocated: IPendingAllocated[] = sub.pendingAllocated.map(
    (pend) => ({
      ...pend,
      cells: pend.cells.map((cell) => ({
        ...cell,
        localCom: inLinkPoint(cell.link, cell.localCom),
        localInertiaRotation: inLinkQuat(cell.link, cell.localInertiaRotation),
      })),
    }),
  );

  const ports: Map<string, ISubtreePort> = new Map();
  for (const [name, port] of sub.ports) {
    ports.set(name, {
      ...port,
      frame: inLinkOriented(port.link, port.frame),
      ...(port.edgeRun && { edgeRun: across === "z"
        ? mapEdgeRun(port.edgeRun, 1, 1, -1) : mapEdgeRun(port.edgeRun, -1, 1, 1) }),
    });
  }

  /** A site may have a public name and a key, and is one site after the reflection too. */
  const mirroredSites: Map<ISubtreeSite, ISubtreeSite> = new Map();
  const mirrorSite = (site: ISubtreeSite): ISubtreeSite => {
    const known: ISubtreeSite | undefined = mirroredSites.get(site);
    if (known !== undefined) return known;
    const { holds, ...rest } = site;
    // A contact across y also turns about its +Z, so it is its X that turns back.
    const back: "x" | "z" = across === "z" ? "z" : "x";
    const held: ISubtreeSite["holds"] = holds && attempt(() => mirrorHolds(holds, back));
    const mirrored: ISubtreeSite = {
      ...rest,
      frame: inLinkOriented(site.link, site.frame),
      surface: mirrorSiteSurface(site.surface, back),
      ...(site.touches !== undefined
        ? { touches: mirrorPlaceSurface(site.touches, back) }
        : {}),
      ...(held !== undefined ? { holds: held } : {}),
    };
    mirroredSites.set(site, mirrored);
    return mirrored;
  };
  const sites: Map<string, ISubtreeSite> = new Map();
  for (const [name, site] of sub.sites) sites.set(name, mirrorSite(site));
  const keyedSites: Map<string, ISubtreeSite> = new Map();
  for (const [key, site] of sub.keyedSites) keyedSites.set(key, mirrorSite(site));

  let usedKeys: Map<string, number> | undefined;
  const loopEnds: Map<string, string> = new Map();
  /** A link that turns with its joint, or across y, gets a site in the frame of a contact. */
  const loopEnd = (id: string): string => {
    if (sub.keyedSites.has(id) || !sub.links.has(id)) return id;
    if (across !== "y" && !flippedLinks.has(id)) return id;
    const known: string | undefined = loopEnds.get(id);
    if (known !== undefined) return known;
    usedKeys ??= reserveIds([
      ...sub.links.keys(),
      ...sub.keyedSites.keys(),
      ...sub.sites.keys(),
      ...sub.channels.keys(),
      ...sub.parts.map((part) => part.id),
      ...sub.stated.flatMap(({ shares = [], loose = [], sites: own = [] }) =>
        [...shares, ...loose, ...own].map((row) => row.id)),
    ]);
    const key: string = allocateId(usedKeys, id);
    loopEnds.set(id, key);
    keyedSites.set(key, {
      key,
      link: id,
      frame: inLinkOriented(id, identity()),
      surface: { type: "point" },
      touches: { type: "point" },
      occurrence: [],
    });
    return key;
  };
  const couplings: ISubtree["couplings"] = sub.couplings.flatMap(({ row, path }) => {
    const mirrored: IAutoMovieRigCoupling | undefined = attempt(() =>
      mirrorRigCoupling(row, across, (way) => scale(flipVec(way), -1), loopEnd));
    return mirrored === undefined ? [] : [{ row: mirrored, path }];
  });

  const bands: Map<string, ISubtreeBand> = new Map();
  for (const [name, band] of sub.bands) {
    const newFrame: IAutoMovieTransform = inLinkOriented(band.link, band.frame);
    bands.set(name, {
      ...band,
      frame: newFrame,
      partFrame: transformToPartFrame(newFrame),
      axisInLink: rotateVector(newFrame.rotation, { x: 0, y: 1, z: 0 }),
      jointFrame: inLinkOriented(band.joint, band.jointFrame),
      centerInJoint: inLinkPoint(band.joint, band.centerInJoint),
    });
  }

  const axisScale: readonly [number, number, number] = [
    across === "x" ? -1 : 1,
    across === "y" ? -1 : 1,
    across === "z" ? -1 : 1,
  ];
  /** A drawing keeps its stated form, and carries its frame and its reflection. */
  const mirrorDrawn = <Drawn extends ISubtreeBoundary | ISubtreeOccurrence>(drawn: Drawn) => {
    const { mirror, ...rest } = drawn;
    const prev: readonly [number, number, number] = mirror ?? [1, 1, 1];
    const next: readonly [number, number, number] = [
      prev[0] * axisScale[0],
      prev[1] * axisScale[1],
      prev[2] * axisScale[2],
    ];
    const hasMirror: boolean = next[0] !== 1 || next[1] !== 1 || next[2] !== 1;
    return {
      ...rest,
      frameInLink: inLinkFrame(drawn.link, drawn.frameInLink),
      ...(hasMirror ? { mirror: next } : {}),
    };
  };
  const boundaries: Map<string, ISubtreeBoundary> = new Map();
  for (const [name, bn] of sub.boundaries) boundaries.set(name, mirrorDrawn(bn));
  const seams: ISubtreeSeam[] = sub.seams.map((seam) => ({
    ...seam,
    a: seam.a ? mirrorDrawn(seam.a) : null,
    b: seam.b ? mirrorDrawn(seam.b) : null,
  }));
  const occurrences: ISubtreeOccurrence[] = sub.occurrences.map((occ) => mirrorDrawn(occ));

  const lights: ISubtreeLight[] = sub.lights.map((entry) => {
    const reflected: IAutoMovieTransform = mirrorFrame(
      entry.light.transform,
      plane,
      across,
    );
    const aimed: IAutoMovieTransform =
      across === "z" ? compose(reflected, FLIP_X_180) : reflected;
    const finalTransform: IAutoMovieTransform = flippedLinks.has(entry.link)
      ? compose(FLIP_X_180, aimed)
      : aimed;
    return {
      ...entry,
      light: {
        ...entry.light,
        transform: finalTransform,
      },
    };
  });

  /** A vector in the own axes of a port, whose frame `inLinkOriented` reflects. */
  const inPort = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 =>
    across === "z" ? { x, y, z: -z } : { x: -x, y, z };
  const mirrorLineAnchor = (
    anchor: IPartLineSpec.IAnchor,
  ): IPartLineSpec.IAnchor => {
    const { offset } = anchor;
    const moved: IAutoMovieVector3 | undefined =
      offset && inPort({ x: offset[0], y: offset[1], z: offset[2] });
    return {
      ...anchor,
      portFrame: inLinkOriented(anchor.link, anchor.portFrame),
      ...(moved !== undefined ? { offset: [moved.x, moved.y, moved.z] as const } : {}),
    };
  };
  const lines: IPartLineSpec[] = sub.lines.map((lineSpec) => ({
    ...lineSpec,
    from: mirrorLineAnchor(lineSpec.from),
    to: mirrorLineAnchor(lineSpec.to),
    section: lineSpec.section && {
      ...lineSpec.section,
      across: inPort(lineSpec.section.across),
    },
    ...(lineSpec.through !== undefined
      ? {
          through: lineSpec.through.map(({ at, round }) => ({
            at: mirrorLineAnchor(at),
            round: round && {
              ...round,
              axis: round.axis && inPort(round.axis),
              side: round.side && inPort(round.side),
            },
          })),
        }
      : {}),
  }));
  const webs: IPartWebSpec[] = sub.webs.map((web) => ({
    ...web,
    moved: true,
    anchors: web.anchors.map(({ link, localPoint }) => ({
      link,
      localPoint: inLinkPoint(link, localPoint),
    })),
  }));

  const yieldHolds: Map<string, ISubtreeYieldHold> = new Map();
  for (const [id, hold] of sub.yieldHolds) {
    yieldHolds.set(id, {
      ...hold,
      frame: inLinkOriented(hold.link, hold.frame),
      ...(hold.surface && { surface: mirrorPlaceSurface(hold.surface, across === "z" ? "z" : "x") }),
    });
  }

  const forms: ISubtreeForm[] = sub.forms.map((f) => {
    const { mirror: prevMirror, ...rest } = f;
    return {
      ...rest,
      frameInLink: inLinkFrame(f.link, f.frameInLink),
      ...(prevMirror === across ? {} : { mirror: across }),
    };
  });

  return {
    ...sub,
    stated: sub.stated.map((row) => ({
      ...row,
      ...moveStatedPlaces(row, {
        factor: 1,
        frame: (link, { position, rotation }) =>
          rigidFrame(inLinkOriented(link, of(position, rotation))),
        point: inLinkPoint,
        direction: inLinkPoint,
        offset: (id, point) => {
          if (!sub.keyedSites.has(id)) return inLinkPoint(id, point);
          // A site across y also turns about its +Z, as `inLinkOriented` states.
          const { x, y, z } = flipVec(point);
          return across === "y" ? { x: -x, y: -y, z } : { x, y, z };
        },
      }),
      ...(row.loose && {
        loose: row.loose.map((one) => mirrorLoose(one, sub.rootLink, inLinkPoint)),
      }),
      ...(row.symmetries && {
        symmetries: row.symmetries.map((symmetry) => {
          const { map } = symmetry;
          const point = flipVec(map.point);
          // A directed rotation has the opposite parity to a plane normal.
          return {
            ...symmetry,
            map: map.type === "mirror"
              ? { ...map, point, normal: flipVec(map.normal) }
              : { ...map, point, axis: scale(flipVec(map.axis), -1) },
          };
        }),
      }),
    })),
    links,
    parts,
    ...(sub.bodyGroups && { bodyGroups: sub.bodyGroups.map((group) => {
      const solids = mirrorPartSolids(group.solids, across);
      if (!flippedLinks.has(group.link)) return { ...group, solids };
      const flip = prepareCompose(rigidFrame(FLIP_X_180));
      return { ...group, solids: solids.map((s) => ({ ...s, transform: flip(s.transform) })) };
    }) }),
    massItems,
    pendingAllocated,
    ports,
    sites,
    keyedSites,
    couplings,
    bands,
    boundaries,
    seams,
    occurrences,
    lights,
    lines,
    webs,
    yieldHolds,
    forms,
    ...(sub.leafMeta !== undefined
      ? {
          leafMeta: {
            ...sub.leafMeta,
            mirror: [
              (sub.leafMeta.mirror?.[0] ?? 1) * (across === "x" ? -1 : 1),
              (sub.leafMeta.mirror?.[1] ?? 1) * (across === "y" ? -1 : 1),
              (sub.leafMeta.mirror?.[2] ?? 1) * (across === "z" ? -1 : 1),
            ] as const,
          },
        }
      : {}),
  };
}

/**
 * Uniformly scale a compiled subtree by a positive finite `factor` (#8814).
 *
 * Scales lengths by `factor`, areas and unit inertias by `factor^2`, volumes and masses by
 * `factor^3`, and equal-density principal inertias by `factor^5`, while keeping densities,
 * dimensionless shares, angles in degrees, unit normals, and photometric candela/luminance fixed.
 * Yields and line matter follow the law of the same matter at the new size.
 */
function scaleSubtree(sub: ISubtree, factor: number, issues: ModelIssues): ISubtree {
  const s: number = factor;
  const s2: number = s * s;
  const s3: number = s2 * s;
  const s5: number = s3 * s2;

  const scaleVec = (v: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: v.x * s,
    y: v.y * s,
    z: v.z * s,
  });
  const scaleTransform = (t: IAutoMovieTransform): IAutoMovieTransform => ({
    translation: scaleVec(t.translation),
    rotation: t.rotation,
    scale: t.scale,
  });
  const scaleRigid = (r: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
    position: scaleVec(r.position),
    rotation: r.rotation,
  });

  const unitScale = (unit: string): number => {
    switch (unit) {
      case "m":
      case "m/s":
      case "m/s2":
        return s;
      case "m3":
      case "kg":
        return s3;
      default:
        return 1;
    }
  };

  const coordScales: Map<string, number> = new Map();
  for (const [linkId, node] of sub.links) {
    if (node.joint) coordScales.set(linkId, unitScale(node.joint.unit));
  }
  for (const [chId, ch] of sub.channels) {
    coordScales.set(chId, unitScale(ch.unit));
  }
  for (const row of sub.stated) {
    for (const share of row.shares ?? []) {
      const firstPart = share.parts[0];
      if (firstPart !== undefined) {
        coordScales.set(share.id, coordScales.get(firstPart.coordinate.of) ?? 1);
      }
    }
  }
  const coordScale = (id: string): number => coordScales.get(id) ?? 1;
  const leaderScale = ({ rangeBy }: Pick<IAutoMovieModelRig.ICoordinate, "rangeBy">): number =>
    rangeBy === undefined ? 1 : coordScale(rangeBy.coordinate.of);

  const links: Map<string, ILinkNode> = new Map();
  for (const [linkId, node] of sub.links) {
    const restInParent: IAutoMovieTransform =
      node.parent === null ? node.restInParent : scaleTransform(node.restInParent);
    let joint: IPartJointInfo | undefined = node.joint;
    if (joint !== undefined && joint.unit === "m") {
      joint = {
        ...joint,
        home: joint.home * s,
        range:
          joint.range !== null
            ? ([joint.range[0] * s, joint.range[1] * s] as const)
            : null,
      };
    }
    if (joint?.motion !== undefined)
      joint = {
        ...joint,
        motion: mapBallFreedoms(joint.motion, (freedom) =>
          scaleFreedom(freedom, 1, leaderScale(freedom)),
        ),
      };
    links.set(linkId, {
      ...node,
      restInParent,
      ...(joint !== undefined ? { joint } : {}),
    });
  }

  const parts: ISubtreePart[] = sub.parts.map((p): ISubtreePart => {
    const scaled = scalePartGeometry(p.geometry, p.cell, p.solids, s);
    return {
      ...p,
      frameInLink: scaleTransform(p.frameInLink),
      geometry: scaled.geometry,
      ...(p.stem && { stem: bindPartBeam(p.stem, { values: {}, units: {}, scale: s },
        [...p.sourcePath, "element", "shape", "rule", "stem"], issues) }),
      cell: scaled.cell,
      solids: scaled.solids,
    };
  });

  const massItems: ISubtreeMassItem[] = sub.massItems.map((m) => ({
    ...m,
    mass: m.mass * s3,
    localCom: scaleVec(m.localCom),
    inertia: {
      x: m.inertia.x * s5,
      y: m.inertia.y * s5,
      z: m.inertia.z * s5,
    },
  }));

  const pendingAllocated: IPendingAllocated[] = sub.pendingAllocated.map(
    (pend) => ({
      ...pend,
      volume: pend.volume * s3,
      cells: pend.cells.map((cell) => ({
        ...cell,
        localCom: scaleVec(cell.localCom),
        unitInertia: {
          x: cell.unitInertia.x * s2,
          y: cell.unitInertia.y * s2,
          z: cell.unitInertia.z * s2,
        },
      })),
    }),
  );

  const ports: Map<string, ISubtreePort> = new Map();
  for (const [name, port] of sub.ports) {
    ports.set(name, {
      ...port,
      frame: scaleTransform(port.frame),
      ...(port.edgeRun && { edgeRun: mapEdgeRun(port.edgeRun, s, s, s) }),
      ...(port.fit !== undefined
        ? {
            fit: {
              ...port.fit,
              radius: port.fit.radius * s,
              clearance: [
                port.fit.clearance[0] * s,
                port.fit.clearance[1] * s,
              ] as const,
            },
          }
        : {}),
    });
  }

  const controls: Map<string, ISubtreeControl> = new Map();
  for (const [name, ctrl] of sub.controls) {
    const sc: number = unitScale(ctrl.unit);
    controls.set(
      name,
      sc === 1
        ? ctrl
        : {
            ...ctrl,
            home: ctrl.home * sc,
            range:
              ctrl.range !== null
                ? ([ctrl.range[0] * sc, ctrl.range[1] * sc] as const)
                : null,
          },
    );
  }

  const channels: Map<string, IAutoMovieGeometryPartCompiled.IChannel> = new Map();
  for (const [chId, ch] of sub.channels) {
    const sc: number = unitScale(ch.unit);
    channels.set(
      chId,
      sc === 1
        ? ch
        : {
            ...ch,
            rest: ch.rest * sc,
            range:
              ch.range !== null
                ? ([ch.range[0] * sc, ch.range[1] * sc] as const)
                : null,
            ...(ch.speed !== undefined ? { speed: ch.speed * sc } : {}),
            ...(ch.tolerance !== undefined ? { tolerance: ch.tolerance * sc } : {}),
          },
    );
  }

  const scaleSite = (site: ISubtreeSite): ISubtreeSite => ({
    ...site,
    frame: scaleTransform(site.frame),
    surface: scaleSiteSurface(site.surface, s, scaleVec, scaleRigid),
    ...(site.touches !== undefined
      ? { touches: scalePlaceSurface(site.touches, s, scaleVec, scaleRigid) }
      : {}),
    ...(site.width !== undefined ? { width: site.width * s } : {}),
    ...(site.depth !== undefined ? { depth: site.depth * s } : {}),
    ...(site.height !== undefined ? { height: site.height * s } : {}),
    ...(site.holds !== undefined ? { holds: scaleHolds(site.holds, s) } : {}),
    ...(site.load !== undefined ? { load: site.load * s2 } : {}),
  });
  const sites: Map<string, ISubtreeSite> = new Map();
  for (const [name, site] of sub.sites) sites.set(name, scaleSite(site));
  const keyedSites: Map<string, ISubtreeSite> = new Map();
  for (const [key, site] of sub.keyedSites) keyedSites.set(key, scaleSite(site));

  const bands: Map<string, ISubtreeBand> = new Map();
  for (const [name, band] of sub.bands) {
    const newFrame: IAutoMovieTransform = scaleTransform(band.frame);
    bands.set(name, {
      ...band,
      frame: newFrame,
      partFrame: transformToPartFrame(newFrame),
      jointFrame: scaleTransform(band.jointFrame),
      restFrame: scaleTransform(band.restFrame),
      radius: band.radius * s,
      interval: [band.interval[0] * s, band.interval[1] * s] as const,
      centerOffset: band.centerOffset * s,
      width: band.width * s,
      centerInJoint: scaleVec(band.centerInJoint),
      coaxialGap: band.coaxialGap * s,
      measuredGap: band.measuredGap * s,
    });
  }

  /** A drawing keeps its stated form, and carries its frame and its factor. */
  const scaleDrawn = <Drawn extends ISubtreeBoundary | ISubtreeOccurrence>(drawn: Drawn) => {
    const { scale: prev, ...rest } = drawn;
    const nextScale: number = (prev ?? 1) * s;
    return {
      ...rest,
      frameInLink: scaleTransform(drawn.frameInLink),
      ...(nextScale !== 1 ? { scale: nextScale } : {}),
    };
  };
  const boundaries: Map<string, ISubtreeBoundary> = new Map();
  for (const [name, bn] of sub.boundaries) boundaries.set(name, scaleDrawn(bn));
  const seams: ISubtreeSeam[] = sub.seams.map((seam) => ({
    ...seam,
    // The gap that a seam allows is a length of the assembly.
    policy: { ...seam.policy, distance: seam.policy.distance * s },
    a: seam.a ? scaleDrawn(seam.a) : null,
    b: seam.b ? scaleDrawn(seam.b) : null,
  }));
  const occurrences: ISubtreeOccurrence[] = sub.occurrences.map((occ) => ({
    ...scaleDrawn(occ),
    ...(occ.measured && {
      measured: { kg: occ.measured.kg * s3, volume: occ.measured.volume * s3 },
    }),
  }));

  const couplings = sub.couplings.map((entry) => ({
    ...entry,
    row: scaleRigCoupling(entry.row, coordScale, s),
  }));

  const lights: ISubtreeLight[] = sub.lights.map((entry) => ({
    ...entry,
    light: scaleLightSpec(entry.light, s, scaleTransform),
  }));

  const scaleLineAnchor = (
    anchor: IPartLineSpec.IAnchor,
  ): IPartLineSpec.IAnchor => ({
    ...anchor,
    portFrame: scaleTransform(anchor.portFrame),
    ...(anchor.offset !== undefined
      ? {
          offset: [
            anchor.offset[0] * s,
            anchor.offset[1] * s,
            anchor.offset[2] * s,
          ] as const,
        }
      : {}),
  });
  const lines: IPartLineSpec[] = sub.lines.map((lineSpec) => ({
    ...lineSpec,
    from: scaleLineAnchor(lineSpec.from),
    to: scaleLineAnchor(lineSpec.to),
    ...(lineSpec.through !== undefined
      ? {
          through: lineSpec.through.map((pass) => ({
            ...pass,
            at: scaleLineAnchor(pass.at),
            round:
              pass.round !== null
                ? {
                    ...pass.round,
                    radius: pass.round.radius * s,
                    ...(pass.round.clearance !== undefined
                      ? { clearance: pass.round.clearance * s }
                      : {}),
                  }
                : null,
          })),
        }
      : {}),
    radius: lineSpec.radius !== null ? lineSpec.radius * s : null,
    section:
      lineSpec.section !== null
        ? {
            ...lineSpec.section,
            width: lineSpec.section.width * s,
            thickness: lineSpec.section.thickness * s,
          }
        : null,
    length: lineSpec.length !== null ? lineSpec.length * s : null,
    matter: lineSpec.matter && scaleLineMatter(lineSpec.matter, s),
    ...(lineSpec.deviation !== undefined
      ? { deviation: lineSpec.deviation * s }
      : {}),
  }));

  const webs: IPartWebSpec[] = sub.webs.map((web) => ({
    ...web,
    anchors: web.anchors.map((anchor) => ({
      ...anchor,
      localPoint: scaleVec(anchor.localPoint),
    })),
  }));

  const yields: Map<string, IAutoMovieModelYield> = new Map();
  for (const [id, give] of sub.yields) yields.set(id, scaleYield(give, s));
  const yieldHolds: Map<string, ISubtreeYieldHold> = new Map();
  for (const [id, hold] of sub.yieldHolds) {
    yieldHolds.set(id, {
      ...hold,
      frame: scaleTransform(hold.frame),
      ...(hold.surface && { surface: scalePlaceSurface(hold.surface, s, scaleVec, scaleRigid) }),
    });
  }

  const forms: ISubtreeForm[] = sub.forms.map((f) => {
    const chScale: number = coordScale(f.channel);
    return {
      ...f,
      frameInLink: scaleTransform(f.frameInLink),
      restVolume: f.restVolume * s3,
      rows: f.rows.map((row) => ({
        ...row,
        at: row.at * chScale,
        travel: row.travel * s,
      })),
    };
  });

  const stated: IAutoMovieModelProducts.IStatedRig[] = sub.stated.map((row) => ({
    ...row,
    ...moveStatedPlaces(row, {
      factor: s,
      frame: (_link, frame) => scaleRigid(frame),
      point: (_link, point) => scaleVec(point),
      direction: (_link, direction) => direction,
      offset: (_id, point) => scaleVec(point),
    }),
    ...(row.loose && { loose: row.loose.map((one) => scaleLoose(one, s)) }),
    // A tolerance is stated for the world, so it does not follow the size of the part.
    ...(row.relations && {
      relations: row.relations.map((one) =>
        one.type === "covered" ? one : { ...one, gap: one.gap * s }),
    }),
    ...(row.carriers && {
      carriers: row.carriers.map(({ speed, acceleration, braking, ...one }) => ({
        ...one,
        ...(speed !== undefined && { speed: speed * s }),
        ...(acceleration !== undefined && { acceleration: acceleration * s }),
        ...(braking !== undefined && { braking: braking * s }),
      })),
    }),
    ...(row.habits && {
      habits: row.habits.map((habit) => ({
        ...habit,
        quantity: {
          ...habit.quantity,
          value: habit.quantity.value * unitScale(habit.quantity.unit),
        },
      })),
    }),
    ...(row.sounds && {
      sounds: row.sounds.map((sound) => ({
        ...sound,
        values: sound.values.map((one) => ({ ...one, value: one.value * coordScale(one.of) })),
      })),
    }),
    ...(row.sites !== undefined
      ? {
          sites: row.sites.map((site) => ({
            ...site,
            on:
              site.on.type === "link"
                ? { ...site.on, frame: scaleRigid(site.on.frame) }
                : site.on,
            ...(site.surface !== undefined
              ? { surface: scaleRigSurface(site.surface, s, scaleVec) }
              : {}),
            ...(site.habit !== undefined
              ? { habit: site.habit.map(scaleVec) }
              : {}),
          })),
        }
      : {}),
    ...(row.couplings !== undefined
      ? {
          couplings: row.couplings.map((c) => scaleRigCoupling(c, coordScale, s)),
        }
      : {}),
    ...(row.coordinates !== undefined
      ? {
          coordinates: row.coordinates.map((one) =>
            scaleFreedom(one, coordScale(one.coordinate.of), leaderScale(one)),
          ),
        }
      : {}),
    ...(row.symmetries !== undefined
      ? {
          symmetries: row.symmetries.map((symmetry) => ({
            ...symmetry,
            map: { ...symmetry.map, point: scaleVec(symmetry.map.point) },
          })),
        }
      : {}),
  }));

  const outputs: IAutoMovieModelOutput[] = sub.outputs.map((output) =>
    scaleModelOutput(output, coordScale, s, s3),
  );

  const scaleFlight = (
    flight: NonNullable<ISubtree["flight"]>,
  ): NonNullable<ISubtree["flight"]> => ({
    ...flight,
    drag:
      flight.drag !== null
        ? { ...flight.drag, area: flight.drag.area * s2 }
        : null,
    contact:
      flight.contact !== null && flight.contact.embed !== undefined
        ? { ...flight.contact, embed: flight.contact.embed * s }
        : flight.contact,
  });

  return {
    ...sub,
    ...(sub.partLaws && { partLaws: sub.partLaws.map((scope) => scope.laws.stems || scope.laws.fits
      ? { ...scope, scale: (scope.scale ?? 1) * s }
      : scope) }),
    stated,
    links,
    parts,
    ...(sub.bodyGroups !== undefined
      ? {
          bodyGroups: sub.bodyGroups.map((group) => ({
            ...group,
            solids: scalePartSolids(group.solids, s),
          })),
        }
      : {}),
    massItems,
    pendingAllocated,
    ports,
    controls,
    channels,
    sites,
    keyedSites,
    bands,
    boundaries,
    seams,
    occurrences,
    couplings,
    outputs,
    lights,
    lines,
    webs,
    yields,
    yieldHolds,
    forms,
    ...(sub.ownFlight !== undefined ? { ownFlight: scaleFlight(sub.ownFlight) } : {}),
    ...(sub.flight !== undefined ? { flight: scaleFlight(sub.flight) } : {}),
    ...(sub.leafMeta !== undefined
      ? {
          leafMeta: {
            ...sub.leafMeta,
            scale: (sub.leafMeta.scale ?? 1) * s,
          },
        }
      : {}),
  };
}

function scaleRigRange(range: IAutoMovieRigRange, factor: number): IAutoMovieRigRange {
  return factor === 1
    ? range
    : { least: range.least * factor, most: range.most * factor };
}

function scaleCouplingTie<T extends IAutoMovieRigCouplingTie>(
  tie: T,
  coordScale: (id: string) => number,
  slackScale: number,
): T {
  const scaledWhile: readonly IAutoMovieRigCondition[] | undefined = tie.while?.map(
    (cond): IAutoMovieRigCondition => ({
      ...cond,
      range: scaleRigRange(cond.range, coordScale(cond.coordinate.of)),
    }),
  );
  const scaledOneWay =
    tie.oneWay !== undefined && tie.oneWay.pitch !== undefined && slackScale !== 1
      ? { ...tie.oneWay, pitch: tie.oneWay.pitch * slackScale }
      : tie.oneWay;
  return {
    ...tie,
    ...(scaledWhile !== undefined ? { while: scaledWhile } : {}),
    ...(scaledOneWay !== undefined ? { oneWay: scaledOneWay } : {}),
  };
}

function scaleRigCoupling(
  row: IAutoMovieRigCoupling,
  coordScale: (id: string) => number,
  lengthScale: number,
): IAutoMovieRigCoupling {
  switch (row.type) {
    case "table": {
      const ls: number = coordScale(row.leader.of);
      const fs: number = coordScale(row.follower.of);
      const base = scaleCouplingTie(row, coordScale, fs);
      return ls === 1 && fs === 1
        ? base
        : {
            ...base,
            rows: base.rows.map((r) => ({
              leader: r.leader * ls,
              follower: r.follower * fs,
            })),
          };
    }
    case "sum": {
      const outScale: number =
        row.holds !== undefined
          ? coordScale(row.holds.of)
          : row.terms.length > 0
            ? coordScale(row.terms[0]!.coordinate.of)
            : 1;
      const base = scaleCouplingTie(row, coordScale, outScale);
      return {
        ...base,
        terms: base.terms.map((term) => {
          const cs: number = coordScale(term.coordinate.of);
          const ts: number = term.times !== undefined ? coordScale(term.times.of) : 1;
          if (term.table !== undefined) {
            const nextFactor: number = (term.factor * outScale) / ts;
            const { count, ...rest } = term;
            return {
              ...rest,
              ...(count && nextFactor === term.factor ? { count } : {}),
              factor: nextFactor,
              table:
                cs === 1
                  ? term.table
                  : {
                      ...term.table,
                      rows: term.table.rows.map((r) => ({
                        at: r.at * cs,
                        value: r.value,
                      })),
                    },
            };
          }
          const nextFactor: number = (term.factor * outScale) / (cs * ts);
          const { count, ...rest } = term;
          return {
            ...rest,
            ...(count && nextFactor === term.factor ? { count } : {}),
            factor: nextFactor,
          };
        }),
        range: scaleRigRange(base.range, outScale),
      };
    }
    case "rod": {
      const base = scaleCouplingTie(row, coordScale, lengthScale);
      return {
        ...base,
        crank: base.crank * lengthScale,
        rod: base.rod * lengthScale,
        ...(base.offset !== undefined ? { offset: base.offset * lengthScale } : {}),
      };
    }
    case "swing": {
      const fs: number = coordScale(row.follower.of);
      const scaledWhile: readonly IAutoMovieRigCondition[] | undefined = row.while?.map(
        (cond): IAutoMovieRigCondition => ({
          ...cond,
          range: scaleRigRange(cond.range, coordScale(cond.coordinate.of)),
        }),
      );
      return {
        ...row,
        ...(scaledWhile !== undefined ? { while: scaledWhile } : {}),
        rows:
          fs === 1
            ? row.rows
            : row.rows.map((r) => ({ angle: r.angle, follower: r.follower * fs })),
      };
    }
    case "latch":
      return {
        ...row,
        free: scaleRigRange(row.free, coordScale(row.by.of)),
      };
    case "loop":
      return { ...row, hold: scaleHolds(row.hold, lengthScale) };
  }
}

function scaleModelOutput(
  output: IAutoMovieModelOutput,
  coordScale: (id: string) => number,
  s: number,
  s3: number,
): IAutoMovieModelOutput {
  const chScale: number = coordScale(output.channel);
  switch (output.to.type) {
    case "fill":
      return {
        ...output,
        factor: output.factor / chScale,
        to:
          output.to.mass !== undefined
            ? { ...output.to, mass: output.to.mass * s3 }
            : output.to,
      };
    case "light":
      return {
        ...output,
        factor:
          output.to.property === "range"
            ? (output.factor * s) / chScale
            : output.factor / chScale,
      };
    case "stream":
      return {
        ...output,
        factor: (output.factor * s3) / chScale,
        to: {
          ...output.to,
          speed: output.to.speed * s,
          falls: output.to.falls * s,
        },
      };
    case "morph":
    case "material":
    case "scale":
      return chScale === 1 ? output : { ...output, factor: output.factor / chScale };
  }
}

function scaleLightSpec(
  light: IAutoMovieLight,
  factor: number,
  scaleTransform: (t: IAutoMovieTransform) => IAutoMovieTransform,
): IAutoMovieLight {
  return scaleEnvironmentLight(
    { ...light, transform: scaleTransform(light.transform) },
    factor,
  );
}

function scaleRigSurface(
  surface: IAutoMovieRigSurface,
  factor: number,
  scaleVec: (v: IAutoMovieVector3) => IAutoMovieVector3,
): IAutoMovieRigSurface {
  switch (surface.type) {
    case "point":
    case "solid":
      return surface;
    case "line":
      return {
        ...surface,
        points: surface.points.map(scaleVec),
        radius: surface.radius * factor,
      };
    case "patch":
      return {
        ...surface,
        outline: surface.outline.map((c) => ({ x: c.x * factor, z: c.z * factor })),
      };
  }
}

function scalePlaceSurface(
  surface: IAutoMovieModelPlaceSurface,
  factor: number,
  scaleVec: (v: IAutoMovieVector3) => IAutoMovieVector3,
  scaleRigid: (r: IAutoMovieRigidTransform) => IAutoMovieRigidTransform,
): IAutoMovieModelPlaceSurface {
  const framePart =
    surface.frame !== undefined ? { frame: scaleRigid(surface.frame) } : {};
  switch (surface.type) {
    case "point":
      return { ...surface, ...framePart };
    case "line":
      return {
        ...surface,
        ...framePart,
        points: surface.points.map(scaleVec),
        radius: surface.radius * factor,
      };
    case "patch":
      return {
        ...surface,
        ...framePart,
        outline: surface.outline.map((c) => ({ x: c.x * factor, z: c.z * factor })),
      };
  }
}

/** Reflect a stated surface. One stated by sizes is centred on its own frame, so only that turns. */
function mirrorSiteSurface(
  surface: IAutoMoviePartSurface["surface"],
  across: "x" | "z",
): IAutoMoviePartSurface["surface"] {
  if (surface === undefined) return undefined;
  switch (surface.type) {
    case "point":
    case "line":
    case "patch":
      return mirrorPlaceSurface(surface, across);
    case "span":
    case "rectangle":
    case "round":
      return surface.frame === undefined
        ? surface
        : { ...surface, frame: mirrorLaidFrame(surface.frame, across) };
    case "facing":
      return surface;
  }
}

function scaleSiteSurface(
  surface: IAutoMoviePartSurface["surface"],
  factor: number,
  scaleVec: (v: IAutoMovieVector3) => IAutoMovieVector3,
  scaleRigid: (r: IAutoMovieRigidTransform) => IAutoMovieRigidTransform,
): IAutoMoviePartSurface["surface"] {
  if (surface === undefined) return undefined;
  switch (surface.type) {
    case "point":
    case "line":
    case "patch":
      return scalePlaceSurface(surface, factor, scaleVec, scaleRigid);
    case "span":
      return {
        ...surface,
        ...(surface.frame !== undefined ? { frame: scaleRigid(surface.frame) } : {}),
        length:
          typeof surface.length === "number" ? surface.length * factor : surface.length,
        ...(surface.radius !== undefined
          ? {
              radius:
                typeof surface.radius === "number"
                  ? surface.radius * factor
                  : surface.radius,
            }
          : {}),
      };
    case "rectangle":
      return {
        ...surface,
        ...(surface.frame !== undefined ? { frame: scaleRigid(surface.frame) } : {}),
        width: typeof surface.width === "number" ? surface.width * factor : surface.width,
        depth: typeof surface.depth === "number" ? surface.depth * factor : surface.depth,
      };
    case "round":
      return {
        ...surface,
        ...(surface.frame !== undefined ? { frame: scaleRigid(surface.frame) } : {}),
        radius:
          typeof surface.radius === "number" ? surface.radius * factor : surface.radius,
        ...(surface.thickness !== undefined
          ? {
              thickness:
                typeof surface.thickness === "number"
                  ? surface.thickness * factor
                  : surface.thickness,
            }
          : {}),
      };
    case "facing":
      return surface;
  }
}
