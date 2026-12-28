import type {
  IAutoMovieCompiledModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelOutput,
  IAutoMovieModelPart,
  IAutoMovieModelPhysics,
  IAutoMovieModelPlace,
  IAutoMovieModelPlaceSurface,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieModelRig,
  IAutoMovieModelYield,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartBand,
  IAutoMoviePartBoundary,
  IAutoMoviePartCopy,
  IAutoMoviePartFixed,
  IAutoMoviePartForm,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartImport,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
  IAutoMoviePartYield,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieRigChannel,
  IAutoMovieRigCoupling,
  IAutoMovieRigMaterial,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartInput } from "../../model/IAutoMovieGeometryPartInput";
import type { IModelForm } from "../model-form/IModelForm";
import { modelForms } from "../model-form/modelForms";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { invertFrame } from "../model-runtime/invertFrame";
import { joinStatedRigs } from "../model-runtime/joinStatedRigs";
import { modelDrag } from "../model-runtime/modelDrag";
import { modelOutcome } from "../model-runtime/modelOutcome";
import { modelRestitution } from "../model-runtime/modelRestitution";
import { modelResult } from "../model-runtime/modelResult";
import { nestStatedRig } from "../model-runtime/nestStatedRig";
import { nestedMaterials } from "../model-runtime/nestedMaterials";
import { suppliedModel } from "../model-runtime/suppliedModel";
import { UNSTATED_LOOK } from "../physical-material/UNSTATED_LOOK";
import { namedSubstances } from "../physical-material/namedSubstances";
import { digestPlainContent } from "../plain-content/digestPlainContent";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { multiply } from "../rotation/quaternion/multiply";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { distance, dot, scale, subtract } from "../vectors/vector3";
import type { IAssemblyNames } from "./IAssemblyNames";
import type { IPartMassContribution } from "./IPartMassContribution";
import { aggregatePartMass } from "./aggregatePartMass";
import { balanceAllocated } from "./balanceAllocated";
import { bindPartPayload } from "./bindPartPayload";
import { checkPartFit } from "./checkPartFit";
import { divideAllocated } from "./divideAllocated";
import { evaluatePartExpression } from "./evaluatePartExpression";
import { partFrameToTransform } from "./partFrameToTransform";
import { partLook } from "./partLook";
import { partMatter } from "./partMatter";
import { partSurface } from "./partSurface";
import { resolvePartCouplings } from "./resolvePartCouplings";
import { stateAssemblyCoupling } from "./stateAssemblyCoupling";
import { stateAssemblyRig } from "./stateAssemblyRig";
import { transformToPartFrame } from "./transformToPartFrame";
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
    const activeRefs: Set<string> = new Set();
    const unstatedLooks: Map<"color" | "roughness", IUnstatedLook> = new Map();
    const baseValues: Readonly<Record<string, number>> = input.bindings ?? {};
    const baseUnits: Readonly<Record<string, string>> = input.units ?? {};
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
    for (const pending of rootTree.pendingAllocated) {
      issues.tell(
        "model.mass",
        "reference",
        pending.path,
        `Allocated leaf weight requires an enclosing assembly totalKg.`,
        pending.share,
      );
    }

    // Build global link rest frames and parent/child maps from root outward.
    const linkFramesMap: Map<string, IAutoMovieTransform> = new Map();
    const linkParentsMap: Map<string, string | null> = new Map();
    const linkChildrenMap: Map<string, string[]> = new Map();
    const jointHomesMap: Map<string, number> = new Map();
    const jointDrivesMap: Map<string, "independent" | "follower" | "passive"> = new Map();
    const explicitDrivesMap: Map<string, "independent" | "follower" | "passive"> = new Map();
    const jointPathsMap: Map<string, readonly (string | number)[]> = new Map();

    const orderedLinks: readonly string[] = orderLinks(rootTree);
    for (const linkId of orderedLinks) {
      const node: ILinkNode = rootTree.links.get(linkId)!;
      const parentFrame: IAutoMovieTransform =
        node.parent === null ? identity() : linkFramesMap.get(node.parent)!;
      const restFrame: IAutoMovieTransform =
        node.parent === null ? identity() : compose(parentFrame, node.restInParent);
      linkFramesMap.set(linkId, restFrame);
      linkParentsMap.set(linkId, node.parent);
      if (!linkChildrenMap.has(linkId)) linkChildrenMap.set(linkId, []);
      if (node.parent !== null) {
        const list: string[] | undefined = linkChildrenMap.get(node.parent);
        if (list) list.push(linkId);
        else linkChildrenMap.set(node.parent, [linkId]);
      }
      if (node.joint) {
        jointHomesMap.set(linkId, node.joint.home);
        jointDrivesMap.set(linkId, node.joint.drive);
        if (node.joint.explicitDrive !== undefined)
          explicitDrivesMap.set(linkId, node.joint.explicitDrive);
        jointPathsMap.set(linkId, node.joint.path);
      }
    }

    // Materialize parts, solids, cells, features and links in model rest coordinates.
    const parts: IAutoMovieModelPart[] = [];
    const solids: Record<string, IAutoMoviePhysicalShape[]> = {};
    const cells: Map<string, IAutoMovieCompiledModel.ICell> = new Map();
    const features: IAutoMovieModelProducts.IFeature[] = [];
    const partLinks: Record<string, string> = {};
    const fixedParts: string[] = [];
    const partsByLink: Map<string, string[]> = new Map();
    const surfaces: Record<string, string> = {};

    for (const item of rootTree.parts) {
      const linkFrame: IAutoMovieTransform = linkFramesMap.get(item.link) ?? identity();
      const restTransform: IAutoMovieTransform = compose(linkFrame, item.frameInLink);
      const part: IAutoMovieModelPart = {
        id: item.id,
        name: item.name,
        geometry: item.geometry,
        transform: restTransform,
        material: item.material,
        attachedBone: null,
      };
      parts.push(part);
      partLinks[item.id] = item.link;
      if (item.link === rootTree.rootLink) fixedParts.push(item.id);
      const linkList: string[] | undefined = partsByLink.get(item.link);
      if (linkList) linkList.push(item.id);
      else partsByLink.set(item.link, [item.id]);
      if (item.surface !== null) surfaces[item.id] = item.surface;
      if (!item.drawnOnly && item.cell !== null) cells.set(item.id, item.cell);
      if (!item.drawnOnly && item.solids.length > 0) {
        const mount = prepareCompose({
          position: linkFrame.translation,
          rotation: linkFrame.rotation,
        });
        solids[item.id] = item.solids.map(
          (shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape => ({
            ...shape,
            transform: mount(shape.transform),
          }),
        );
      }
      const featurePath: readonly [string, ...string[]] = [
        item.occurrence[0] ?? item.id,
        ...item.occurrence.slice(1),
      ];
      features.push({
        partId: item.id,
        frame: restTransform,
        cells: cells.has(item.id) ? [item.featureIndex] : [],
        source:
          item.featureIndex > 0
            ? { path: featurePath, feature: item.featureIndex }
            : { path: featurePath },
      });
    }

    // Build compiled joints list in topological order from root outward.
    const joints: IAutoMovieModelProducts.IJoint[] = [];
    for (const linkId of orderedLinks) {
      const node: ILinkNode = rootTree.links.get(linkId)!;
      if (!node.joint) continue;
      const jointEntry: IAutoMovieModelProducts.IJoint = {
        id: linkId,
        kind: node.joint.kind === "slide" ? "slider" : "hinge",
        parent: node.parent === rootTree.rootLink ? null : node.parent,
        rest: node.restInParent,
        parts: partsByLink.get(linkId) ?? [],
        axes: [
          {
            channel: "travel",
            direction: { x: 0, y: 1, z: 0 },
            unit: node.joint.unit,
            range: node.joint.range,
            ...(node.joint.home !== 0 && { home: node.joint.home }),
          },
        ],
      };
      joints.push(jointEntry);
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
    );
    // A coordinate that a law leaves some room keeps a value of its own.
    const followerTargets: ReadonlySet<string> = new Set(
      laws
        .filter(({ slack }) => slack === undefined || slack[0] === slack[1])
        .map((law) => law.id),
    );

    // Transform each resolved mass contribution ONCE into model rest coordinates.
    const contributions: IPartMassContribution[] = rootTree.massItems.map(
      (item: ISubtreeMassItem): IPartMassContribution => {
        const linkFrame: IAutoMovieTransform = linkFramesMap.get(item.link) ?? identity();
        const worldCom: IAutoMovieVector3 = preparePoint({
          position: linkFrame.translation,
          rotation: linkFrame.rotation,
        })(item.localCom);
        return {
          partId: item.partId,
          link: item.link,
          mass: item.mass,
          centerOfMass: worldCom,
          inertia: item.inertia,
          inertiaRotation: multiply(linkFrame.rotation, item.localInertiaRotation),
          path: item.path,
        };
      },
    );

    const { masses, moments, properties, linkProperties } = aggregatePartMass(
      contributions,
      linkFramesMap,
      issues,
    );
    const unweighed: string[] = parts
      .filter((part: IAutoMovieModelPart): boolean => !Object.hasOwn(masses, part.id))
      .map((part: IAutoMovieModelPart): string => part.id);

    // Finalize public ports, controls, sites, bands, boundaries, seams, occurrences.
    const ports: Record<string, IAutoMovieGeometryPartCompiled.IPort> = {};
    for (const [name, port] of rootTree.ports) {
      const linkFrame: IAutoMovieTransform = linkFramesMap.get(port.link) ?? identity();
      ports[name] = {
        link: port.link,
        frame: port.frame,
        restFrame: compose(linkFrame, port.frame),
        accepts: port.accepts,
        ...(port.fit !== undefined ? { fit: port.fit } : {}),
        occurrence: port.occurrence,
      };
    }

    const controls: Record<string, IAutoMovieGeometryPartCompiled.IControl> = {};
    for (const [name, control] of rootTree.controls) {
      if (control.kind === "joint") {
        const node: ILinkNode | undefined = rootTree.links.get(control.target);
        const info: IPartJointInfo | undefined = node?.joint;
        const drive = info?.drive ?? control.drive;
        const isFollower: boolean = drive === "follower" || followerTargets.has(control.target);
        controls[name] = {
          kind: "joint",
          target: control.target,
          ...(control.axisId !== undefined ? { axisId: control.axisId } : {}),
          drive: isFollower ? "follower" : drive,
          writable: !isFollower && drive === "independent",
          unit: info?.unit ?? control.unit,
          range: info ? info.range : control.range,
          home: info ? info.home : control.home,
          occurrence: control.occurrence,
        };
      } else {
        const channel: IAutoMovieGeometryPartCompiled.IChannel | undefined =
          rootTree.channels.get(control.target);
        const isFollower: boolean = followerTargets.has(control.target);
        controls[name] = {
          kind: "channel",
          target: control.target,
          drive: isFollower ? "follower" : "independent",
          writable: !isFollower,
          unit: channel?.unit ?? control.unit,
          range: channel?.range ?? control.range,
          home: channel?.rest ?? control.home,
          occurrence: control.occurrence,
        };
      }
    }

    const sites: Record<string, IAutoMovieGeometryPartCompiled.ISite> = {};
    const affordances: IAutoMovieModelPlace[] = [];
    const contacts: IAutoMovieModelProducts.IContact[] = [];
    for (const [name, site] of rootTree.sites) {
      const linkFrame: IAutoMovieTransform = linkFramesMap.get(site.link) ?? identity();
      const restFrame: IAutoMovieTransform = compose(linkFrame, site.frame);
      sites[name] = {
        link: site.link,
        frame: site.frame,
        restFrame,
        surface: site.surface,
        ...(site.width !== undefined ? { width: site.width } : {}),
        ...(site.depth !== undefined ? { depth: site.depth } : {}),
        ...(site.height !== undefined ? { height: site.height } : {}),
        ...(site.holds !== undefined ? { holds: site.holds } : {}),
        ...(site.material !== undefined ? { material: site.material } : {}),
        occurrence: site.occurrence,
      };
      affordances.push({
        id: name,
        frame: restFrame,
        extent: null,
        ...(site.width !== undefined ? { width: site.width } : {}),
        ...(site.depth !== undefined ? { depth: site.depth } : {}),
        ...(site.height !== undefined ? { height: site.height } : {}),
        ...(site.touches !== undefined ? { surface: site.touches } : {}),
        ...(site.holds !== undefined ? { holds: site.holds } : {}),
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
      const carrierPart: string | undefined = partsByLink.get(site.link)?.[0];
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
    const takenSiteIds: Set<string> = new Set(Object.keys(sites));
    for (const [holdId, hold] of rootTree.yieldHolds) {
      const linkFrame: IAutoMovieTransform = linkFramesMap.get(hold.link) ?? identity();
      const restFrame: IAutoMovieTransform = compose(linkFrame, hold.frame);
      // Reuse an existing public site on the same link at the same point when present.
      let matchedSite: string | undefined;
      for (const [siteName, existing] of Object.entries(sites)) {
        if (
          existing.link === hold.link &&
          distance(existing.restFrame.translation, restFrame.translation) <= 1e-6
        ) {
          matchedSite = siteName;
          break;
        }
      }
      if (matchedSite !== undefined) {
        holdRemap.set(holdId, matchedSite);
        continue;
      }
      const finalId: string = allocateId(takenSiteIds, holdId);
      holdRemap.set(holdId, finalId);
      sites[finalId] = {
        link: hold.link,
        frame: hold.frame,
        restFrame,
        surface: { type: "point" },
        occurrence: hold.occurrence,
      };
      affordances.push({
        id: finalId,
        frame: restFrame,
        extent: null,
        surface: { type: "point" },
        ...(hold.link !== rootTree.rootLink ? { rides: hold.link } : {}),
      });
      const carrierPart: string | undefined =
        hold.carrierPart ?? partsByLink.get(hold.link)?.[0];
      if (carrierPart !== undefined) {
        contacts.push({
          id: finalId,
          part: carrierPart,
          point: restFrame.translation,
          normal: rotateVector(restFrame.rotation, { x: 0, y: 1, z: 0 }),
        });
      }
    }

    const compiledYields: Record<string, IAutoMovieModelYield> = {};
    for (const [partId, give] of rootTree.yields) {
      if (give.type === "squeeze") {
        compiledYields[partId] = give;
      } else {
        const held: string[] = [];
        const seenHeld: Set<string> = new Set();
        for (const id of give.held) {
          const mapped: string = holdRemap.get(id) ?? id;
          if (!seenHeld.has(mapped)) {
            seenHeld.add(mapped);
            held.push(mapped);
          }
        }
        compiledYields[partId] = { ...give, held };
      }
    }

    const bands: Record<string, IAutoMovieGeometryPartCompiled.IBand> = {};
    for (const [name, band] of rootTree.bands) {
      const linkFrame: IAutoMovieTransform = linkFramesMap.get(band.link) ?? identity();
      const restFrame: IAutoMovieTransform = compose(linkFrame, band.frame);
      bands[name] = {
        ...band,
        restFrame,
      };
    }

    const boundaries: Record<string, IAutoMovieGeometryPartCompiled.IBoundary> = {};
    for (const [name, boundary] of rootTree.boundaries) {
      boundaries[name] = finalizeBoundary(boundary, linkFramesMap);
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
            link: occ.link,
            frameInLink: occ.frameInLink,
            restFrame: compose(linkFrame, occ.frameInLink),
            detail: occ.detail,
            detailStated: occ.detailStated,
            partIds: occ.partIds,
            drawingForm: occ.drawingForm,
            requiresDrawing: occ.requiresDrawing,
            deforming: occ.deforming,
            drawnOnly: occ.drawnOnly,
            ...(occ.imported ? { imported: true as const } : {}),
            material: occ.material,
            sourcePath: occ.sourcePath,
          };
        },
      );

    // One id means one look and one image, whichever part or model brought it.
    const materials: IAutoMovieMaterial[] = firstOfEach(rootTree.materials);
    const images: IAutoMovieImage[] = firstOfEach(rootTree.images);
    for (const [field, { path, names }] of unstatedLooks)
      issues.warn(
        "model.material",
        "unsupported",
        path,
        `Neither the material nor the part states the ${field} of ${[...new Set(names)].join(", ")}. ` +
          `Drawn with ${UNSTATED_LOOK[field]}, which is no measurement.`,
        names[0]!,
        `State the ${field} on the part.`,
      );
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
      frictions: {},
      yields: compiledYields,
      entity: null,
      material: null,
      contact,
      friction: null,
      kineticFriction: null,
      restitution,
      drag,
      spans: [],
      stems: {},
      fractures: [],
      dimensions: properties ? { mass: properties.mass } : {},
      provenance: {
        models: {},
        bands: {},
        figures: {},
        units: properties ? { mass: "kg" } : {},
      },
    };

    const scene: IAutoMovieModel = {
      id: input.id,
      name: input.id,
      origin: "generated",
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
      affordances,
      asset: null,
      ...(rootTree.outputs.length > 0 ? { outputs: rootTree.outputs } : {}),
    };

    return {
      id: input.id,
      rootLink: rootTree.rootLink,
      model: compiledModel,
      scene,
      fixedParts,
      features,
      contacts,
      unweighed,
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
      bands,
      boundaries,
      seams,
      occurrences,
      channels: channelsRecord,
      laws,
      latches,
      statedRig,
      substances: namedSubstances([
        ...Object.values(surfaces),
        ...Object.values(solids).flatMap((shapes) =>
          shapes.map(({ material }) => material),
        ),
        ...[...rootTree.sites.values()].flatMap(({ material }) => material ?? []),
        ...[...rootTree.bands.values()].map(({ material }) => material),
      ]),
    };

    function buildUse(
      use: IAutoMoviePartUse,
      occPath: readonly string[],
      sourcePath: readonly (string | number)[],
      enclosingDetail: IDetail,
      enclosingValues: Readonly<Record<string, number>>,
      enclosingUnits: Readonly<Record<string, string>>,
      issues: ModelIssues,
      copyOverride?: IAutoMoviePartCopy,
    ): ISubtree {
      const mergedUnits: Readonly<Record<string, string>> = use.draw?.units
        ? { ...enclosingUnits, ...use.draw.units }
        : enclosingUnits;
      const mergedValues: Record<string, number> = {
        ...enclosingValues,
      };
      if (use.draw?.fixed) {
        for (const [k, v] of Object.entries(use.draw.fixed)) {
          if (typeof v === "number") mergedValues[k] = v;
        }
      }
      if (use.bindings) {
        for (const [k, expr] of Object.entries(use.bindings)) {
          const val: number | undefined = issues.attempt(
            "model.bind",
            [...sourcePath, "bindings", k],
            (): number =>
              evaluatePartExpression(expr, enclosingValues, enclosingUnits),
          );
          if (val !== undefined) mergedValues[k] = val;
        }
      }
      if (use.values) {
        for (const [k, v] of Object.entries(use.values)) mergedValues[k] = v;
      }
      if (copyOverride?.values) {
        for (const [k, v] of Object.entries(copyOverride.values))
          mergedValues[k] = v;
      }

      // A copy comes before its use, then the root that the use refers to, then what encloses it.
      const detailOf = (referred?: "low" | "high"): IDetail => {
        const own: "low" | "high" | undefined = copyOverride?.detail ?? use.detail ?? referred;
        return own === undefined
          ? enclosingDetail
          : { detail: own, detailStated: occPath.length > 1 };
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
        const precompiled: IAutoMovieGeometryPartCompiled | null =
          input.resolveCompiled?.(refId, occPath) ?? null;
        if (precompiled !== null) {
          return subtreeFromCompiled(
            precompiled,
            occPath,
            sourcePath,
            detailOf(input.resolve?.(refId)?.detail),
            issues,
          );
        }
        const resolvedUse: IAutoMoviePartUse | null = input.resolve?.(refId) ?? null;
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
          return buildUse(
            rest,
            occPath,
            [...sourcePath, "part"],
            detailOf(referred),
            mergedValues,
            mergedUnits,
            issues,
          );
        } finally {
          activeRefs.delete(refId);
        }
      }

      return buildPart(
        part,
        occPath,
        sourcePath,
        detailOf(),
        mergedValues,
        mergedUnits,
        issues,
      );
    }

    function buildPart(
      part: IAutoMoviePart,
      occPath: readonly string[],
      sourcePath: readonly (string | number)[],
      detail: IDetail,
      values: Readonly<Record<string, number>>,
      units: Readonly<Record<string, string>>,
      issues: ModelIssues,
    ): ISubtree {
      switch (part.type) {
        case "leaf":
          return flying(part, buildLeaf(part, occPath, sourcePath, detail, values, units, issues));
        case "frame":
          return buildFrame(part, occPath, sourcePath, detail, values, units, issues);
        case "import":
          return buildImport(part, occPath, sourcePath, detail, values, units, issues);
        case "assembly":
          return flying(part, buildAssembly(part, occPath, sourcePath, detail, values, units, issues));
      }

      /** Read how the root part flies. A part of another one does not fly alone. */
      function flying(
        { flight }: Pick<IAutoMoviePartLeaf, "flight">,
        tree: ISubtree,
      ): ISubtree {
        if (flight === undefined || !isRootOccurrence(occPath)) return tree;
        type Flight = Pick<IAutoMovieModelPhysics, "drag" | "restitution" | "outcome">;
        const path = (key: keyof Flight): readonly (string | number)[] =>
          [...sourcePath, "flight", key];
        const read = <Key extends keyof Flight>(key: Key): Flight[Key] | undefined =>
          issues.attempt("model.bind", path(key), (): Flight[Key] =>
            bindPartPayload<Flight>({ [key]: flight[key] }, values, units)[key]);
        tree.flight = {
          restitution: modelRestitution(read("restitution"), path("restitution"), issues),
          drag: modelDrag(read("drag")),
          contact: modelOutcome(
            read("outcome"),
            false,
            path("outcome"),
            [...path("outcome"), "fracture"],
            issues,
          ),
        };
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
    ): ISubtree {
      const tree: ISubtree = emptySubtree();
      const leafName: string = occPath.at(-1)!;
      if (leaf.form !== undefined) {
        const boundForm: IAutoMoviePartForm | undefined = issues.attempt(
          "model.bind",
          [...sourcePath, "form"],
          (): IAutoMoviePartForm =>
            bindPartPayload<IAutoMoviePartForm>(leaf.form!, values, units),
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
            if (!(curAt > prevAt)) {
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
        leaveOut("form", `"${leafName}" keeps its own shape, because the shapes of its control are not read yet.`);
      }
      const boundElement: IAutoMoviePartLeaf.IElement | undefined = issues.attempt(
        "model.bind",
        [...sourcePath, "element"],
        (): IAutoMoviePartLeaf.IElement =>
          bindPartPayload<IAutoMoviePartLeaf.IElement>(leaf.element, values, units),
      );
      const boundDrawing: IAutoMovieModelDrawing["form"] | null =
        leaf.drawing !== undefined
          ? (issues.attempt(
              "model.bind",
              [...sourcePath, "drawing"],
              (): IAutoMovieModelDrawing["form"] =>
                bindPartPayload<IAutoMovieModelDrawing["form"]>(
                  leaf.drawing!,
                  values,
                  units,
                ),
            ) ?? null)
          : null;

      // Bind ports.
      for (const [portName, rawPort] of Object.entries(leaf.ports)) {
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
                `port "${portName}"`,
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
            link: tree.rootLink,
            frame: boundPort.frame,
            accepts: boundPort.accepts,
            ...(boundPort.fit !== undefined ? { fit: boundPort.fit } : {}),
            occurrence: occPath,
          });
        }
      }

      // Bind sites.
      for (const [siteName, rawSite] of Object.entries(leaf.sites ?? {})) {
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
              partFrameToTransform(boundSite.frame, `site "${siteName}"`),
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

      const partIds: string[] = [];
      let deforming: boolean = false;
      const drawnOnly: boolean = boundElement?.weight.type === "drawing";
      const surface: string | null = boundElement?.material ?? null;
      let material: string | null = null;

      if (boundElement) {
        const elementPath: readonly (string | number)[] = [...sourcePath, "element"];
        const partName: string = occPath.at(-1) ?? "leaf";
        const look: ReturnType<typeof partLook> = partLook(boundElement, issues, elementPath);
        if (look.material !== null) {
          material = look.material.id;
          tree.materials.push(look.material);
        }
        for (const field of look.unstated) {
          const row: IUnstatedLook | undefined = unstatedLooks.get(field);
          if (row) row.names.push(partName);
          else unstatedLooks.set(field, { path: [...elementPath, field], names: [partName] });
        }
        const formsResult = (input.formsOf ?? modelForms)({
          shape: boundElement.shape,
          physical: !drawnOnly,
        });
        const forms: readonly IModelForm[] =
          issues.attempt(
            "model.form",
            [...sourcePath, "element", "shape"],
            (): readonly IModelForm[] =>
              issues.take(formsResult, [...sourcePath, "element", "shape"]),
          ) ?? [];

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
        // A part whose wall cannot be made is weighed as the solid it encloses.
        const matters: ReturnType<typeof partMatter> = (drawnOnly ? undefined : issues.attempt(
          "model.mass",
          [...elementPath, "hollow"],
          () => partMatter(forms, hollow, partName),
        )) ?? forms;
        const cellEntries: {
          readonly partId: string;
          readonly unit: IAutoMovieVector3;
          readonly volume: number;
          readonly localCom: IAutoMovieVector3;
          readonly localInertiaRotation: IAutoMovieTransform["rotation"];
        }[] = [];
        let totalVolume: number = 0;

        for (const [index, form] of forms.entries()) {
          const partId: string =
            forms.length === 1 ? partName : JSON.stringify([partName, index]);
          partIds.push(partId);
          if (
            form.geometry.type === "mesh" &&
            (form.geometry.mesh.skin ||
              form.geometry.mesh.targets?.length ||
              form.geometry.mesh.contact)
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
          tree.parts.push({
            id: partId,
            name: partName,
            link: tree.rootLink,
            frameInLink: form.frame,
            geometry: form.geometry,
            material,
            surface,
            cell: !drawnOnly ? (form.cell ?? null) : null,
            solids: solidList,
            drawnOnly,
            occurrence: occPath,
            featureIndex: index,
            sourcePath,
          });
          const matter = matters[index]!;
          if (!drawnOnly && matter.volume > 0) {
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
        if (!drawnOnly && forms.length > 0 && totalVolume === 0)
          issues.tell(
            "model.mass",
            "unsupported",
            [...elementPath, "weight"],
            `The shape of "${partName}" encloses no volume over which its mass could lie, so it weighs nothing.`,
            partName,
          );

        const weight = boundElement.weight;
        if (weight.type === "measured") {
          if (weight.kg > 0 && weight.kg !== Infinity) {
            if (totalVolume > 0) {
              for (const cell of cellEntries) {
                const cellMass: number = weight.kg * (cell.volume / totalVolume);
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
        } else if (weight.type === "density") {
          if (hollow === true)
            issues.tell(
              "model.mass",
              "unsupported",
              [...elementPath, "hollow"],
              `The wall of "${partName}" is too thin to have a volume, so a density gives it no mass.`,
              partName,
            );
          else if (weight.kgPerM3 > 0 && weight.kgPerM3 !== Infinity) {
            for (const cell of cellEntries) {
              const cellMass: number = weight.kgPerM3 * cell.volume;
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
        } else if (weight.type === "allocated") {
          const share: number | null = weight.share ?? null;
          if (share === null && hollow === true)
            issues.tell(
              "model.mass",
              "unsupported",
              [...elementPath, "hollow"],
              `The wall of "${partName}" is too thin to have a volume, so its part of the total needs a \`share\`.`,
              partName,
            );
          else if (share === null || (share > 0 && share !== Infinity)) {
            if (totalVolume > 0) {
              tree.pendingAllocated.push({
                share,
                volume: totalVolume,
                path: [...elementPath, "weight", ...(share === null ? [] : ["share"])],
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
            bindPartPayload<IAutoMoviePartYield>(leaf.yields!, values, units),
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
            bindPartPayload<IAutoMoviePartBoundary>(rawBoundary, values, units),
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

      tree.occurrences.push({
        path: occPath,
        link: tree.rootLink,
        frameInLink: identity(),
        ...detail,
        partIds,
        drawingForm: boundDrawing,
        requiresDrawing: boundaryEntries.length > 0,
        deforming,
        drawnOnly,
        material,
        sourcePath,
      });

      return tree;

      /** Tell a stated field that the compiled part does not follow. */
      function leaveOut(field: "form", reason: string): void {
        issues.warn(
          "model.assembly",
          "unsupported",
          [...sourcePath, field],
          reason,
          leafName,
          `Leave out \`${field}\`, or take the part as it stands without it.`,
        );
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
    ): ISubtree {
      const tree: ISubtree = emptySubtree();
      for (const [portName, rawPort] of Object.entries(framePart.ports)) {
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
                `port "${portName}"`,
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
            link: tree.rootLink,
            frame: boundPort.frame,
            accepts: boundPort.accepts,
            ...(boundPort.fit !== undefined ? { fit: boundPort.fit } : {}),
            occurrence: occPath,
          });
        }
      }
      for (const [siteName, rawSite] of Object.entries(framePart.sites ?? {})) {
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
              partFrameToTransform(boundSite.frame, `site "${siteName}"`),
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
    ): ISubtree {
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
        (): IModelRecord => suppliedModel(scene, rawSource.type === "rig", issues),
      );
      if (!record) return tree;
      if (isRootOccurrence(occPath)) tree.flight = record.model;
      for (const [member, rows] of Object.entries(record.statedRig ?? {}))
        for (const index of rows.keys())
          issues.warn(
            "model.assembly",
            "unsupported",
            [...sourcePath, "source", "source", "entity", member, index],
            `A part-model does not carry the "${member}" of an imported rig, so this statement is left out.`,
            member,
            "Count on the links, the joints and the bodies of an imported rig alone.",
          );
      for (const joint of record.joints)
        if (joint.axes.length > 1)
          issues.warn(
            "model.assembly",
            "unsupported",
            [...sourcePath, "source", "source", "entity", "joints", joint.id],
            `The imported joint "${joint.id}" moves about its first axis alone, because a part-model reads one axis of a joint.`,
            joint.id,
            "Import a chain of joints with one axis each.",
          );

      const entityRootId: string = record.model.entity?.root.id ?? "root";
      const linkMap: Map<string, string> = new Map([[entityRootId, tree.rootLink]]);
      const linkRestMap: Map<string, IAutoMovieTransform> = new Map([
        [tree.rootLink, identity()],
      ]);
      for (const joint of record.joints) {
        const parentId: string =
          joint.parent === null ? tree.rootLink : (linkMap.get(joint.parent) ?? tree.rootLink);
        const axis = joint.axes[0];
        linkMap.set(joint.id, joint.id);
        const parentRest: IAutoMovieTransform = linkRestMap.get(parentId) ?? identity();
        linkRestMap.set(joint.id, compose(parentRest, joint.rest));
        tree.links.set(joint.id, {
          parent: parentId,
          restInParent: joint.rest,
          joint: {
            id: joint.id,
            kind: joint.kind === "slider" ? "slide" : "hinge",
            unit: axis?.unit === "m" ? "m" : "deg",
            range: axis?.range ?? null,
            home: 0,
            drive: "independent",
            path: [...sourcePath, "source", "joints", joint.id],
          },
        });
      }

      const partIds: string[] = [];
      let deforming: boolean = false;
      // Two sources may use one name for different materials or images, so theirs carry the source.
      const drawnAs: ReturnType<typeof nestedMaterials> = nestedMaterials(
        imported.source.id,
        record,
        { images: tree.images, materials: tree.materials, imageIds: new Set(), materialIds: new Set() },
      );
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
        const solidList: readonly IAutoMoviePhysicalShape[] =
          Object.hasOwn(record.solids, part.id) ? record.solids[part.id]! : [];
        const invLink = invertFrame(linkRest);
        const toLink = prepareCompose({
          position: invLink.translation,
          rotation: invLink.rotation,
        });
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
          solids: solidList.map((s) => ({ ...s, transform: toLink(s.transform) })),
          drawnOnly: false,
          occurrence: occPath,
          featureIndex: 0,
          sourcePath,
        });
      }

      // Extract mass properties from entity bodies (each transformed once in link frame).
      for (const [index, body] of (record.model.entity?.bodies ?? []).entries()) {
        if (!body.body || body.body.mass <= 0) continue;
        const mappedLink: string = linkMap.get(body.link) ?? tree.rootLink;
        const inertia: IAutoMovieVector3 = body.inertia ?? { x: 1e-6, y: 1e-6, z: 1e-6 };
        const partId: string = body.parts[0] ?? `${imported.source.id}#body${index}`;
        tree.massItems.push({
          partId,
          link: mappedLink,
          mass: body.body.mass,
          localCom: body.body.centerOfMass ?? { x: 0, y: 0, z: 0 },
          inertia,
          localInertiaRotation: body.principal ?? identity().rotation,
          path: [...sourcePath, "source", "bodies", index],
        });
      }

      // Bind imported ports to named links.
      for (const [portName, rawPort] of Object.entries(imported.ports)) {
        const mappedLink: string | undefined = linkMap.get(rawPort.link);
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
            frame: boundPort.frame,
            accepts: boundPort.accepts,
            ...(boundPort.fit !== undefined ? { fit: boundPort.fit } : {}),
            occurrence: occPath,
          });
        }
      }

      // Bind imported sites.
      for (const [siteName, rawSite] of Object.entries(imported.sites ?? {})) {
        const mappedLink: string | undefined = linkMap.get(rawSite.link);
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
            frame,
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
        tree.controls.set(ctrlName, {
          kind: "joint",
          target: mappedLink!,
          ...(rawCtrl.axis !== undefined ? { axisId: rawCtrl.axis } : {}),
          drive: node.joint.drive,
          unit: node.joint.unit,
          range: node.joint.range,
          home: node.joint.home,
          occurrence: occPath,
        });
      }

      // Bind imported boundaries (requires explicit feature match on the supplied asset).
      const availablePartIds: ReadonlySet<string> = new Set(partIds);
      for (const [bName, rawBoundary] of Object.entries(imported.boundaries ?? {})) {
        const mappedLink: string | undefined = linkMap.get(rawBoundary.link);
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
          frameInLink: identity(),
          ...detail,
          boundary: rawBoundary,
          drawingForm: rawBoundary.profile,
          deforming,
          breakable: false,
          unmappedImport: !matched,
          sourcePath: [...sourcePath, "boundaries", bName],
        });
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
      assembly: IAutoMoviePartAssembly,
      occPath: readonly string[],
      sourcePath: readonly (string | number)[],
      detail: IDetail,
      values: Readonly<Record<string, number>>,
      units: Readonly<Record<string, string>>,
      issues: ModelIssues,
    ): ISubtree {
      const tree: ISubtree = emptySubtree();
      // Map<useName, Map<copyKey | undefined, IChildEntry>> admits literal slashes and "__proto__".
      const children: Map<string, Map<string | undefined, IChildEntry>> = new Map();
      const allChildren: IChildEntry[] = [];
      for (const name of Object.keys(assembly.webs ?? {}))
        issues.warn(
          "model.assembly",
          "unsupported",
          [...sourcePath, "webs", name],
          `The surface "${name}" is not drawn, because no surface between moving parts is read yet.`,
          name,
          "Draw it as a part of its own on one of the parts, or take the model without it.",
        );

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
            const copyFrame: IAutoMovieTransform | undefined =
              copy.frame !== undefined
                ? issues.attempt(
                    "model.assembly",
                    [...copyPath, "frame"],
                    (): IAutoMovieTransform =>
                      partFrameToTransform(copy.frame!, `copy "${copy.key}"`),
                  )
                : undefined;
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
            );
            const entry: IChildEntry = {
              useName,
              copyKey: copy.key,
              label: `${useName}[${copy.key}]`,
              sourcePath: copyPath,
              subtree: sub,
              copyFrame,
            };
            byKey.set(copy.key, entry);
            allChildren.push(entry);
          }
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
          );
          const entry: IChildEntry = {
            useName,
            copyKey: undefined,
            label: useName,
            sourcePath: usePath,
            subtree: sub,
          };
          byKey.set(undefined, entry);
          allChildren.push(entry);
        }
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

      // Sort join names deterministically so conflict/loop diagnostics do not depend on authoring order
      // while preserving exact authored source paths on every finding.
      const joinEntries: readonly [string, IAutoMoviePartFixed | IAutoMoviePartAxis][] =
        Object.entries(assembly.joins);

      for (const [joinName, join] of joinEntries) {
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
        if (fromChild.copyFrame !== undefined) {
          issues.tell(
            "model.assembly",
            "conflict",
            [...joinPath, "from"],
            `Occurrence "${fromChild.label}" cannot declare both a copy frame and a structural join.`,
            fromChild.label,
          );
        }
        if (toChild.copyFrame !== undefined) {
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

        let axisSpec: IResolvedAxisSpec | undefined;
        if (join.type !== "fixed") {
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

      // Orient the structural graph from baseEntry via fixed-point BFS (independent of authoring order).
      // A rig names links, channels, sites and solids side by side, so no two share a name.
      const usedNames: Set<string> = new Set([tree.rootLink]);
      const placed: Map<IChildEntry, IPlacedChild> = new Map();
      const localJoinLinkIds: Map<string, string> = new Map();

      placed.set(baseEntry, {
        child: baseEntry,
        mountLink: tree.rootLink,
        rootToMount: identity(),
        linkMap: new Map(),
      });
      registerChildLinks(baseEntry, placed.get(baseEntry)!, tree, usedNames);

      const consumedEdges: Set<IResolvedJoinEdge> = new Set();
      const yieldFixedEdges: IResolvedJoinEdge[] = [];
      let progressed: boolean = true;
      while (progressed) {
        progressed = false;
        // Sort unconsumed edges deterministically by joinName so tie-breaking is order-independent.
        const pendingEdges: readonly IResolvedJoinEdge[] = edges
          .filter((edge: IResolvedJoinEdge): boolean => !consumedEdges.has(edge))
          .sort((a: IResolvedJoinEdge, b: IResolvedJoinEdge): number =>
            compareCodeUnits(a.joinName, b.joinName),
          );

        for (const edge of pendingEdges) {
          const fromPlaced: IPlacedChild | undefined = placed.get(edge.fromChild);
          const toPlaced: IPlacedChild | undefined = placed.get(edge.toChild);
          if (!fromPlaced && !toPlaced) continue;
          consumedEdges.add(edge);
          progressed = true;

          if (fromPlaced && toPlaced) {
            // A flexible cord or sheet can be fastened at multiple ports by fixed joins.
            if (
              edge.join.type === "fixed" &&
              hasLimpYieldOnLink(edge.toChild.subtree, edge.toPort.link)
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
          }
        }
      }

      // Place repeated copies with explicit copy.frame (and no structural join), or reject unconnected members.
      for (const child of allChildren) {
        if (placed.has(child)) continue;
        if (child.copyFrame !== undefined && !joinedChildren.has(child)) {
          const copyPlacement: IPlacedChild = {
            child,
            mountLink: tree.rootLink,
            rootToMount: child.copyFrame,
            linkMap: new Map(),
          };
          placed.set(child, copyPlacement);
          registerChildLinks(child, copyPlacement, tree, usedNames);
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

      // Merge placed child subtrees into this assembly's subtree.
      const childPortMaps: Map<IChildEntry, Map<string, ISubtreePort>> = new Map();
      const childControlMaps: Map<IChildEntry, Map<string, ISubtreeControl>> = new Map();
      const childSiteMaps: Map<IChildEntry, Map<string, ISubtreeSite>> = new Map();
      const childBandMaps: Map<IChildEntry, Map<string, ISubtreeBand>> = new Map();
      const childBoundaryMaps: Map<IChildEntry, Map<string, ISubtreeBoundary>> = new Map();
      const childPartIds: Map<IChildEntry, Map<string, string>> = new Map();
      /** The parts of the model that each use is drawn as, all its copies together and each as `use[key]`. */
      const childParts: Map<string, readonly string[]> = new Map();
      const localLinkFrames: ReadonlyMap<string, IAutoMovieTransform> =
        computeLocalLinkFrames(tree);

      // Sort placed children deterministically by label so merged tables are independent of authoring order.
      const orderedPlaced: readonly IPlacedChild[] = [...placed.values()].sort(
        (a: IPlacedChild, b: IPlacedChild): number =>
          compareCodeUnits(a.child.label, b.child.label),
      );

      for (const placedChild of orderedPlaced) {
        const sub: ISubtree = placedChild.child.subtree;
        const mapLink = (childLink: string): string =>
          placedChild.linkMap.get(childLink) ?? placedChild.mountLink;
        const mapFrame = (
          childLink: string,
          localFrame: IAutoMovieTransform,
        ): IAutoMovieTransform =>
          childLink === sub.rootLink
            ? compose(placedChild.rootToMount, localFrame)
            : localFrame;

        const partIdMap: Map<string, string> = new Map();
        for (const p of sub.parts) {
          const newId: string = allocateId(usedNames, `${placedChild.child.label}:${p.id}`);
          partIdMap.set(p.id, newId);
          const targetLink: string = mapLink(p.link);
          const isRoot: boolean = p.link === sub.rootLink;
          const newSolids: IAutoMoviePhysicalShape[] = isRoot
            ? p.solids.map((s) => ({
                ...s,
                id: p.solids.length === 1 ? newId : allocateId(usedNames, `${newId}#s`),
                transform: prepareCompose({
                  position: placedChild.rootToMount.translation,
                  rotation: placedChild.rootToMount.rotation,
                })(s.transform),
              }))
            : p.solids.map((s) => ({
                ...s,
                id: p.solids.length === 1 ? newId : allocateId(usedNames, `${newId}#s`),
              }));
          tree.parts.push({
            ...p,
            id: newId,
            link: targetLink,
            frameInLink: mapFrame(p.link, p.frameInLink),
            solids: newSolids,
          });
        }
        childPartIds.set(placedChild.child, partIdMap);

        const holdIdMap: Map<string, string> = new Map();
        for (const [holdId, hold] of sub.yieldHolds) {
          const newHoldId: string = allocateId(usedNames, `${placedChild.child.label}:${holdId}`);
          holdIdMap.set(holdId, newHoldId);
          tree.yieldHolds.set(newHoldId, {
            link: mapLink(hold.link),
            frame: mapFrame(hold.link, hold.frame),
            ...(hold.carrierPart !== undefined
              ? { carrierPart: partIdMap.get(hold.carrierPart) ?? hold.carrierPart }
              : {}),
            occurrence: hold.occurrence,
          });
        }
        for (const [partId, give] of sub.yields) {
          const newPartId: string = partIdMap.get(partId) ?? partId;
          if (give.type === "squeeze") {
            tree.yields.set(newPartId, give);
          } else {
            const held: string[] = give.held.map((id) => holdIdMap.get(id) ?? id);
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

        const rootPoint = preparePoint({
          position: placedChild.rootToMount.translation,
          rotation: placedChild.rootToMount.rotation,
        });
        for (const m of sub.massItems) {
          const newPartId: string = partIdMap.get(m.partId) ?? allocateId(usedNames, `${placedChild.child.label}:${m.partId}`);
          const isRoot: boolean = m.link === sub.rootLink;
          tree.massItems.push({
            ...m,
            partId: newPartId,
            link: mapLink(m.link),
            localCom: isRoot ? rootPoint(m.localCom) : m.localCom,
            localInertiaRotation: isRoot
              ? multiply(placedChild.rootToMount.rotation, m.localInertiaRotation)
              : m.localInertiaRotation,
          });
        }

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
                localCom: isRoot ? rootPoint(cell.localCom) : cell.localCom,
                localInertiaRotation: isRoot
                  ? multiply(placedChild.rootToMount.rotation, cell.localInertiaRotation)
                  : cell.localInertiaRotation,
              };
            }),
          });
        }

        const channelMap: Map<string, string> = new Map();
        for (const [chId, ch] of sub.channels) {
          const newChId: string = allocateId(
            usedNames,
            `${placedChild.child.label}:${chId}`,
          );
          channelMap.set(chId, newChId);
          tree.channels.set(newChId, { ...ch, id: newChId });
        }

        const { useName, label } = placedChild.child;
        for (const name of label === useName || children.has(label) ? [useName] : [useName, label])
          childParts.set(name, [...(childParts.get(name) ?? []), ...partIdMap.values()]);

        // Give the statements of the child for its rig the names and the frames that they have here.
        const rigNames: Map<string, string> = new Map([
          ...partIdMap,
          ...placedChild.linkMap,
          ...channelMap,
        ]);
        const { rootToMount } = placedChild;
        for (const [key, site] of sub.keyedSites) {
          const newKey: string = allocateId(usedNames, `${placedChild.child.label}:${key}`);
          rigNames.set(key, newKey);
          tree.keyedSites.set(newKey, {
            ...site,
            key: newKey,
            link: mapLink(site.link),
            frame: mapFrame(site.link, site.frame),
          });
        }
        const nest = (
          stated: IAutoMovieModelProducts.IStatedRig,
        ): IAutoMovieModelProducts.IStatedRig =>
          nestStatedRig(
            {
              stated,
              root: sub.rootLink,
              rename: (id, space) =>
                space === "member"
                  ? (rigNames.get(id) ?? id)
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
        const rows: readonly IAutoMovieRigCoupling[] =
          nest({ couplings: sub.couplings.map(({ row }) => row) }).couplings!;
        for (const [index, { path }] of sub.couplings.entries())
          tree.couplings.push({ row: rows[index]!, path });
        for (const { row, path } of sub.rigMaterials.values())
          addRigMaterial(tree, row, path, issues);

        for (const out of sub.outputs) {
          tree.outputs.push({
            ...out,
            channel: channelMap.get(out.channel) ?? placedChild.linkMap.get(out.channel) ?? out.channel,
            to: "part" in out.to
              ? { ...out.to, part: partIdMap.get(out.to.part)! }
              : out.to,
          });
        }

        const pMap: Map<string, ISubtreePort> = new Map();
        for (const [pName, port] of sub.ports) {
          pMap.set(pName, {
            ...port,
            link: mapLink(port.link),
            frame: mapFrame(port.link, port.frame),
          });
        }
        childPortMaps.set(placedChild.child, pMap);

        const cMap: Map<string, ISubtreeControl> = new Map();
        for (const [cName, ctrl] of sub.controls) {
          const target: string =
            ctrl.kind === "joint"
              ? mapLink(ctrl.target)
              : (channelMap.get(ctrl.target) ?? ctrl.target);
          cMap.set(cName, { ...ctrl, target });
        }
        childControlMaps.set(placedChild.child, cMap);

        const sMap: Map<string, ISubtreeSite> = new Map();
        for (const [sName, site] of sub.sites) {
          sMap.set(sName, {
            ...site,
            ...(site.key !== undefined ? { key: rigNames.get(site.key)! } : {}),
            link: mapLink(site.link),
            frame: mapFrame(site.link, site.frame),
          });
        }
        childSiteMaps.set(placedChild.child, sMap);

        const bMap: Map<string, ISubtreeBand> = new Map();
        for (const [bName, band] of sub.bands) {
          const newLink: string = mapLink(band.link);
          const newFrame: IAutoMovieTransform = mapFrame(band.link, band.frame);
          bMap.set(bName, {
            ...band,
            link: newLink,
            joint: mapLink(band.joint),
            frame: newFrame,
            partFrame: transformToPartFrame(newFrame),
            axisInLink: rotateVector(newFrame.rotation, { x: 0, y: 1, z: 0 }),
          });
        }
        childBandMaps.set(placedChild.child, bMap);

        const boundMap: Map<string, ISubtreeBoundary> = new Map();
        for (const [bnName, bn] of sub.boundaries) {
          boundMap.set(bnName, {
            ...bn,
            link: mapLink(bn.link),
            partIds: bn.partIds.map((pid) => partIdMap.get(pid) ?? pid),
            frameInLink: mapFrame(bn.link, bn.frameInLink),
          });
        }
        childBoundaryMaps.set(placedChild.child, boundMap);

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
          tree.occurrences.push({
            ...occ,
            link: mapLink(occ.link),
            frameInLink: mapFrame(occ.link, occ.frameInLink),
            partIds: occ.partIds.map((pid) => partIdMap.get(pid) ?? pid),
          });
        }

        for (const one of sub.materials) tree.materials.push(one);
        for (const one of sub.images) tree.images.push(one);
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
        if (toPartMap && hasLimpYieldOnLink(edge.toChild.subtree, edge.toPort.link)) {
          const sourceLink: string =
            fromPlaced.linkMap.get(edge.fromPort.link) ?? fromPlaced.mountLink;
          const sourcePortInLink: IAutoMovieTransform =
            edge.fromPort.link === edge.fromChild.subtree.rootLink
              ? compose(fromPlaced.rootToMount, edge.fromPort.frame)
              : edge.fromPort.frame;
          const rigidCarrier = edge.fromChild.subtree.parts.find(
            (p) =>
              p.link === edge.fromPort.link &&
              !edge.fromChild.subtree.yields.has(p.id),
          ) ?? edge.fromChild.subtree.parts.find((p) => p.link === edge.fromPort.link);
          const carrierPart: string | undefined =
            rigidCarrier && fromPartMap ? fromPartMap.get(rigidCarrier.id) : undefined;
          const holdId: string = allocateId(
            usedNames,
            `${edge.toChild.label}:${edge.join.to.name}`,
          );
          tree.yieldHolds.set(holdId, {
            link: sourceLink,
            frame: sourcePortInLink,
            ...(carrierPart !== undefined ? { carrierPart } : {}),
            occurrence: edge.toPort.occurrence,
          });
          for (const p of edge.toChild.subtree.parts) {
            if (p.link !== edge.toPort.link) continue;
            const newPartId: string | undefined = toPartMap.get(p.id);
            if (newPartId === undefined) continue;
            const give = tree.yields.get(newPartId);
            if (give && (give.type === "cord" || give.type === "sheet")) {
              tree.yields.set(newPartId, { ...give, held: [...give.held, holdId] });
            }
          }
        }
        if (fromPartMap && toPartMap && hasLimpYieldOnLink(edge.fromChild.subtree, edge.fromPort.link)) {
          const carriedIds: readonly string[] = [...toPartMap.values()];
          if (carriedIds.length > 0) {
            for (const p of edge.fromChild.subtree.parts) {
              if (p.link !== edge.fromPort.link) continue;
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
      ): readonly number[] | null => {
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
        const offset: number | undefined = balance.offset === undefined
          ? 0
          : issues.attempt("model.bind", [...path, "offset"], (): number =>
              evaluatePartExpression(balance.offset!, values, units, "m"));
        if (offset === undefined) return null;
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
          localLinkFrames.get(port.link)!,
          port.frame,
        );
        const normal: IAutoMovieVector3 = rotateVector(rotation, { x: 0, y: 1, z: 0 });
        const pointByLink: Map<string, (p: IAutoMovieVector3) => IAutoMovieVector3> = new Map();
        const armOf = (link: string, center: IAutoMovieVector3): number => {
          let toWorld = pointByLink.get(link);
          if (toWorld === undefined) {
            const frame: IAutoMovieTransform = localLinkFrames.get(link)!;
            toWorld = preparePoint({
              position: frame.translation,
              rotation: frame.rotation,
            });
            pointByLink.set(link, toWorld);
          }
          const at: IAutoMovieVector3 = toWorld(center);
          return dot(subtract(at, translation), normal) - offset;
        };
        const parts = tree.pendingAllocated.map(({ share, volume, use, cells }) => ({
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
        const { masses, off } = balanceAllocated(parts, kilograms, {
          kilograms: knownKg,
          moment: tree.massItems.reduce(
            (sum, { mass, link, localCom }) => sum + mass * armOf(link, localCom),
            0,
          ),
        });
        if (off !== null)
          issues.tell(
            "model.mass",
            "range",
            path,
            `No split of the ${kilograms} kg that are left balances the assembly there. The nearest one balances ${off} m from it.`,
            off,
          );
        return masses;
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

      // Apply assembly totalKg mass budget to eligible unallocated descendants (own mass excludes double claims).
      if (assembly.totalKg !== undefined) {
        const totalPath: readonly (string | number)[] = [...sourcePath, "totalKg"];
        const totalKg: number | undefined = issues.attempt(
          "model.bind",
          totalPath,
          (): number => evaluatePartExpression(assembly.totalKg!, values, units, "kg"),
        );
        // A total that nothing gives has been told, and leaves nothing to share out.
        if (totalKg === undefined) tree.pendingAllocated.length = 0;
        else if (totalKg > 0 && totalKg !== Infinity) {
          let knownKg: number = 0;
          for (const item of tree.massItems) knownKg += item.mass;
          const residual: number = totalKg - knownKg;
          const tol: number = SAME_MASS * totalKg;
          if (tree.pendingAllocated.length > 0) {
            if (residual > tol) {
              const leafMasses: readonly number[] =
                balanced(residual, knownKg) ??
                divideAllocated(tree.pendingAllocated, residual);
              for (const [index, p] of tree.pendingAllocated.entries()) {
                const leafMass: number = leafMasses[index]!;
                // A group that the balance leaves nothing is told there.
                if (leafMass === 0) continue;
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

      // Register local rig channels declared on this assembly.
      const localChannelIds: Map<string, string> = new Map();
      // The numbers of the rig may name quantities. Each row is read with `bindRow` where it
      // is used, so one that cannot be read leaves the others.
      const rig = assembly.rig as IAutoMovieModelRig | undefined;
      const bindRow = <Row>(row: Row): Row =>
        bindPartPayload<Row>(
          row as IAutoMovieModelDeclaration.IBind<Row, string>,
          values,
          units,
        );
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

      // Export public ports.
      for (const [portName, ref] of Object.entries(assembly.ports ?? {})) {
        const refPath: readonly (string | number)[] = [
          ...sourcePath,
          "ports",
          portName,
        ];
        const child: IChildEntry | null = resolveChild(ref, refPath);
        if (!child) continue;
        const found: ISubtreePort | undefined = childPortMaps
          .get(child)
          ?.get(ref.name);
        if (!found) {
          issues.tell(
            "model.assembly",
            "reference",
            [...refPath, "name"],
            `Child "${child.label}" exposes no port "${ref.name}".`,
            ref.name,
          );
          continue;
        }
        tree.ports.set(portName, found);
      }

      // Export public controls.
      const localControlTarget: Map<string, string> = new Map();
      for (const [ctrlName, spec] of Object.entries(assembly.controls ?? {})) {
        const ctrlPath: readonly (string | number)[] = [
          ...sourcePath,
          "controls",
          ctrlName,
        ];
        if ("joint" in spec) {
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
          tree.controls.set(ctrlName, {
            kind: "joint",
            target: jointLinkId,
            drive: node.joint.drive,
            unit: node.joint.unit,
            range: node.joint.range,
            home: node.joint.home,
            occurrence: occPath,
          });
          localControlTarget.set(ctrlName, jointLinkId);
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
          localControlTarget.set(ctrlName, internalId);
        } else {
          const child: IChildEntry | null = resolveChild(spec, ctrlPath);
          if (!child) continue;
          const found: ISubtreeControl | undefined = childControlMaps
            .get(child)
            ?.get(spec.name);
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
          localControlTarget.set(ctrlName, found.target);
        }
      }

      // Collect local outputs mapped to internal channel ids.
      for (const [index, output] of (assembly.outputs ?? []).entries()) {
        const outputPath: readonly (string | number)[] = [...sourcePath, "outputs", index];
        const { to } = output;
        if (to.type === "fill" && typeof to.share !== "number") {
          issues.tell(
            "model.assembly",
            "unsupported",
            [...outputPath, "to"],
            `The fill of "${to.part}" states a depth, and a part-model reads its share alone.`,
            to.depth,
          );
          continue;
        }
        const mappedChannel: string | undefined =
          localChannelIds.get(output.channel) ??
          localControlTarget.get(output.channel);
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
        if (!("part" in to)) {
          tree.outputs.push({ ...output, channel: mappedChannel, to });
          continue;
        }
        const moved: readonly string[] = childParts.get(to.part) ?? [];
        if (moved.length === 0)
          issues.tell(
            "model.assembly",
            "reference",
            [...outputPath, "to", "part"],
            `Assembly draws no part "${to.part}" that an output could move.`,
            to.part,
          );
        for (const part of moved)
          tree.outputs.push({ ...output, channel: mappedChannel, to: { ...to, part } });
      }

      // Export public sites.
      for (const [siteName, ref] of Object.entries(assembly.sites ?? {})) {
        const refPath: readonly (string | number)[] = [
          ...sourcePath,
          "sites",
          siteName,
        ];
        const child: IChildEntry | null = resolveChild(ref, refPath);
        if (!child) continue;
        const found: ISubtreeSite | undefined = childSiteMaps
          .get(child)
          ?.get(ref.name);
        if (!found) {
          issues.tell(
            "model.assembly",
            "reference",
            [...refPath, "name"],
            `Child "${child.label}" exposes no site "${ref.name}".`,
            ref.name,
          );
          continue;
        }
        tree.sites.set(siteName, found);
      }

      // State the rest of the rig, now that everything it may name is there.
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
          coordinate: (name) =>
            localJoinLinkIds.get(name) ??
            localChannelIds.get(name) ??
            localControlTarget.get(name) ??
            null,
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
          parts: (use) => childParts.get(use) ?? [],
          frame: (id) => {
            const site: ISubtreeSite | undefined = tree.keyedSites.get(id);
            return site === undefined
              ? localLinkFrames.get(id)!
              : compose(localLinkFrames.get(site.link)!, site.frame);
          },
          joint: (id) => tree.links.get(id)?.joint ?? null,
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
                    localLinkFrames.get(link)!,
                    at?.frame ?? identity(),
                  ),
                };
          },
          add: (name) => allocateId(usedNames, name),
        };
        const { stated, shares } = stateAssemblyRig(
          rig,
          names,
          rigPath,
          bindRow,
          issues,
        );
        tree.stated.push(stated);
        for (const [index, coupling] of (rig.couplings ?? []).entries()) {
          const path: readonly (string | number)[] = [...rigPath, "couplings", index];
          const row: IAutoMovieRigCoupling | null | undefined = issues.attempt(
            "model.assembly",
            path,
            () =>
              stateAssemblyCoupling(
                bindRow(coupling),
                {
                  ...names,
                  coordinate: (name) =>
                    shares.get(name) ?? names.coordinate(name),
                },
                path,
                issues,
              ),
          );
          if (row) tree.couplings.push({ row, path });
        }
      }

      // Export public boundaries.
      for (const [boundaryName, ref] of Object.entries(assembly.boundaries ?? {})) {
        const refPath: readonly (string | number)[] = [
          ...sourcePath,
          "boundaries",
          boundaryName,
        ];
        const child: IChildEntry | null = resolveChild(ref, refPath);
        if (!child) continue;
        const found: ISubtreeBoundary | undefined = childBoundaryMaps
          .get(child)
          ?.get(ref.name);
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

      // Read the joints of this assembly for guide and band validation.
      const localLinkParents: Map<string, string | null> = new Map();
      const localJoints: Map<string, IAutoMovieModelProducts.IJoint> = new Map();
      const localHomes: Map<string, number> = new Map();
      for (const [linkId, node] of tree.links) {
        localLinkParents.set(linkId, node.parent);
        if (node.joint) {
          localHomes.set(linkId, node.joint.home);
          localJoints.set(linkId, {
            id: linkId,
            kind: node.joint.kind === "slide" ? "slider" : "hinge",
            parent: node.parent === tree.rootLink ? null : node.parent,
            rest: node.restInParent,
            parts: [],
            axes: [
              {
                channel: "travel",
                direction: { x: 0, y: 1, z: 0 },
                unit: node.joint.unit,
                range: node.joint.range,
              },
            ],
          });
        }
      }

      // Validate guides over active joint strokes.
      for (const [guideIndex, guide] of (assembly.guides ?? []).entries()) {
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
        const bandPath: readonly (string | number)[] = [
          ...sourcePath,
          "bands",
          bandName,
        ];
        if (isPartRef(rawBand)) {
          const child: IChildEntry | null = resolveChild(rawBand, bandPath);
          if (!child) continue;
          const forwarded: ISubtreeBand | undefined = childBandMaps
            .get(child)
            ?.get(rawBand.name);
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
        const portRest: IAutoMovieTransform = compose(
          localLinkFrames.get(atPort.link) ?? identity(),
          atPort.frame,
        );
        const jointRest: IAutoMovieTransform =
          localLinkFrames.get(axisJointId) ?? identity();
        const validated: IAutoMovieGeometryPartCompiled.IBand | null =
          validatePartBand(
            boundBand,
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

interface IPartJointInfo {
  readonly id: string;
  readonly kind: "hinge" | "slide";
  readonly unit: "deg" | "m";
  readonly range: readonly [number, number] | null;
  readonly home: number;
  readonly drive: "independent" | "follower" | "passive";
  readonly explicitDrive?: "independent" | "follower" | "passive";
  readonly path: readonly (string | number)[];
}

interface ILinkNode {
  readonly parent: string | null;
  readonly restInParent: IAutoMovieTransform;
  readonly joint?: IPartJointInfo;
}

/** A look that some parts leave open, at the first of them. */
interface IUnstatedLook {
  readonly path: readonly (string | number)[];
  readonly names: string[];
}

interface ISubtreePart {
  readonly id: string;
  readonly name: string;
  readonly link: string;
  readonly frameInLink: IAutoMovieTransform;
  readonly geometry: IAutoMovieModelPart["geometry"];
  /** How it is drawn, by the id of one of the model's materials. */
  readonly material: string | null;
  /** The matter that it touches with. */
  readonly surface: string | null;
  readonly cell: IAutoMovieCompiledModel.ICell | null;
  readonly solids: readonly IAutoMoviePhysicalShape[];
  readonly drawnOnly: boolean;
  readonly occurrence: readonly string[];
  readonly featureIndex: number;
  readonly sourcePath: readonly (string | number)[];
}

interface ISubtreeMassItem {
  readonly partId: string;
  readonly link: string;
  readonly mass: number;
  readonly localCom: IAutoMovieVector3;
  readonly inertia: IAutoMovieVector3;
  readonly localInertiaRotation: IAutoMovieTransform["rotation"];
  readonly path: readonly (string | number)[];
}

interface IPendingAllocated {
  /** Its stated share of the mass, or null where its volume decides. */
  readonly share: number | null;
  readonly volume: number;
  /** The use of the assembly that it stands in. Absent in the part itself. */
  readonly use?: string;
  readonly path: readonly (string | number)[];
  readonly cells: readonly {
    readonly partId: string;
    readonly link: string;
    readonly volumeFraction: number;
    readonly localCom: IAutoMovieVector3;
    readonly unitInertia: IAutoMovieVector3;
    readonly localInertiaRotation: IAutoMovieTransform["rotation"];
  }[];
}

interface ISubtreePort {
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
  readonly material?: string;
  readonly occurrence: readonly string[];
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
  readonly path: readonly string[];
  readonly link: string;
  readonly frameInLink: IAutoMovieTransform;
  readonly partIds: readonly string[];
  readonly drawingForm: IAutoMovieModelDrawing["form"] | null;
  readonly requiresDrawing: boolean;
  readonly deforming: boolean;
  readonly drawnOnly: boolean;
  readonly imported?: true;
  readonly material: string | null;
  readonly sourcePath: readonly (string | number)[];
}

interface ISubtree {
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
  /** How it flies, where it is the root of the model. Absent, that is unknown. */
  flight?: Pick<IAutoMovieCompiledModel, "restitution" | "drag" | "contact">;
}

interface IStatedMaterial {
  readonly row: IAutoMovieRigMaterial;
  readonly path: readonly (string | number)[];
}

interface ISubtreeYieldHold {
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
  readonly subtree: ISubtree;
  readonly copyFrame?: IAutoMovieTransform;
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
  readonly kind: "hinge" | "slide";
  readonly unit: "deg" | "m";
  readonly range: readonly [number, number] | null;
  readonly home: number;
  readonly drive: "independent" | "follower" | "passive";
  readonly explicitDrive?: "independent" | "follower" | "passive";
}

interface IResolvedJoinEdge {
  readonly joinName: string;
  readonly join: IAutoMoviePartFixed | IAutoMoviePartAxis;
  readonly fromChild: IChildEntry;
  readonly fromPort: ISubtreePort;
  readonly toChild: IChildEntry;
  readonly toPort: ISubtreePort;
  readonly path: readonly (string | number)[];
  readonly axisSpec?: IResolvedAxisSpec;
}

/** Whether an occurrence is the model itself and no part of an assembly in it. */
function isRootOccurrence(occPath: readonly string[]): boolean {
  return occPath.length === 1;
}

function emptySubtree(): ISubtree {
  const rootLink: string = "root";
  return {
    rootLink,
    links: new Map([[rootLink, { parent: null, restInParent: identity() }]]),
    parts: [],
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
    materials: [],
    images: [],
    stated: [],
    keyedSites: new Map(),
    rigMaterials: new Map(),
    yields: new Map(),
    yieldHolds: new Map(),
  };
}

/** Whether any part on `link` inside `sub` carries a flexible cord or sheet yield. */
function hasLimpYieldOnLink(sub: ISubtree, link: string): boolean {
  for (const p of sub.parts) {
    if (p.link !== link) continue;
    const give = sub.yields.get(p.id);
    if (give && (give.type === "cord" || give.type === "sheet")) return true;
  }
  return false;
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
    if (site.material !== undefined) sites.push(stateSite(name, site));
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
  { link, frame, touches, holds, material }: ISubtreeSite,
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
    ...(material === undefined ? {} : { material }),
  };
}

function rigidFrame(
  { translation, rotation }: IAutoMovieTransform,
): IAutoMovieRigidTransform {
  return { position: translation, rotation };
}

function subtreeFromCompiled(
  compiled: IAutoMovieGeometryPartCompiled,
  occPath: readonly string[],
  sourcePath: readonly (string | number)[],
  around: IDetail,
  issues: ModelIssues,
): ISubtree {
  const tree: ISubtree = emptySubtree();
  const drawnIn = ({ detail, detailStated }: IDetail): IDetail =>
    detailStated ? { detail, detailStated } : around;
  const rootLink: string = compiled.rootLink;
  if (isRootOccurrence(occPath)) tree.flight = compiled.model;
  tree.links.clear();
  tree.links.set(rootLink, { parent: null, restInParent: identity() });
  for (const joint of compiled.joints) {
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
  for (const part of compiled.model.parts) {
    const link: string = compiled.links[part.id] ?? rootLink;
    const linkFrame: IAutoMovieTransform = compiled.linkFrames[link] ?? identity();
    const invLink: IAutoMovieTransform = invertFrame(linkFrame);
    const frameInLink: IAutoMovieTransform = compose(
      invLink,
      part.transform ?? identity(),
    );
    const toLink = prepareCompose({
      position: invLink.translation,
      rotation: invLink.rotation,
    });
    const partSolids: readonly IAutoMoviePhysicalShape[] = Object.hasOwn(
      compiled.solids,
      part.id,
    )
      ? compiled.solids[part.id]!.map((s) => ({
          ...s,
          transform: toLink(s.transform),
        }))
      : [];
    tree.parts.push({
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
      solids: partSolids,
      drawnOnly: !Object.hasOwn(compiled.masses, part.id) && partSolids.length === 0,
      occurrence: [...occPath, part.id],
      featureIndex: 0,
      sourcePath,
    });
  }
  for (const [partId, moment] of Object.entries(compiled.moments)) {
    const link: string = compiled.links[partId] ?? rootLink;
    const linkFrame: IAutoMovieTransform = compiled.linkFrames[link] ?? identity();
    const invLink: IAutoMovieTransform = invertFrame(linkFrame);
    tree.massItems.push({
      partId,
      link,
      mass: moment.mass,
      localCom: preparePoint({
        position: invLink.translation,
        rotation: invLink.rotation,
      })(moment.centerOfMass),
      inertia: moment.inertia,
      localInertiaRotation: multiply(invLink.rotation, moment.inertiaRotation),
      path: sourcePath,
    });
  }
  for (const [name, port] of Object.entries(compiled.ports)) {
    tree.ports.set(name, {
      link: port.link,
      frame: port.frame,
      accepts: port.accepts,
      ...(port.fit !== undefined ? { fit: port.fit } : {}),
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
  for (const [name, site] of Object.entries(compiled.sites)) {
    const placed: ISubtreeSite = {
      ...(named.has(name) && !tree.links.has(name) ? { key: name } : {}),
      link: site.link,
      frame: site.frame,
      ...touchOf(site.surface, sourcePath, issues),
      ...(site.width !== undefined ? { width: site.width } : {}),
      ...(site.depth !== undefined ? { depth: site.depth } : {}),
      ...(site.height !== undefined ? { height: site.height } : {}),
      ...(site.holds !== undefined ? { holds: site.holds } : {}),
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
      sourcePath: bn.sourcePath,
    });
  }
  for (const seam of compiled.seams) {
    tree.seams.push({
      a: seam.a ? { ...seam.a, ...drawnIn(seam.a) } : null,
      b: seam.b ? { ...seam.b, ...drawnIn(seam.b) } : null,
      policy: seam.policy,
      assembly: [...occPath, ...seam.assembly.slice(1)],
      sourcePath: seam.sourcePath,
    });
  }
  for (const occ of compiled.occurrences) {
    tree.occurrences.push({
      path: [...occPath, ...occ.path.slice(1)],
      link: occ.link,
      frameInLink: occ.frameInLink,
      ...drawnIn(occ),
      partIds: occ.partIds,
      drawingForm: occ.drawingForm,
      requiresDrawing: occ.requiresDrawing,
      deforming: occ.deforming,
      drawnOnly: occ.drawnOnly,
      ...(occ.imported ? { imported: true as const } : {}),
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
        const contact = compiled.contacts.find((c) => c.id === holdId);
        tree.yieldHolds.set(holdId, {
          link: site.link,
          frame: site.frame,
          ...(contact !== undefined ? { carrierPart: contact.part } : {}),
          occurrence: [...occPath, ...site.occurrence.slice(1)],
        });
      }
    }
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
  usedLinkIds: Set<string>,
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

function orderLinks(tree: ISubtree): string[] {
  const ordered: string[] = [];
  const children: Map<string | null, string[]> = new Map();
  for (const [id, node] of tree.links) {
    const list: string[] | undefined = children.get(node.parent);
    if (list) list.push(id);
    else children.set(node.parent, [id]);
  }
  for (const list of children.values()) list.sort(compareCodeUnits);
  const queue: string[] = [tree.rootLink];
  const seen: Set<string> = new Set([tree.rootLink]);
  while (queue.length > 0) {
    const id: string = queue.shift()!;
    ordered.push(id);
    for (const child of children.get(id) ?? []) {
      if (seen.has(child)) continue;
      seen.add(child);
      queue.push(child);
    }
  }
  return ordered;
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

function allocateId(used: Set<string>, preferred: string): string {
  let candidate: string = preferred;
  let suffix: number = 1;
  while (used.has(candidate)) {
    candidate = `${preferred}#${suffix}`;
    suffix += 1;
  }
  used.add(candidate);
  return candidate;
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
