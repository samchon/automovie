import {
  type IAutoMovieBuiltElement,
  type IAutoMovieBuiltFloatingBody,
  type IAutoMovieBuiltPlacementBodyLocator,
  type IAutoMovieBuiltSupportSweepReport,
  type IAutoMovieEnvironmentSupportReport,
  type IAutoMovieModel,
  type IAutoMoviePropBox,
  type IAutoMoviePropSpec,
  type IAutoMoviePropSupportFace,
  type IAutoMovieSetPieceSupport,
  type IAutoMovieStageSetPiece,
  type IAutoMovieSubjectBox,
  type IAutoMovieSurface,
  type IAutoMovieVector3,
  type IAutoMovieWallMount,
} from "@automovie/interface";

import { modelRestFaces } from "../../film/internal/modelRestFaces";
import { modelRestParts } from "../../film/internal/modelRestParts";
import { modelRestPartsExtent } from "../../film/internal/modelRestPartsExtent";
import { propSupportGap } from "../../film/internal/propSupportGap";
import { propSupportProbes } from "../../film/internal/propSupportProbes";
import { setPieceMatrix } from "../../film/staging/internal/setPieceMatrix";
import { AutoMovieEngineMatrix4 } from "../../math/AutoMovieEngineMatrix4";
import { transformedBoxBounds } from "../../math/internal/transformedBoxBounds";
import { AutoMovieEngineSpace } from "../../space/index";
import { surfaceHeightAt } from "../../space/internal/surfaceHeightAt";
import { AutoMovieEngineSupportTolerance } from "../AutoMovieEngineSupportTolerance";
import { builtEnvironmentSupportSweep } from "./builtEnvironmentSupportSweep";
import { builtFootprintsOverlap } from "./builtFootprintsOverlap";

/*
 * Report the support of every staged set piece of a composed environment,
 * without refusing any.
 *
 * Each model's parts are realized once by modelRestParts and reused for every
 * staged occurrence. A piece's world box is that rest extent carried through
 * its staged transform. Its candidate supports are the walkable surfaces of the
 * stage space and the upward faces modelRestFaces reads from every other
 * piece's triangles under its staged transform, among pieces whose plan
 * footprints share area with it; propSupportGap reads each candidate through
 * its footprint probes. A host therefore offers the seat, shelf or top a prop
 * stands on rather than its whole box top, which stands higher.
 *
 * A candidate whose gap is within the tolerance rests the piece: the highest
 * one at or below the underside plus the tolerance, so a chair tucked under a
 * table rests on the floor. A piece that does not rest but whose back face (its
 * corners' least distance out along the mount's inward normal) lies within the
 * tolerance of its mounted wall is `wall-borne`. A piece that is neither, but
 * whose box top lies within the tolerance of another piece's downward face over
 * its footprint, is `hanging` from the lowest such underside, its gap the
 * underside's height above the top read at the deepest probe. Otherwise the
 * candidate nearest the underside on either side judges it: `floating` over one
 * below, `sunk` into one above, so a crate pushed into a table top is sunk
 * against the top even with the floor under the table. Equal gaps choose a
 * walkable surface before a piece, then the lesser id, so the report does not
 * depend on set order.
 *
 * A prop with a declared placement is `declared`, a model with no rest extent
 * `unresolved`, and a piece with no candidate `floating` with no gap. The bodies
 * of each composed building take the verdict `builtEnvironmentSupportSweep`
 * gives that building alone at its placement height: grounded and borne bodies
 * rest, floating ones float with the sweep's clearance and support, and
 * unresolved ones stay unresolved. They still offer their faces to the other
 * pieces.
 * Parameter props: The staged set, runtime models, props, stage space, wall mounts,
 * composed buildings and tolerance.
 * Returns: One finding per staged piece, in set order.
 * When the tolerance is negative.
 */
export function environmentSupportReport(
  props: IAutoMovieEnvironmentSupportReport.IProps,
): IAutoMovieSetPieceSupport[] {
  const tolerance: number = props.tolerance ?? AutoMovieEngineSupportTolerance;
  if (tolerance < 0)
    throw new RangeError(
      `environment support tolerance must be non-negative, but was ${String(tolerance)}`,
    );
  const built: Map<string, IAutoMovieSetPieceSupport> = buildingFindings(
    props.buildings ?? [],
    tolerance,
  );
  const models: Map<string, IAutoMovieModel> = new Map(
    props.models.map((model: IAutoMovieModel): [string, IAutoMovieModel] => [
      model.id,
      model,
    ]),
  );
  const declared: Set<string> = new Set(
    props.props
      .filter(
        (prop: IAutoMoviePropSpec): boolean => prop.placement !== undefined,
      )
      .map((prop: IAutoMoviePropSpec): string => prop.node),
  );
  const mounts: Map<string, IAutoMovieWallMount> = new Map(
    (props.mounts ?? []).map(
      (mount: IAutoMovieWallMount): [string, IAutoMovieWallMount] => [
        mount.node,
        mount,
      ],
    ),
  );
  const walkable: Set<string> = new Set(props.space?.walkable ?? []);
  const surfaces: IEnvironmentSupportReportFace[] = (
    props.space?.surfaces ?? []
  )
    .filter((surface: IAutoMovieSurface): boolean => walkable.has(surface.id))
    .map(
      (surface: IAutoMovieSurface): IEnvironmentSupportReportFace => ({
        id: surface.id,
        face: {
          polygon: AutoMovieEngineSpace.surfaceFootprint(surface),
          height: surface,
        },
      }),
    );

  // Every measurable piece once, so each is both a subject and a candidate.
  // Each model's parts are realized once for all its occurrences, and each
  // piece's faces are read only when some other piece stands over it.
  const rests: Map<string, IModelRest> = new Map();
  const measured: Map<string, IMeasured> = new Map();
  for (const piece of props.set) {
    const model: IAutoMovieModel | undefined = models.get(piece.model);
    if (model === undefined) continue;
    let rest: IModelRest | undefined = rests.get(model.id);
    if (rest === undefined) {
      const parts: modelRestParts.IPart[] = modelRestParts(model);
      rest = { parts, extent: modelRestPartsExtent(parts) };
      rests.set(model.id, rest);
    }
    if (rest.extent === null) continue;
    const matrix: number[] = setPieceMatrix(piece);
    const corners: IAutoMovieVector3[] = [];
    for (const x of [rest.extent.min.x, rest.extent.max.x])
      for (const y of [rest.extent.min.y, rest.extent.max.y])
        for (const z of [rest.extent.min.z, rest.extent.max.z])
          corners.push(
            AutoMovieEngineMatrix4.transformPoint(matrix, { x, y, z }),
          );
    measured.set(piece.node, {
      node: piece.node,
      box: transformedBoxBounds(rest.extent, matrix),
      corners,
      parts: rest.parts,
      matrix,
      faces: null,
    });
  }
  const pieces: IMeasured[] = [...measured.values()];
  function facesOf(piece: IMeasured): modelRestFaces.IFaces {
    piece.faces ??= modelRestFaces(piece.parts, piece.matrix, tolerance);
    return piece.faces;
  }

  return props.set.map(
    (piece: IAutoMovieStageSetPiece): IAutoMovieSetPieceSupport => {
      const node: string = piece.node;
      const building: IAutoMovieSetPieceSupport | undefined = built.get(node);
      if (building !== undefined) return building;
      if (declared.has(node))
        return { node, status: "declared", gap: null, support: null };
      const subject: IMeasured | undefined = measured.get(node);
      if (subject === undefined)
        return { node, status: "unresolved", gap: null, support: null };
      const hosts: IMeasured[] = pieces.filter(
        (other: IMeasured): boolean =>
          other !== subject && builtFootprintsOverlap(subject.box, other.box),
      );

      // Every face under or over the underside, the highest at or below it
      // plus the tolerance, and the one nearest it on either side.
      const candidates: ICandidate[] = [];
      for (const { id, face } of surfaces) {
        const gap: number | null = propSupportGap({
          face,
          bounds: subject.box,
        });
        if (gap !== null) candidates.push({ id, surface: true, gap });
      }
      for (const host of hosts)
        for (const face of facesOf(host).upward) {
          const gap: number | null = propSupportGap({
            face,
            bounds: subject.box,
          });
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

      const mount: IAutoMovieWallMount | undefined = mounts.get(node);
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
        for (const face of facesOf(host).downward) {
          const gap: number | null = undersideGap(face, subject.box);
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

/*
 * One model's parts placed at rest and their extent, shared by every piece
 * staged from it.
 */
interface IModelRest {
  /*
   * The realized parts in model space.
   */
  parts: modelRestParts.IPart[];

  /*
   * Their model-space box, or null when no part has a vertex.
   */
  extent: IAutoMoviePropBox | null;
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
  parts: modelRestParts.IPart[];

  /*
   * Its staged column-major world matrix.
   */
  matrix: number[];

  /*
   * Its faces under that matrix, once some piece stands over or under it.
   */
  faces: modelRestFaces.IFaces | null;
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
 * the deepest of propSupportProbes's points, or null when no probe lies under
 * the face.
 */
function undersideGap(
  face: IAutoMoviePropSupportFace,
  bounds: IAutoMovieSubjectBox,
): number | null {
  let gap: number | null = null;
  for (const probe of propSupportProbes(face, bounds)) {
    const rise: number =
      surfaceHeightAt(face.height, probe.x, probe.z) - bounds.max.y;
    gap = gap === null ? rise : Math.min(gap, rise);
  }
  return gap;
}

/*
 * Each composed building's bodies with the verdict its own sweep gives, keyed
 * by the staged node `lowerBuiltEnvironment` names them by.
 */
function buildingFindings(
  buildings: readonly IAutoMovieEnvironmentSupportReport.IBuilding[],
  tolerance: number,
): Map<string, IAutoMovieSetPieceSupport> {
  const findings: Map<string, IAutoMovieSetPieceSupport> = new Map();
  for (const { environment, groundY } of buildings) {
    const report: IAutoMovieBuiltSupportSweepReport =
      builtEnvironmentSupportSweep({ environment, groundY, tolerance });
    const floating: Map<string, IAutoMovieBuiltFloatingBody> = new Map(
      report.floating
        .filter(
          (body: IAutoMovieBuiltFloatingBody): boolean =>
            body.body.kind === "element",
        )
        .map(
          (
            body: IAutoMovieBuiltFloatingBody,
          ): [string, IAutoMovieBuiltFloatingBody] => [body.body.id, body],
        ),
    );
    const unresolved: Set<string> = new Set(
      report.unresolved
        .filter(
          (body: IAutoMovieBuiltPlacementBodyLocator): boolean =>
            body.kind === "element",
        )
        .map((body: IAutoMovieBuiltPlacementBodyLocator): string => body.id),
    );
    for (const element of environment.elements) {
      if (element.model === null) continue;
      const node: string = `${environment.id}/${element.id}`;
      findings.set(node, buildingFinding(node, element, floating, unresolved));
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
  floating: ReadonlyMap<string, IAutoMovieBuiltFloatingBody>,
  unresolved: ReadonlySet<string>,
): IAutoMovieSetPieceSupport {
  if (unresolved.has(element.id))
    return { node, status: "unresolved", gap: null, support: null };
  const body: IAutoMovieBuiltFloatingBody | undefined = floating.get(
    element.id,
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
   * Its footprint and height rule.
   */
  face: IAutoMoviePropSupportFace;
}
