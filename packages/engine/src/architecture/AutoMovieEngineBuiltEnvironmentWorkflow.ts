import {
  type IAutoMovieBuiltConnector,
  type IAutoMovieBuiltElement,
  type IAutoMovieBuiltEnvironment,
  type IAutoMovieBuiltFloatingBody,
  type IAutoMovieBuiltOpening,
  type IAutoMovieBuiltPlacementBody,
  type IAutoMovieBuiltPlacementBodyLocator,
  type IAutoMovieBuiltPopulation,
  type IAutoMovieBuiltSpace,
  type IAutoMovieBuiltSupportSweepReport,
  type IAutoMovieBuiltSurface,
  type IAutoMovieConstraintViolation,
  type IAutoMovieEnvironmentOpeningClearance,
  type IAutoMovieEnvironmentSupportReport,
  type IAutoMovieModel,
  type IAutoMovieMovablePanel,
  type IAutoMovieOpeningClearance,
  type IAutoMovieOpeningSweep,
  type IAutoMoviePlanarPoint,
  type IAutoMoviePropBox,
  type IAutoMoviePropSpec,
  type IAutoMoviePropSupportFace,
  type IAutoMovieQuaternion,
  type IAutoMovieResolveBuiltPlacementBody,
  type IAutoMovieSetPieceSupport,
  type IAutoMovieSpace,
  type IAutoMovieStageSetPiece,
  type IAutoMovieSubjectBox,
  type IAutoMovieSubjectContribution,
  type IAutoMovieSurface,
  type IAutoMovieTravelMotion,
  type IAutoMovieTravelMotionPrismatic,
  type IAutoMovieTravelMotionRevolute,
  type IAutoMovieValidation,
  type IAutoMovieVector3,
  type IAutoMovieViolationAppendSink,
  type IAutoMovieWallMount,
} from "@automovie/interface";

import { AutoMovieEngineFraming } from "../film/AutoMovieEngineFraming";
import { AutoMovieEngineProp } from "../film/AutoMovieEngineProp";
import { AutoMovieEngineStaging } from "../film/AutoMovieEngineStaging";
import { modelRestFaces } from "../internal/model-rest-geometry/modelRestFaces";
import type { IModelRestPart } from "../internal/model-rest-geometry/IModelRestPart";
import { modelRestParts } from "../internal/model-rest-geometry/modelRestParts";
import { modelRestPartsExtent } from "../internal/model-rest-geometry/modelRestPartsExtent";
import { preparePropSupportProbes } from "../internal/prop-staging/preparePropSupportProbes";
import { AutoMovieEnginePlanarArea } from "../geometry/AutoMovieEnginePlanarArea";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineMatrix4 } from "../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineSpace } from "../space";
import { readSurfaceGround } from "../internal/surface-ground/prepareSurfaceGround";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineArchitecture } from "./AutoMovieEngineArchitecture";
import { AutoMovieEngineBuiltEnvironment } from "./AutoMovieEngineBuiltEnvironment";
import { AutoMovieEngineBuiltPlanarEpsilon } from "./AutoMovieEngineBuiltPlanarEpsilon";
import { AutoMovieEnginePlanarGeometry } from "./AutoMovieEnginePlanarGeometry";
import { AutoMovieEngineSupportTolerance } from "./AutoMovieEngineSupportTolerance";

/*
 * How far a world axis may lean from vertical, or from horizontal, and how far
 * a panel frame may depart from a similarity, for the exact sweep to apply.
 */
const AXIS_TOLERANCE: number = 1e-9;

/** Public operations for Auto Movie Engine Built Environment Workflow. */
export namespace AutoMovieEngineBuiltEnvironmentWorkflow {
  /**
   * Report a closed region an inside test cannot be run against.
   *
   * The authored contract requires non-negligible area and a simple ring; an
   * even-odd interpretation of self-crossing rings is outside it. A doubled
   * signed area of magnitude at most `AutoMovieEngineBuiltPlanarEpsilon` (1e-9)
   * gets one `range` finding. Otherwise a self-crossing/touching ring gets one
   * `type` finding, at `path`.
   *
   * @param region Closed ring to judge; for an opening, its arc-bounding hull.
   * @param path Violation path to report at.
   * @param label Name of the region in the messages.
   * @param collector Sink that receives the violations.
   */
  export function appendRegionDefects(
    region: readonly IAutoMoviePlanarPoint[],
    path: string,
    label: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    const area: number = AutoMovieEnginePlanarArea.measureDoubled(region);
    if (Math.abs(area) <= AutoMovieEngineBuiltPlanarEpsilon)
      collector.push("range", path, `${label} needs non-negligible area`, region);
    else if (AutoMovieEnginePlanarGeometry.polygonIsSimple(region) === false)
      collector.push("type", path, `${label} must not cross itself`, region);
  }

  /**
   * Report where each building opening's moving leaf meets a staged set piece,
   * without refusing any.
   *
   * Every panel of every opening with an `operation` is swept over its whole
   * declared travel from the frame the building's current state gives its
   * parent, as `AutoMovieEngineBuiltEnvironment.openingSweepEnvelope` sweeps
   * it. A piece is its runtime model's rest extent carried through its staged
   * transform, read in plan as the convex hull of its eight corners over their
   * vertical range; a piece whose model has no rest extent is not measured. The
   * set pieces a building lowers itself to are skipped for its own panels,
   * because that building's overlap sweep owns them.
   *
   * A revolute panel whose world axis is vertical within 1e-9, under a panel
   * frame that is a rotation times a uniform scale, is measured `exact`: its
   * leaf turns about the hinge between the leaf's base and top, sweeping the
   * sector of radius `width` for a leaf hinged on its own edge. `blockedAt` is
   * the smallest turn from rest, in radians, at which the leaf first meets the
   * piece's plan hull while their height ranges meet. A prismatic panel whose
   * world axis is horizontal within 1e-9 is also `exact`, and its `blockedAt`
   * is the first contact distance in metres along its unit axis. In both,
   * touching counts as meeting, a leaf meeting the piece at rest gives `0`, and
   * of two contacts equally far from rest the positive travel is given. Every
   * other panel is judged `bounds`: its solved envelope box against the piece's
   * world box, with `blockedAt` null.
   *
   * Findings are ordered by building, opening, panel and node in code-unit
   * order, so the result does not depend on set or building order.
   *
   * @param props The staged set, runtime models and composed buildings.
   * @returns One finding per panel and staged piece that meet.
   */
  export function environmentOpeningClearance(
    props: IAutoMovieEnvironmentOpeningClearance.IProps,
  ): IAutoMovieOpeningClearance[] {
    const pieces: IPiece[] = [];
    const hullOf: (
      points: readonly IAutoMovieVector3[],
    ) => IAutoMoviePlanarPoint[] = preparePlanarHull();
    for (const piece of props.set) {
      const model: IAutoMovieModel | undefined = props.models.find(
        (candidate: IAutoMovieModel): boolean => candidate.id === piece.model,
      );
      const rest: IAutoMoviePropBox | null =
        model === undefined
          ? null
          : AutoMovieEngineFraming.computeModelRestExtent(model);
      if (rest === null) continue;
      const matrix: number[] = AutoMovieEngineStaging.setPieceMatrix(piece);
      const corners: IAutoMovieVector3[] = [];
      for (const x of [rest.min.x, rest.max.x])
        for (const y of [rest.min.y, rest.max.y])
          for (const z of [rest.min.z, rest.max.z])
            corners.push(
              AutoMovieEngineMatrix4.transformPoint(matrix, { x, y, z }),
            );
      const box: IAutoMovieSubjectBox =
        AutoMovieEngineMath.prepareTransformedBoxBounds(rest)(matrix);
      pieces.push({
        node: piece.node,
        box,
        hull: hullOf(corners),
        low: box.min.y,
        high: box.max.y,
      });
    }

    const findings: IAutoMovieOpeningClearance[] = [];
    for (const environment of props.buildings) {
      const owns = (node: string): boolean =>
        environment.elements.some(
          (element: IAutoMovieBuiltElement): boolean =>
            element.model !== null && `${environment.id}/${element.id}` === node,
        );
      const staged: number[][] =
        AutoMovieEngineBuiltEnvironment.environmentWorldMatrices(environment);
      const others: IPiece[] = pieces.filter(
        (piece: IPiece): boolean => !owns(piece.node),
      );
      for (const opening of environment.openings) {
        if (opening.operation === undefined) continue;
        // The envelope is solved only when a panel needs the box comparison.
        let envelope: IAutoMovieOpeningSweep[] | null = null;
        for (const [index, panel] of opening.operation.panels.entries()) {
          const base: number[] = restingFrame(
            environment.elements,
            staged,
            panel,
          );
          const motion: IAutoMovieTravelMotion = panel.motion;
          const sweep: Sweep | null =
            motion.kind === "revolute"
              ? turningSweep(base, panel, motion)
              : slidingSweep(base, panel, motion);
          for (const piece of others) {
            const where: IAutoMovieOpeningClearance.IBase = {
              building: environment.id,
              opening: opening.id,
              panel: panel.id,
              node: piece.node,
            };
            if (sweep !== null) {
              const blockedAt: number | null = sweep(piece);
              if (blockedAt !== null)
                findings.push({ ...where, basis: "exact", blockedAt });
              continue;
            }
            if (envelope === null)
              envelope = AutoMovieEngineBuiltEnvironment.openingSweepEnvelope(environment, opening.id);
            if (boxesMeet(envelope[index]!, piece.box))
              findings.push({ ...where, basis: "bounds", blockedAt: null });
          }
        }
      }
    }
    return findings.sort(
      (
        left: IAutoMovieOpeningClearance,
        right: IAutoMovieOpeningClearance,
      ): number =>
        AutoMovieEngineText.compareCodeUnits(left.building, right.building) ||
        AutoMovieEngineText.compareCodeUnits(left.opening, right.opening) ||
        AutoMovieEngineText.compareCodeUnits(left.panel, right.panel) ||
        AutoMovieEngineText.compareCodeUnits(left.node, right.node),
    );
  }

  /**
   * Report the support of every staged set piece of a composed environment,
   * without refusing any.
   *
   * Each piece's world box is its runtime model's rest extent carried through
   * its staged transform. Its candidate supports are the walkable surfaces of
   * the stage space and the faces the other pieces whose plan footprints share
   * area with it actually offer, all read by `propSupportGap`'s footprint
   * probes. A host offers its upward faces: the faces of its realized part
   * triangles whose outward unit normal, after the host's staged transform, has
   * a world Y component of at least 0.95. Within one part, coplanar triangles
   * within the tolerance form one face, whose plan region is the convex hull of
   * their vertices, so the hull bridges gaps between coplanar triangles of one
   * part, such as slats. A cup on a chair seat or a book on a bookcase shelf is
   * therefore judged against the seat or shelf rather than the host's whole box
   * top. Each model's geometry is realized once per report, and an imported
   * asset is read by its portable proxy geometry, as its rest extent is.
   *
   * The support is the highest candidate whose face is at most the underside
   * plus the tolerance, so a chair tucked under a table rests on the floor, and
   * a gap within the tolerance is `resting`. A piece that does not rest but
   * whose back face (its corners' least distance out along the mount's inward
   * normal) lies within the tolerance of its mounted wall is `wall-borne`. A
   * piece that is neither, but whose box top lies within the tolerance of
   * another piece's downward face over its footprint (a world normal Y of at
   * most -0.95), is `hanging` from the lowest such underside. Otherwise the
   * candidate nearest the underside judges the piece: `floating` over one below
   * it, `sunk` into one above it, so a crate pushed into a table top is sunk
   * against the top even with the floor under the table. Equal gaps choose a
   * walkable surface before a piece, then the lesser id, so the report does not
   * depend on set order.
   *
   * A prop with a declared placement is `declared`, a model with no rest extent
   * `unresolved`, and a piece with no candidate `floating` with no gap. The
   * bodies of each composed building take the verdict
   * `builtEnvironmentSupportSweep` gives that building alone at its placement
   * height: grounded and borne bodies rest, floating ones float with the
   * sweep's clearance and support, and unresolved ones stay unresolved. They
   * still offer their faces to the other pieces.
   *
   * @param props The staged set, runtime models, props, stage space, wall
   *   mounts, composed buildings and tolerance.
   * @returns One finding per staged piece, in set order.
   * @throws {RangeError} When the tolerance is negative.
   */
  export function environmentSupportReport(
    props: IAutoMovieEnvironmentSupportReport.IProps,
  ): IAutoMovieSetPieceSupport[] {
    const tolerance: number = props.tolerance ?? AutoMovieEngineSupportTolerance;
    if (tolerance < 0)
      throw new RangeError(
        `environment support tolerance must be non-negative, but was ${String(tolerance)}`,
      );
    const built: IAutoMovieSetPieceSupport[] = buildingFindings(
      props.buildings ?? [],
      tolerance,
    );
    const walkable: readonly string[] = props.space?.walkable ?? [];
    const surfaces: IEnvironmentSupportReportFace[] = (
      props.space?.surfaces ?? []
    )
      .filter((surface: IAutoMovieSurface): boolean =>
        walkable.includes(surface.id),
      )
      .map(
        (surface: IAutoMovieSurface): IEnvironmentSupportReportFace => ({
          id: surface.id,
          readGap: prepareGap(AutoMovieEngineProp.preparePropSupportGap, {
            polygon: AutoMovieEngineSpace.surfaceFootprint(surface),
            height: surface,
          }),
        }),
      );

    // Every measurable piece once, so each is both a subject and a candidate.
    // Each model's parts are realized once for all its occurrences, and each
    // piece's faces are read only when some other piece stands over it.
    const needed = new Set(props.set.map((piece) => piece.model));
    const rests = new Map<string, IModelRest | null>();
    for (const model of props.models) {
      if (!needed.has(model.id) || rests.has(model.id)) continue;
      const parts: IModelRestPart[] = modelRestParts(model);
      const extent: IAutoMoviePropBox | null = modelRestPartsExtent(parts);
      const corners: IAutoMovieVector3[] = [];
      if (extent !== null)
        for (const x of [extent.min.x, extent.max.x])
          for (const y of [extent.min.y, extent.max.y])
            for (const z of [extent.min.z, extent.max.z]) corners.push({ x, y, z });
      rests.set(model.id, extent === null ? null : { parts, corners });
    }
    const measured: (IMeasured | undefined)[] = [];
    props.set.forEach((piece: IAutoMovieStageSetPiece, index: number): void => {
      const rest: IModelRest | null | undefined = rests.get(piece.model);
      if (rest === undefined || rest === null) return;
      const matrix: number[] = AutoMovieEngineStaging.setPieceMatrix(piece);
      const corners: IAutoMovieVector3[] = rest.corners.map(
        (point): IAutoMovieVector3 => AutoMovieEngineMatrix4.transformPoint(matrix, point),
      );
      measured[index] = {
        node: piece.node,
        box: AutoMovieEngineBuiltEnvironment.pointBounds(corners)!,
        corners,
        parts: rest.parts,
        matrix,
        faces: null,
        hosting: false,
      };
    });
    const pieces: IMeasured[] = measured.filter(
      (entry: IMeasured | undefined): entry is IMeasured => entry !== undefined,
    );

    // A composed building's body takes its building's verdict, and a declared
    // prop its declaration; neither is judged against hosts.
    const settled: (IAutoMovieSetPieceSupport | undefined)[] = props.set.map(
      (piece: IAutoMovieStageSetPiece): IAutoMovieSetPieceSupport | undefined =>
        built.find(
          (finding: IAutoMovieSetPieceSupport): boolean =>
            finding.node === piece.node,
        ) ??
        (props.props.some(
          (prop: IAutoMoviePropSpec): boolean =>
            prop.placement !== undefined && prop.node === piece.node,
        )
          ? { node: piece.node, status: "declared", gap: null, support: null }
          : undefined),
    );
    const hostsOf: (IMeasured[] | undefined)[] = props.set.map(
      (_: IAutoMovieStageSetPiece, index: number): IMeasured[] | undefined => {
        const subject: IMeasured | undefined = measured[index];
        if (settled[index] !== undefined || subject === undefined)
          return undefined;
        return pieces.filter(
          (other: IMeasured): boolean =>
            other !== subject && AutoMovieEngineBuiltEnvironment.footprintsOverlap(subject.box, other.box),
        );
      },
    );
    for (const hosts of hostsOf)
      for (const host of hosts ?? []) host.hosting = true;
    for (const piece of pieces)
      if (piece.hosting) {
        const faces = modelRestFaces(piece.parts, piece.matrix, tolerance);
        piece.faces = {
          upward: faces.upward.map((face) =>
            prepareGap(AutoMovieEngineProp.preparePropSupportGap, face),
          ),
          downward: faces.downward.map((face) => prepareGap(prepareUndersideGap, face)),
        };
      }

    return props.set.map(
      (piece: IAutoMovieStageSetPiece, index: number): IAutoMovieSetPieceSupport => {
        const node: string = piece.node;
        const verdict: IAutoMovieSetPieceSupport | undefined = settled[index];
        if (verdict !== undefined) return verdict;
        const subject: IMeasured | undefined = measured[index];
        if (subject === undefined)
          return { node, status: "unresolved", gap: null, support: null };
        const hosts: IMeasured[] = hostsOf[index]!;

        // Every face under or over the underside, the highest at or below it
        // plus the tolerance, and the one nearest it on either side.
        const candidates: ICandidate[] = [];
        for (const { id, readGap } of surfaces) {
          const gap: number | null = readGap(subject.box);
          if (gap !== null) candidates.push({ id, surface: true, gap });
        }
        for (const host of hosts)
          for (const readGap of host.faces!.upward) {
            const gap: number | null = readGap(subject.box);
            if (gap !== null)
              candidates.push({ id: host.node, surface: false, gap });
          }
        let below: ICandidate | null = null;
        let nearest: ICandidate | null = null;
        for (const candidate of candidates) {
          if (
            candidate.gap >= -tolerance &&
            (below === null ||
              precedes(candidate, below, candidate.gap, below.gap))
          )
            below = candidate;
          if (
            nearest === null ||
            precedes(
              candidate,
              nearest,
              Math.abs(candidate.gap),
              Math.abs(nearest.gap),
            )
          )
            nearest = candidate;
        }
        if (below !== null && below.gap <= tolerance)
          return { node, status: "resting", gap: below.gap, support: below.id };

        const mount: IAutoMovieWallMount | undefined = (props.mounts ?? []).find(
          (candidate: IAutoMovieWallMount): boolean => candidate.node === node,
        );
        if (mount !== undefined) {
          const back: number = Math.min(
            ...subject.corners.map(
              (corner: IAutoMovieVector3): number =>
                (corner.x - mount.point.x) * mount.normal.x +
                (corner.y - mount.point.y) * mount.normal.y +
                (corner.z - mount.point.z) * mount.normal.z,
            ),
          );
          if (Math.abs(back) <= tolerance)
            return {
              node,
              status: "wall-borne",
              gap: back,
              support: mount.wall,
            };
        }

        // The lowest underside at or above the top minus the tolerance.
        let hung: ICandidate | null = null;
        for (const host of hosts)
          for (const readGap of host.faces!.downward) {
            const gap: number | null = readGap(subject.box);
            if (gap === null || gap < -tolerance) continue;
            const candidate: ICandidate = { id: host.node, surface: false, gap };
            if (hung === null || precedes(candidate, hung, gap, hung.gap))
              hung = candidate;
          }
        if (hung !== null && hung.gap <= tolerance)
          return { node, status: "hanging", gap: hung.gap, support: hung.id };

        if (nearest === null)
          return { node, status: "floating", gap: null, support: null };
        return {
          node,
          status: nearest.gap > 0 ? "floating" : "sunk",
          gap: nearest.gap,
          support: nearest.id,
        };
      },
    );
  }

  /**
   * Lower one building record to ordinary subject contributions.
   *
   * Visible element transforms are composed parent-to-child and flattened into
   * world-space set pieces because staged scene nodes are world TRS. The
   * original hierarchy remains in `builtEnvironments` for spatial queries and
   * evidence.
   *
   * An opening's current operating state contributes its joint displacement
   * during lowering. A record without operations contributes no such
   * displacement; its authored transforms still compose through the hierarchy.
   *
   * A declared population leaves as the compact instance set it already is,
   * never expanded into set pieces. That is what makes the building the one
   * owner of its own repeated parts: the set the production world stages and
   * the set a space query measures are the same record, so no second copy of a
   * placement law can drift away from the first. The `instanceSets` key is
   * omitted rather than emitted empty when the record has no population, so
   * such a record merges exactly as it did before populations existed.
   *
   * Node ids are `<environment id>/<element id>` and stage space ids are
   * `<environment id>/<space id>`; only elements with a model become set
   * pieces, in element order. Each stage space carries its own surfaces in
   * record order and the walkable ids among them in the record's walkable
   * order. The returned contribution shares the environment's own model,
   * surface and population objects rather than copying them. A record that
   * fails `validateBuiltEnvironment` throws an `Error` naming its first
   * violation.
   *
   * @param environment Building record to lower.
   * @returns The models, set pieces, stage spaces, building record and compact
   *   populations the building contributes.
   */
  export function lowerBuiltEnvironment(
    environment: IAutoMovieBuiltEnvironment,
  ): IAutoMovieSubjectContribution {
    const validated: IAutoMovieValidation = AutoMovieEngineArchitecture.validateBuiltEnvironment(
      {
        environment,
      },
    );
    if (validated.success === false) {
      const first: IAutoMovieConstraintViolation = validated.violations[0]!;
      throw new Error(
        `built environment "${environment.id}" is invalid at ${first.path}: ${first.expected}`,
      );
    }

    const matrices: number[][] =
      AutoMovieEngineBuiltEnvironment.environmentWorldMatrices(environment);
    const populations: IAutoMovieBuiltPopulation[] =
      environment.populations ?? [];
    return {
      models: environment.models,
      set: environment.elements.flatMap(
        (
          element: IAutoMovieBuiltElement,
          place: number,
        ): IAutoMovieStageSetPiece[] => {
          if (element.model === null) return [];
          const world: ILowerBuiltEnvironmentWorld =
            AutoMovieEngineMatrix4.decompose(matrices[place]!);
          return [
            {
              node: `${environment.id}/${element.id}`,
              model: element.model,
              position: world.position,
              rotation: AutoMovieEngineQuaternion.normalize(world.rotation),
              scale: world.scale,
            },
          ];
        },
      ),
      spaces: stageSpaces(environment),
      builtEnvironments: [environment],
      ...(populations.length === 0
        ? {}
        : {
            instanceSets: populations.map(
              (
                population: IAutoMovieBuiltPopulation,
              ): IAutoMovieBuiltPopulation["set"] => population.set,
            ),
          }),
    };
  }

  /**
   * Merge several subject-owned support spaces into one stage space.
   *
   * Surfaces and walkable ids are concatenated in input order under the new
   * `id`; the input spaces' own ids are dropped. Nothing is renamed or
   * deduplicated, so a surface id two inputs share appears twice and is refused
   * by `validateSpace` when the merged space is validated. The surface objects
   * are shared with the inputs, not copied.
   *
   * @param id Id of the merged stage space.
   * @param spaces Spaces whose surfaces and walkable ids are combined.
   * @returns A new stage space holding every input's surfaces and walkable ids.
   */
  export function mergeAutoMovieSpaces(
    id: string,
    spaces: readonly IAutoMovieSpace[],
  ): IAutoMovieSpace {
    return {
      id,
      surfaces: spaces.flatMap(
        (space: IAutoMovieSpace): IAutoMovieSurface[] => space.surfaces,
      ),
      walkable: spaces.flatMap(
        (space: IAutoMovieSpace): string[] => space.walkable,
      ),
    };
  }

  /**
   * The connector one id names, or a thrown `Error` naming both the environment
   * and the missing id.
   *
   * Every connector-addressed query refuses an undeclared id with this one
   * message. The first connector declared under the id is returned; duplicate
   * ids are a contradiction `validateBuiltEnvironment` refuses, not one this
   * lookup re-decides.
   */
  export function requireConnector(
    environment: IAutoMovieBuiltEnvironment,
    connectorId: string,
  ): IAutoMovieBuiltConnector {
    const connector: IAutoMovieBuiltConnector | undefined =
      environment.connectors.find(
        (candidate: IAutoMovieBuiltConnector): boolean =>
          candidate.id === connectorId,
      );
    if (connector === undefined)
      throw new Error(
        `built environment "${environment.id}" has no connector "${connectorId}"`,
      );
    return connector;
  }

  /**
   * The opening one id names, or a thrown `Error` naming both the environment
   * and the missing id.
   *
   * Every opening-addressed query refuses an undeclared id with this one
   * message, because an empty answer would read as a real opening with no
   * operable panel. The first opening declared under the id is returned;
   * duplicate ids are a contradiction `validateBuiltEnvironment` refuses, not
   * one this lookup re-decides.
   *
   * @param environment Building record holding the opening.
   * @param openingId Id of the opening to resolve.
   * @returns The environment's own opening record, not a copy.
   */
  export function requireOpening(
    environment: IAutoMovieBuiltEnvironment,
    openingId: string,
  ): IAutoMovieBuiltOpening {
    const opening: IAutoMovieBuiltOpening | undefined = environment.openings.find(
      (candidate: IAutoMovieBuiltOpening): boolean => candidate.id === openingId,
    );
    if (opening === undefined)
      throw new Error(
        `built environment "${environment.id}" has no opening "${openingId}"`,
      );
    return opening;
  }

  /**
   * The logical space one id names, or a thrown `Error` naming both the
   * environment and the missing id.
   *
   * Every space-addressed query refuses an undeclared id with this one message,
   * because an id that resolves to nothing is the caller's mistake and an empty
   * answer would read as a real room holding nothing. The first space declared
   * under the id is returned; duplicate ids are a contradiction
   * `validateBuiltEnvironment` refuses, not one this lookup re-decides.
   */
  export function requireSpace(
    environment: IAutoMovieBuiltEnvironment,
    spaceId: string,
  ): IAutoMovieBuiltSpace {
    const space: IAutoMovieBuiltSpace | undefined = environment.spaces.find(
      (candidate: IAutoMovieBuiltSpace): boolean => candidate.id === spaceId,
    );
    if (space === undefined)
      throw new Error(
        `built environment "${environment.id}" has no logical space "${spaceId}"`,
      );
    return space;
  }

  /**
   * Resolve one building element or population to its reported box and part-box
   * proxies, or null when unresolved.
   *
   * Element parts come from the supplied lookup, permitting one-element
   * measurement or a batch table. Their union has element-origin-point basis
   * when both corners are equal and element-geometry-bounds otherwise. A point
   * can arise from the world-origin fallback or genuine degenerate geometry.
   * Populations delegate to {@link builtInstanceSetPlacementBounds}: compact
   * layouts use an envelope law, explicit layouts fold stored transforms, and
   * along-route throws.
   *
   * Null, undefined or empty part answers resolve to null; the existing part
   * lookups use them for undeclared or transform-only elements. An undeclared
   * population id also returns null.
   */
  export function resolvePlacementBody(
    props: IAutoMovieResolveBuiltPlacementBody.IProps,
  ): IAutoMovieBuiltPlacementBody | null {
    if (props.target.kind === "element") {
      const solids: readonly IAutoMovieSubjectBox[] | null | undefined =
        props.parts(props.target.id);
      const union: IAutoMovieSubjectBox | null =
        solids === null || solids === undefined
          ? null
          : AutoMovieEngineFraming.unionSubjectBoxes(solids);
      if (solids === null || solids === undefined || union === null) return null;
      return {
        bounds: {
          ...union,
          basis:
            union.min.x === union.max.x &&
            union.min.y === union.max.y &&
            union.min.z === union.max.z
              ? "element-origin-point"
              : "element-geometry-bounds",
        },
        solids,
      };
    }
    const id: string = props.target.id;
    const population: IAutoMovieBuiltPopulation | undefined = (
      props.environment.populations ?? []
    ).find(
      (candidate: IAutoMovieBuiltPopulation): boolean => candidate.set.id === id,
    );
    if (population === undefined) return null;
    const bounds: IAutoMovieBuiltPlacementBody["bounds"] = {
      ...AutoMovieEngineBuiltEnvironment.instanceSetPlacementBounds(
        population.set,
        population.prototypeBounds,
      ),
      basis: "population-placement-bounds",
    };
    return { bounds, solids: [bounds] };
  }
}

/*
 * One measured staged piece: its node, world box, plan hull and height range.
 */
interface IPiece {
  /*
   * The staged node.
   */
  node: string;

  /*
   * The world-axis-aligned box of its rest extent under its staged transform.
   */
  box: IAutoMovieSubjectBox;

  /*
   * Counter-clockwise convex hull of its eight world corners in plan, with
   * planar `y` holding world Z.
   */
  hull: IAutoMoviePlanarPoint[];

  /*
   * Lowest and highest world height of its corners, metres.
   */
  low: number;
  high: number;
}

/*
 * The travel nearest rest at which one panel's leaf meets a piece, or null
 * when it never does.
 */
type Sweep = (piece: IPiece) => number | null;

/*
 * The world frame a panel's leaf stands in with its own travel at rest.
 *
 * The panel's own displacement is the last factor of its local matrix and moves
 * nothing above it, so its parent's staged matrix times its rest transform is
 * exactly the staging with that one joint removed, as the envelope reads it.
 */
function restingFrame(
  elements: readonly IAutoMovieBuiltElement[],
  staged: readonly number[][],
  panel: IAutoMovieMovablePanel,
): number[] {
  const element: IAutoMovieBuiltElement = elements.find(
    (candidate: IAutoMovieBuiltElement): boolean =>
      candidate.id === panel.element,
  )!;
  const rest: number[] = AutoMovieEngineMatrix4.compose(
    element.transform.translation,
    element.transform.rotation,
    element.transform.scale,
  );
  return element.parent === null
    ? rest
    : AutoMovieEngineMatrix4.multiply(
        staged[
          elements.findIndex(
            (candidate: IAutoMovieBuiltElement): boolean =>
              candidate.id === element.parent,
          )
        ]!,
        rest,
      );
}

/*
 * The exact sweep of a revolute panel about a vertical world axis, or null when
 * the axis leans or the frame is not a similarity.
 *
 * Under a similarity `M`, a turn `t` about the local axis is a turn about the
 * world axis `M a` by `t`, or by `-t` when `M` mirrors. With `phi(u, v)` the
 * turn about world +Y taking plan vector `u` to `v`, a leaf point at `u` from
 * the pivot reaches `v` at travel `sense * phi(u, v)`, where `sense` is the
 * sign of the world axis's height times the sign of `M`'s determinant.
 */
function turningSweep(
  base: readonly number[],
  panel: IAutoMovieMovablePanel,
  motion: IAutoMovieTravelMotionRevolute,
): Sweep | null {
  if (!similarity(base)) return null;
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineMatrix4.transformDirection(base, motion.axis),
  );
  if (Math.hypot(axis.x, axis.z) > AXIS_TOLERANCE) return null;
  const sense: number = Math.sign(axis.y) * Math.sign(determinant(base));
  const pivot: IAutoMoviePlanarPoint = plan(
    AutoMovieEngineMatrix4.transformPoint(base, motion.pivot),
  );
  const leaf: ILeaf = leafAtRest(base, panel);
  const { min, max } = motion;
  return (piece: IPiece): number | null => {
    if (!rangesMeet(leaf, piece)) return null;
    if (polygonsMeet(leaf.polygon, piece.hull)) return 0;
    const angles: number[] = [];
    // A leaf vertex at radius r crosses a hull edge.
    for (const vertex of leaf.polygon) {
      const from: IAutoMoviePlanarPoint = minus(vertex, pivot);
      for (const crossing of circleCrossings(
        pivot,
        Math.hypot(from.x, from.y),
        piece.hull,
      ))
        angles.push(sense * turn(from, minus(crossing, pivot)));
    }
    // A hull vertex at radius r, seen from the leaf, crosses a leaf edge.
    for (const vertex of piece.hull) {
      const to: IAutoMoviePlanarPoint = minus(vertex, pivot);
      for (const crossing of circleCrossings(
        pivot,
        Math.hypot(to.x, to.y),
        leaf.polygon,
      ))
        angles.push(sense * turn(minus(crossing, pivot), to));
    }
    const travels: number[] = [];
    for (const angle of angles) {
      const first: number = Math.ceil((min - angle) / (2 * Math.PI));
      const last: number = Math.floor((max - angle) / (2 * Math.PI));
      for (let step: number = first; step <= last; ++step)
        travels.push(angle + step * 2 * Math.PI);
    }
    return nearestRest(travels);
  };
}

/*
 * The exact sweep of a prismatic panel along a horizontal world axis, or null
 * when the axis leans.
 *
 * The leaf translates by `d` times the world image of the unit local axis, so a
 * leaf vertex runs along a line into the hull's edges and a hull vertex, seen
 * from the leaf, runs back along the same line into the leaf's edges. Each
 * meeting is one line and segment intersection in closed form.
 */
function slidingSweep(
  base: readonly number[],
  panel: IAutoMovieMovablePanel,
  motion: IAutoMovieTravelMotionPrismatic,
): Sweep | null {
  const step: IAutoMovieVector3 = AutoMovieEngineMatrix4.transformDirection(
    base,
    AutoMovieEngineVector3.normalize(motion.axis),
  );
  if (Math.abs(step.y) > AXIS_TOLERANCE * AutoMovieEngineVector3.length(step))
    return null;
  const forward: IAutoMoviePlanarPoint = { x: step.x, y: step.z };
  const backward: IAutoMoviePlanarPoint = { x: -step.x, y: -step.z };
  const leaf: ILeaf = leafAtRest(base, panel);
  const { min, max } = motion;
  return (piece: IPiece): number | null => {
    if (!rangesMeet(leaf, piece)) return null;
    if (polygonsMeet(leaf.polygon, piece.hull)) return 0;
    const travels: number[] = [
      ...leaf.polygon.flatMap((vertex: IAutoMoviePlanarPoint): number[] =>
        lineCrossings(vertex, forward, piece.hull),
      ),
      ...piece.hull.flatMap((vertex: IAutoMoviePlanarPoint): number[] =>
        lineCrossings(vertex, backward, leaf.polygon),
      ),
    ].filter((travel: number): boolean => min <= travel && travel <= max);
    return nearestRest(travels);
  };
}

/*
 * A panel's leaf rectangle at rest, in plan and height.
 */
interface ILeaf {
  /*
   * Counter-clockwise convex hull of the rectangle's corners in plan.
   */
  polygon: IAutoMoviePlanarPoint[];

  /*
   * Lowest and highest world height of its corners, metres; a vertical turn
   * or a horizontal slide keeps both.
   */
  low: number;
  high: number;
}

/*
 * Place a panel's element-local `(0, 0)` to `(width, height)` rectangle in the
 * world under its resting frame.
 */
function leafAtRest(
  base: readonly number[],
  panel: IAutoMovieMovablePanel,
): ILeaf {
  const corners: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: panel.width, y: 0, z: 0 },
    { x: panel.width, y: panel.height, z: 0 },
    { x: 0, y: panel.height, z: 0 },
  ].map(
    (corner: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineMatrix4.transformPoint(base, corner),
  );
  const heights: number[] = corners.map(
    (corner: IAutoMovieVector3): number => corner.y,
  );
  return {
    polygon: preparePlanarHull()(corners),
    low: Math.min(...heights),
    high: Math.max(...heights),
  };
}

/*
 * The least-magnitude travel, preferring the positive one on a tie, or null.
 */
function nearestRest(travels: readonly number[]): number | null {
  let best: number | null = null;
  for (const travel of travels)
    if (
      best === null ||
      Math.abs(travel) < Math.abs(best) ||
      (Math.abs(travel) === Math.abs(best) && travel > best)
    )
      best = travel;
  return best;
}

/*
 * Every point where a circle crosses a closed polygon's edges.
 *
 * A circle of zero radius is the pivot itself, which never moves, so it has
 * no crossing; a leaf or hull touching the pivot meets at rest instead. A
 * tangent the rounding puts just outside the circle is missed, and only a
 * graze is lost with it.
 */
function circleCrossings(
  center: IAutoMoviePlanarPoint,
  radius: number,
  polygon: readonly IAutoMoviePlanarPoint[],
): IAutoMoviePlanarPoint[] {
  const crossings: IAutoMoviePlanarPoint[] = [];
  if (radius === 0) return crossings;
  for (const [from, to] of edges(polygon)) {
    const direction: IAutoMoviePlanarPoint = minus(to, from);
    const offset: IAutoMoviePlanarPoint = minus(from, center);
    const a: number = dot(direction, direction);
    const b: number = 2 * dot(offset, direction);
    const c: number = dot(offset, offset) - radius * radius;
    const discriminant: number = b * b - 4 * a * c;
    if (discriminant < 0) continue;
    const root: number = Math.sqrt(discriminant);
    for (const parameter of [(-b - root) / (2 * a), (-b + root) / (2 * a)])
      if (0 <= parameter && parameter <= 1)
        crossings.push({
          x: from.x + parameter * direction.x,
          y: from.y + parameter * direction.y,
        });
  }
  return crossings;
}

/*
 * Every distance `d` at which `point + d * step` lies on a closed polygon's
 * edges, skipping edges parallel to the step, whose contacts are their end
 * vertices' own events.
 */
function lineCrossings(
  point: IAutoMoviePlanarPoint,
  step: IAutoMoviePlanarPoint,
  polygon: readonly IAutoMoviePlanarPoint[],
): number[] {
  const travels: number[] = [];
  for (const [from, to] of edges(polygon)) {
    const edge: IAutoMoviePlanarPoint = minus(to, from);
    const denominator: number = cross(step, edge);
    if (denominator === 0) continue;
    const gap: IAutoMoviePlanarPoint = minus(from, point);
    const along: number = cross(gap, step) / denominator;
    if (0 <= along && along <= 1) travels.push(cross(gap, edge) / denominator);
  }
  return travels;
}

/*
 * Whether two convex plan polygons share a point, by separating axes.
 *
 * The axes are each edge's normal and, for a polygon collapsed to a segment,
 * also its direction, because two collinear segments project onto their shared
 * normal as one value. Touching counts as meeting.
 */
function polygonsMeet(
  first: readonly IAutoMoviePlanarPoint[],
  second: readonly IAutoMoviePlanarPoint[],
): boolean {
  const axes: IAutoMoviePlanarPoint[] = [];
  for (const polygon of [first, second]) {
    for (const [from, to] of edges(polygon)) {
      const edge: IAutoMoviePlanarPoint = minus(to, from);
      axes.push({ x: -edge.y, y: edge.x });
      if (polygon.length === 2) axes.push(edge);
    }
  }
  return axes.every((axis: IAutoMoviePlanarPoint): boolean => {
    const left: number[] = first.map((point: IAutoMoviePlanarPoint): number =>
      dot(point, axis),
    );
    const right: number[] = second.map((point: IAutoMoviePlanarPoint): number =>
      dot(point, axis),
    );
    return (
      Math.max(...left) >= Math.min(...right) &&
      Math.max(...right) >= Math.min(...left)
    );
  });
}

/*
 * Whether a leaf's height range and a piece's share a height.
 */
function rangesMeet(leaf: ILeaf, piece: IPiece): boolean {
  return leaf.low <= piece.high && piece.low <= leaf.high;
}

/*
 * Whether two world boxes share a point.
 */
function boxesMeet(
  sweep: IAutoMovieOpeningSweep,
  box: IAutoMovieSubjectBox,
): boolean {
  return (["x", "y", "z"] as const).every(
    (axis: "x" | "y" | "z"): boolean =>
      sweep.min[axis] <= box.max[axis] && box.min[axis] <= sweep.max[axis],
  );
}

/*
 * Whether a column-major matrix's linear part is a rotation times one uniform
 * scale, to the relative axis tolerance.
 */
function similarity(matrix: readonly number[]): boolean {
  const columns: IAutoMovieVector3[] = [0, 4, 8].map(
    (offset: number): IAutoMovieVector3 => ({
      x: matrix[offset]!,
      y: matrix[offset + 1]!,
      z: matrix[offset + 2]!,
    }),
  );
  const scale: number = AutoMovieEngineVector3.dot(columns[0]!, columns[0]!);
  const slack: number = AXIS_TOLERANCE * scale;
  return [
    [0, 1],
    [0, 2],
    [1, 2],
  ].every(
    ([first, second]: number[]): boolean =>
      Math.abs(AutoMovieEngineVector3.dot(columns[first]!, columns[second]!)) <=
        slack &&
      Math.abs(
        AutoMovieEngineVector3.dot(columns[second]!, columns[second]!) - scale,
      ) <= slack,
  );
}

/*
 * The determinant of a column-major matrix's linear part.
 */
function determinant(matrix: readonly number[]): number {
  return AutoMovieEngineVector3.dot(
    { x: matrix[0]!, y: matrix[1]!, z: matrix[2]! },
    AutoMovieEngineVector3.cross(
      { x: matrix[4]!, y: matrix[5]!, z: matrix[6]! },
      { x: matrix[8]!, y: matrix[9]!, z: matrix[10]! },
    ),
  );
}

/*
 * The counter-clockwise plan hull of world points, planar `y` holding world Z.
 */
function preparePlanarHull(): (
  points: readonly IAutoMovieVector3[],
) => IAutoMoviePlanarPoint[] {
  const hull: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D();
  return (points: readonly IAutoMovieVector3[]): IAutoMoviePlanarPoint[] =>
    hull(points).map(plan);
}

/*
 * A world point's plan position, planar `y` holding world Z.
 */
function plan(point: IAutoMovieVector3): IAutoMoviePlanarPoint {
  return { x: point.x, y: point.z };
}

/*
 * The turn about world +Y, in radians within `[-PI, PI]`, taking plan vector
 * `from` to the direction of `to`.
 *
 * A turn `phi` about +Y takes world `(x, z)` to `(x cos phi + z sin phi,
 * z cos phi - x sin phi)`, so its sine is `from.z to.x - from.x to.z`.
 */
function turn(from: IAutoMoviePlanarPoint, to: IAutoMoviePlanarPoint): number {
  return Math.atan2(from.y * to.x - from.x * to.y, dot(from, to));
}

/*
 * The closing edges of a polygon; a two-point polygon has its one segment.
 */
function edges(
  polygon: readonly IAutoMoviePlanarPoint[],
): Array<[IAutoMoviePlanarPoint, IAutoMoviePlanarPoint]> {
  if (polygon.length < 2) return [];
  if (polygon.length === 2) return [[polygon[0]!, polygon[1]!]];
  return polygon.map(
    (
      point: IAutoMoviePlanarPoint,
      index: number,
    ): [IAutoMoviePlanarPoint, IAutoMoviePlanarPoint] => [
      point,
      polygon[(index + 1) % polygon.length]!,
    ],
  );
}

/*
 * The plan vector from `right` to `left`.
 */
function minus(
  left: IAutoMoviePlanarPoint,
  right: IAutoMoviePlanarPoint,
): IAutoMoviePlanarPoint {
  return { x: left.x - right.x, y: left.y - right.y };
}

/*
 * The plan dot product.
 */
function dot(
  left: IAutoMoviePlanarPoint,
  right: IAutoMoviePlanarPoint,
): number {
  return left.x * right.x + left.y * right.y;
}

/*
 * The plan cross product's out-of-plane component.
 */
function cross(
  left: IAutoMoviePlanarPoint,
  right: IAutoMoviePlanarPoint,
): number {
  return left.x * right.y - left.y * right.x;
}

/*
 * One model's parts placed at rest and their extent, shared by every piece
 * staged from it.
 */
interface IModelRest {
  /*
   * The realized parts in model space.
   */
  parts: IModelRestPart[];

  /*
   * The corners of their model-space box.
   */
  corners: IAutoMovieVector3[];
}

/*
 * One measured piece: its node, world box, model-local corners in world, and
 * what its faces are read from.
 */
interface IMeasured {
  /*
   * The staged node.
   */
  node: string;

  /*
   * The world-axis-aligned box of its rest extent under its staged transform.
   */
  box: IAutoMovieSubjectBox;

  /*
   * The eight corners of its rest extent in world metres.
   */
  corners: IAutoMovieVector3[];

  /*
   * Its model's realized parts, shared with every occurrence of the model.
   */
  parts: IModelRestPart[];

  /*
   * Its staged column-major world matrix.
   */
  matrix: number[];

  /*
   * Its faces under that matrix, once some piece stands over or under it.
   */
  faces: { upward: ReadSupportGap[]; downward: ReadSupportGap[] } | null;

  /*
   * Does some piece stand over or under it, so its faces are read?
   */
  hosting: boolean;
}

/*
 * One candidate support: its id, its kind and its gap under a piece.
 */
interface ICandidate {
  /*
   * Surface id or staged node.
   */
  id: string;

  /*
   * Whether it is a walkable surface of the stage space.
   */
  surface: boolean;

  /*
   * Signed gap of the piece's underside above the candidate's face, or of the
   * candidate's underside above the piece's top, metres.
   */
  gap: number;
}

/*
 * Whether a candidate wins over the current choice: a smaller key, then a
 * walkable surface over a piece, then the lesser id.
 */
function precedes(
  candidate: ICandidate,
  current: ICandidate,
  key: number,
  currentKey: number,
): boolean {
  if (key !== currentKey) return key < currentKey;
  if (candidate.surface !== current.surface) return candidate.surface;
  return candidate.id < current.id;
}

/*
 * How far a downward face stands above a piece's box top, in metres, read at
 * the deepest of the prepared contact probes, or null when no probe lies under
 * the face.
 */
function prepareUndersideGap(face: IAutoMoviePropSupportFace): ReadSupportGap {
  const height: (x: number, z: number) => number = readSurfaceGround.prepareSurfaceGround(
    face.height,
  );
  const probes = preparePropSupportProbes(face);
  return (bounds): number | null => {
    let gap: number | null = null;
    for (const probe of probes(bounds)) {
      const rise: number = height(probe.x, probe.z) - bounds.max.y;
      gap = gap === null ? rise : Math.min(gap, rise);
    }
    return gap;
  };
}

type ReadSupportGap = (bounds: IAutoMovieSubjectBox) => number | null;

/* Keep invalid face errors at the original candidate read. */
function prepareGap(
  prepare: (face: IAutoMoviePropSupportFace) => ReadSupportGap,
  face: IAutoMoviePropSupportFace,
): ReadSupportGap {
  try {
    return prepare(face);
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}

/*
 * Each composed building's bodies with the verdict its own sweep gives, keyed
 * by the staged node `lowerBuiltEnvironment` names them by.
 */
function buildingFindings(
  buildings: readonly IAutoMovieEnvironmentSupportReport.IBuilding[],
  tolerance: number,
): IAutoMovieSetPieceSupport[] {
  const findings: IAutoMovieSetPieceSupport[] = [];
  for (const { environment, groundY } of buildings) {
    const report: IAutoMovieBuiltSupportSweepReport =
      AutoMovieEngineBuiltEnvironment.environmentSupportSweep({
        environment,
        groundY,
        tolerance,
      });
    const floating: readonly IAutoMovieBuiltFloatingBody[] = report.floating.filter(
      (body: IAutoMovieBuiltFloatingBody): boolean =>
        body.body.kind === "element",
    );
    const unresolved: readonly IAutoMovieBuiltPlacementBodyLocator[] =
      report.unresolved.filter(
        (body: IAutoMovieBuiltPlacementBodyLocator): boolean =>
          body.kind === "element",
      );
    for (const element of environment.elements) {
      if (element.model === null) continue;
      const node: string = `${environment.id}/${element.id}`;
      findings.push(buildingFinding(node, element, floating, unresolved));
    }
  }
  return findings;
}

/*
 * One building body's finding from its sweep's floating and unresolved lists.
 */
function buildingFinding(
  node: string,
  element: IAutoMovieBuiltElement,
  floating: readonly IAutoMovieBuiltFloatingBody[],
  unresolved: readonly IAutoMovieBuiltPlacementBodyLocator[],
): IAutoMovieSetPieceSupport {
  if (
    unresolved.some(
      (body: IAutoMovieBuiltPlacementBodyLocator): boolean =>
        body.id === element.id,
    )
  )
    return { node, status: "unresolved", gap: null, support: null };
  const body: IAutoMovieBuiltFloatingBody | undefined = floating.find(
    (candidate: IAutoMovieBuiltFloatingBody): boolean =>
      candidate.body.id === element.id,
  );
  if (body === undefined)
    return { node, status: "resting", gap: null, support: null };
  return {
    node,
    status: "floating",
    gap: body.below?.clearance ?? null,
    support: body.below?.body.id ?? null,
  };
}

/*
 * One walkable surface as a support face, by its surface id.
 */
interface IEnvironmentSupportReportFace {
  /*
   * The surface id.
   */
  id: string;

  /*
   * Its prepared footprint and height read.
   */
  readGap: ReadSupportGap;
}

/*
 * One stage space per logical space, carrying its own support patches.
 */
function stageSpaces(
  environment: IAutoMovieBuiltEnvironment,
): IAutoMovieSpace[] {
  const placeOf = (space: string): number =>
    environment.spaces.findIndex(
      (candidate: IAutoMovieBuiltSpace): boolean => candidate.id === space,
    );
  const surfaces: IAutoMovieSurface[][] = environment.spaces.map(
    (): IAutoMovieSurface[] => [],
  );
  const walkable: string[][] = environment.spaces.map((): string[] => []);
  for (const entry of environment.surfaces)
    surfaces[placeOf(entry.space)]?.push(entry.surface);
  for (const id of environment.walkable) {
    const owner: IAutoMovieBuiltSurface | undefined = environment.surfaces.find(
      (entry: IAutoMovieBuiltSurface): boolean => entry.surface.id === id,
    );
    if (owner === undefined) continue;
    walkable[placeOf(owner.space)]?.push(id);
  }
  return environment.spaces.map(
    (space: IAutoMovieBuiltSpace, place: number): IAutoMovieSpace => ({
      id: `${environment.id}/${space.id}`,
      surfaces: surfaces[place]!,
      walkable: walkable[place]!,
    }),
  );
}

interface ILowerBuiltEnvironmentWorld {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  scale: IAutoMovieVector3;
}
