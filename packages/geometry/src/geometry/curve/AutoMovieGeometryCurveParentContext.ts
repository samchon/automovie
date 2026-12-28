import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveBoundary64,
  IAutoMovieCurveBoundaryEdge64,
  IAutoMovieCurveHierarchyFrame64,
} from "@automovie/interface";

import { bindCurveParentBoundary } from "../../internal/curve/bindCurveParentBoundary";
import { prepareCurveParentContext } from "../../internal/curve/prepareCurveParentContext";
import { publishCurveParentBoundary } from "../../internal/curve/publishCurveParentBoundary";
import { readCurveParentDirection } from "../../internal/curve/readCurveParentDirection";
import { readCurveParentFrame } from "../../internal/curve/readCurveParentFrame";
import { readInverseCurveParentDirection } from "../../internal/curve/readInverseCurveParentDirection";
import { transformCurveParentPoint } from "../../internal/curve/transformCurveParentPoint";
import { transformInverseCurveParentPoint } from "../../internal/curve/transformInverseCurveParentPoint";

/**
 * Resolve a parent-first proper rigid hierarchy before constructing controls,
 * then authenticate named boundary sharing within this exact context. Points
 * use millimetres; rotations preserve the units of directions and derivative
 * vectors. Composition accumulates binary64 roundoff, so a transpose inverse is
 * subject to the admitted-basis tolerance and accumulated error.
 */
export class AutoMovieGeometryCurveParentContext {
  /**
   * JSON serialization of resolved frames and edges in insertion order; equal
   * strings do not authenticate another context's copied operator.
   */
  public readonly revision: string;

  /**
   * Admit and resolve the supplied parent-first frames and clone the directed
   * edge declarations. Construction throws before a usable context exists if a
   * transform or graph endpoint is invalid.
   */
  public constructor(
    localFrames: readonly IAutoMovieCurveHierarchyFrame64[],
    edges: readonly IAutoMovieCurveBoundaryEdge64[],
  ) {
    this.revision = prepareCurveParentContext(
      localFrames,
      edges,
      this.frames,
      this.matrices,
      this.edges,
    );
  }

  /**
   * Rotate a finite local vector into world coordinates without translation,
   * preserving its physical units.
   */
  public direction(
    bone: string,
    vector: Readonly<AutoMovieVector3Tuple>,
  ): Readonly<AutoMovieVector3Tuple> {
    return readCurveParentDirection(this.frames, bone, vector);
  }

  /**
   * Transform a finite local millimetre point to world millimetres using the
   * resolved affine matrix.
   */
  public point(
    bone: string,
    point: Readonly<AutoMovieVector3Tuple>,
  ): Readonly<AutoMovieVector3Tuple> {
    return transformCurveParentPoint(this.matrices, bone, point);
  }

  /**
   * Rotate a finite world vector back to a node chart with the transpose of its
   * resolved proper rotation.
   */
  public inverseDirection(
    bone: string,
    vector: Readonly<AutoMovieVector3Tuple>,
  ): Readonly<AutoMovieVector3Tuple> {
    return readInverseCurveParentDirection(this.frames, bone, vector);
  }

  /**
   * Pull a world millimetre point into the node chart by subtracting world
   * translation and applying the inverse direction transform.
   */
  public inversePoint(
    bone: string,
    point: Readonly<AutoMovieVector3Tuple>,
  ): Readonly<AutoMovieVector3Tuple> {
    // Custom contexts may override the inverse direction operation.
    return this.inverseDirection === AutoMovieGeometryCurveParentContext.prototype.inverseDirection
      ? readInverseCurveParentDirection(this.frames, bone, point, true)
      : transformInverseCurveParentPoint(this.frames, this, bone, point);
  }

  /**
   * Return an independent copy of a resolved world frame, with the original
   * node and parent keys preserved.
   */
  public frame(bone: string): IAutoMovieCurveHierarchyFrame64 {
    return readCurveParentFrame(this.frames, bone);
  }

  /**
   * Admit an owner boundary once, clone and freeze its complete field, then
   * retain the genuine token for later binding.
   */
  public publish(
    region: string,
    bone: string,
    boundary: IAutoMovieCurveBoundary64,
  ): AutoMovieGeometryCurveParentContext.IPublication {
    return publishCurveParentBoundary(
      this.edges,
      this.published,
      this.revision,
      region,
      bone,
      boundary,
    );
  }

  /**
   * Authenticate the declared consumer against this context's genuine
   * publication and return the same immutable boundary object.
   */
  public bind(
    region: string,
    bone: string,
    operator: AutoMovieGeometryCurveParentContext.IPublication,
  ): IAutoMovieCurveBoundary64 {
    return bindCurveParentBoundary(
      this.edges,
      this.published,
      this.revision,
      region,
      bone,
      operator,
    );
  }
  /*
   * Resolved world frames owned by this context, keyed by node.
   */
  private readonly frames: Map<string, IAutoMovieCurveHierarchyFrame64> =
    new Map();

  /*
   * Column-major local-to-world matrices reused by point transforms.
   */
  private readonly matrices: Map<string, number[]> = new Map();

  /*
   * Cloned and frozen routing declarations keyed by boundary ID.
   */
  private readonly edges: Map<string, IAutoMovieCurveBoundaryEdge64> =
    new Map();

  /*
   * Genuine frozen publications, bounded by the declared edge count.
   */
  private readonly published: Map<
    string,
    AutoMovieGeometryCurveParentContext.IPublication
  > = new Map();
}

/** Values owned and authenticated by one curve parent context. */
export namespace AutoMovieGeometryCurveParentContext {
  /** A frozen publication authenticated by exact identity during binding. */
  export interface IPublication {
    /** Frozen routing record authorizing the publication. */
    readonly edge: IAutoMovieCurveBoundaryEdge64;

    /** Resolved graph identity at the time of publication. */
    readonly contextRevision: string;

    /** Independent frozen copy of the owner's generated boundary. */
    readonly value: IAutoMovieCurveBoundary64;
  }
}
