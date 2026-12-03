import {
  AutoMovieHumanoidBone,
  IAutoMovieActionTarget,
  IAutoMovieCameraIntent,
  IAutoMovieCompiledFormation,
  IAutoMovieFormationBounds,
  IAutoMovieFormationMotion,
  IAutoMovieModel,
  IAutoMovieSceneNode,
  IAutoMovieSkeleton,
  IAutoMovieSubjectBox,
  IAutoMovieTransform,
  IAutoMovieVector3,
  type IAutoMovieComputeModelRestExtent,
  type IAutoMovieComputeModelRestExtentY,
  type IAutoMovieCreatePerformShotSubjectFramer,
  type IAutoMovieEnginePerformShotGateContext,
  type IAutoMovieFormationMemberExtent,
  type IAutoMovieFormationSubjectBox,
  type IAutoMovieFramedBox,
  type IAutoMovieFramedSubject,
  type IAutoMoviePointSubjectBox,
  type IAutoMovieSampledChannel,
  type IAutoMovieSampledFormationMotion,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { productionRuntimeModelId } from "../model/internal/productionRuntimeModelId";
import { AutoMovieEnginePopulationFormation } from "../populationRuntime/AutoMovieEnginePopulationFormation";
import { AutoMovieEngineSequence } from "../resolve/AutoMovieEngineSequence";
import { AutoMovieEngineBeat } from "./AutoMovieEngineBeat";
import { AutoMovieEngineDefaultSubjectHeight } from "./AutoMovieEngineDefaultSubjectHeight";
import type { AutoMovieEngineFilmTypes } from "./AutoMovieEngineFilmTypes";
import { AutoMovieEngineFramingHeightFraction } from "./AutoMovieEngineFramingHeightFraction";
import { AutoMovieEngineMinMeasuredSubjectHeight } from "./AutoMovieEngineMinMeasuredSubjectHeight";
import type { IGroupNodeFraming } from "./internal/IGroupNodeFraming";
import type { IInterval } from "./internal/IInterval";
import { actorMovementOf } from "./internal/actorMovementOf";
import { modelRestExtent } from "./internal/modelRestPartsExtent";
import { prepareBakedTransform } from "./internal/prepareBakedTransform";
import { resolvedPerformShotPoint } from "./internal/resolvedPerformShotPoint";
import { skeletonRestFrames } from "./internal/skeletonRestFrames";

/** Measure subject boxes and rest extents and frame camera subjects. */
export namespace AutoMovieEngineFraming {
  /**
   * Restate a world box as the base, height and radius the framing grammar
   * solves from.
   *
   * `radius` is half the horizontal diagonal rather than half the wider side. A
   * camera approaches on its staged bearing and an `orbit` sweeps that bearing
   * 45 degrees, so the horizontal span the frame must hold varies with the
   * bearing, and its widest value over every bearing is exactly the box's
   * diagonal. The diagonal bounds horizontal orthogonal projection at every
   * bearing. It does not alone prove full perspective enclosure through a
   * camera move; camera compilation and contract grading own their sampled view
   * decisions.
   *
   * `base` is the box's bottom centre, not the members' centroid: a mass that
   * is denser on one flank has a centroid off its own middle. All three values
   * are in metres, and the box must be ordered (`max >= min` on every axis). If
   * the ordinary half-diagonal overflows before halving, halved coordinates
   * recover a representable radius; ordinary finite results keep their
   * arithmetic order. Height and a genuinely unrepresentable radius can still
   * overflow, and callers own admission of those derived values.
   *
   * @param box World box of the subject, in metres.
   * @returns A new framed box sharing no object with `box`.
   */
  export function framedBoxOf(box: IAutoMovieSubjectBox): IAutoMovieFramedBox {
    // A coordinate difference can overflow only past half the largest double;
    // the halves are then subtracted instead.
    const extent: number = Math.max(
      Math.abs(box.min.x),
      Math.abs(box.max.x),
      Math.abs(box.min.z),
      Math.abs(box.max.z),
    );
    const halfDiagonal: number =
      extent > Number.MAX_VALUE / 2
        ? Math.hypot(
            box.max.x / 2 - box.min.x / 2,
            box.max.z / 2 - box.min.z / 2,
          )
        : Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
    return {
      base: {
        x: AutoMovieEngineMath.midpoint(box.min.x, box.max.x),
        y: box.min.y,
        z: AutoMovieEngineMath.midpoint(box.min.z, box.max.z),
      },
      height: box.max.y - box.min.y,
      radius: halfDiagonal,
    };
  }

  /**
   * The world-axis-aligned bound of a supplied model-space subject box.
   *
   * The eight corners of extent go through placeTransformedPoint and their
   * axis-aligned range encloses the transformed input box, assuming finite
   * transform arithmetic. This bounds the portable parts or proxies that the
   * input represents; it does not inspect external asset bytes or renderer-only
   * deformation.
   *
   * `performShot` frames a node subject from this box, `realizeShotContract`
   * and the camera-clearance reports grade the same subject from it, and the
   * production film-grammar pass reads it too, so a camera solved to hold a
   * mass is tested against the mass it was solved for.
   *
   * An extent whose X and Z endpoints are all zero is treated as a point with a
   * height, the shape nodeSubjectExtent returns when nothing could be measured,
   * and goes to pointSubjectBox: only the placement's translation applies by
   * the stand-in boxing policy. This shape test also catches measured vertical
   * segments, so their rotation and scale are ignored here; it does not
   * distinguish them from unmeasured subjects.
   *
   * @param placement The node's world transform.
   * @param extent The model-space box of what the node draws, in metres.
   * @returns A new world box in metres.
   */
  export function nodeSubjectBox(
    placement: IAutoMovieTransform,
    extent: IAutoMovieSubjectBox,
  ): IAutoMovieSubjectBox {
    if (
      extent.min.x === 0 &&
      extent.max.x === 0 &&
      extent.min.z === 0 &&
      extent.max.z === 0
    )
      return pointSubjectBox(placement.translation, {
        min: extent.min.y,
        max: extent.max.y,
      });
    const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
    const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
    for (const x of [extent.min.x, extent.max.x])
      for (const y of [extent.min.y, extent.max.y])
        for (const z of [extent.min.z, extent.max.z]) {
          const corner: IAutoMovieVector3 = AutoMovieEngineBeat.placeTransformedPoint(
            placement,
            {
              x,
              y,
              z,
            },
          );
          if (corner.x < min.x) min.x = corner.x;
          if (corner.y < min.y) min.y = corner.y;
          if (corner.z < min.z) min.z = corner.z;
          if (corner.x > max.x) max.x = corner.x;
          if (corner.y > max.y) max.y = corner.y;
          if (corner.z > max.z) max.z = corner.z;
        }
    return { min, max };
  }

  /**
   * The model-space box a node subject is framed and graded from: its supplied
   * portable rest extent when measured, otherwise the horizontally degenerate
   * segment of its rig span or stand-in height. External asset bytes and
   * renderer-only deformation are not measured by this rule.
   *
   * `extent` is the drawn box `computeModelRestExtent` measured, or null when
   * the model measured nothing; `rigHeight` is the joint span standing in for
   * it, or null when there is no rig either. Without an extent the result is a
   * segment on the node's own vertical axis from `y = 0`, exactly zero wide,
   * which `nodeSubjectBox` recognizes as unmeasured.
   *
   * A height below {@link AutoMovieEngineMinMeasuredSubjectHeight} is replaced
   * by {@link AutoMovieEngineDefaultSubjectHeight}. A measured model keeps its
   * own floor and its own width even then: a plaza slab 60 m across and 20 mm
   * thick is a real horizontal extent even where its vertical one is unusable.
   * The result is stated once because `performShot` measures a node for the
   * framing solve and `realizeShotContract` measures it again for the grade.
   *
   * @param extent Measured model-space box in metres, or null.
   * @param rigHeight Rig joint span in metres, or null.
   * @returns The model-space box to frame and grade, in metres.
   */
  export function nodeSubjectExtent(
    extent: IAutoMovieSubjectBox | null,
    rigHeight: number | null,
  ): IAutoMovieSubjectBox {
    const measured: number =
      extent === null ? (rigHeight ?? 0) : extent.max.y - extent.min.y;
    const height: number =
      measured >= AutoMovieEngineMinMeasuredSubjectHeight
        ? measured
        : AutoMovieEngineDefaultSubjectHeight;
    if (extent === null)
      return {
        min: { x: 0, y: 0, z: 0 },
        max: { x: 0, y: height, z: 0 },
      };
    return {
      min: extent.min,
      max: { x: extent.max.x, y: extent.min.y + height, z: extent.max.z },
    };
  }

  /**
   * The box one staged point occupies, given the vertical extent of what stands
   * there.
   *
   * `extent` is in metres relative to the point and carries its own floor, so a
   * subject whose span begins above its node origin is boxed where it is rather
   * than at the placement it hangs from. The box is horizontally degenerate,
   * because a placement is a point and a height is not a width: this is the
   * shape of a subject nothing could be measured for, a node with no compiled
   * model whose span is its rig's or the stand-in's. {@link nodeSubjectBox}
   * boxes a subject with horizontal geometry from its measured extent; its
   * zero-width shape test also routes measured vertical segments here without
   * distinguishing them from unmeasured stand-ins.
   *
   * @param point World point the subject stands at, in metres.
   * @param extent Vertical span relative to `point`, in metres.
   * @returns A new world box, zero wide on X and Z.
   */
  export function pointSubjectBox(
    point: IAutoMovieVector3,
    extent: IAutoMoviePointSubjectBox.IExtent,
  ): IAutoMovieSubjectBox {
    return {
      min: { x: point.x, y: point.y + extent.min, z: point.z },
      max: { x: point.x, y: point.y + extent.max, z: point.z },
    };
  }

  /**
   * The smallest box containing every given box, or null when none were given.
   *
   * The corners are folded one box at a time rather than spread into
   * `Math.min`, so a union over hundreds of thousands of part boxes, such as a
   * building's contents, returns a box instead of throwing a `RangeError` for
   * too many call arguments. A `NaN` corner propagates into the result. The
   * returned box is new; the input boxes are not modified.
   */
  export function unionSubjectBoxes(
    boxes: readonly IAutoMovieSubjectBox[],
  ): IAutoMovieSubjectBox | null {
    if (boxes.length === 0) return null;
    const union: IAutoMovieSubjectBox = {
      min: { ...boxes[0]!.min },
      max: { ...boxes[0]!.max },
    };
    for (const box of boxes) {
      union.min.x = Math.min(union.min.x, box.min.x);
      union.min.y = Math.min(union.min.y, box.min.y);
      union.min.z = Math.min(union.min.z, box.min.z);
      union.max.x = Math.max(union.max.x, box.max.x);
      union.max.y = Math.max(union.max.y, box.max.y);
      union.max.z = Math.max(union.max.z, box.max.z);
    }
    return union;
  }

  /**
   * One member's model-space vertical extent inside a compiled formation, in
   * metres above the slot it stands on.
   *
   * A formation stores where its members stand, not how tall they are: the
   * compiled bounds are the box of slot positions, so their vertical span is
   * the ground's, and a camera solved from it frames a crowd as a flat carpet.
   * The member's own model supplies the missing dimension, found by the runtime
   * id {@link productionRuntimeModelId} gives the formation's model group and
   * measured through {@link computeModelRestExtentY}, the read a node subject is
   * measured with, so a hero promoted out of the unit and its anonymous
   * neighbours are the same height by construction.
   *
   * Falls back to {@link AutoMovieEngineDefaultSubjectHeight} standing on the
   * slot when the group's runtime model is not among `models`, draws nothing,
   * or measures shorter than {@link AutoMovieEngineMinMeasuredSubjectHeight},
   * the same stand-in and threshold a node subject takes.
   */
  export function formationMemberExtent(
    formation: Pick<IAutoMovieCompiledFormation, "model">,
    models: readonly IAutoMovieModel[] | undefined,
  ): IAutoMovieFormationMemberExtent.IResult {
    const id: string = productionRuntimeModelId(formation.model);
    const model: IAutoMovieModel | undefined = (models ?? []).find(
      (candidate: IAutoMovieModel): boolean => candidate.id === id,
    );
    const extent: IInterval | null =
      model === undefined ? null : computeModelRestExtentY(model);
    return extent === null ||
      extent.max - extent.min < AutoMovieEngineMinMeasuredSubjectHeight
      ? { min: 0, max: AutoMovieEngineDefaultSubjectHeight }
      : extent;
  }

  /**
   * The world-space box, in metres, that one formation's members occupy at a
   * shot-local instant.
   *
   * The unit's designed bounds go through {@link transformFormationBounds} under
   * the cue sampled formation motion reports at that instant, so a mass that
   * has marched, wheeled, or closed its ranks is framed where it is. Both reads
   * are the builder's own: the ground gate that refuses a member standing off
   * its staged surface asks the same two functions the same way, so a gate and
   * a camera cannot disagree about where a unit is. A time before 0 reads the
   * unit as it stands at 0.
   *
   * The transformed slot box is then widened on X and Z by the member radius
   * the compiler derived for LOD projection, ignored when negative, and its Y
   * range raised by the member's own extent, because the box of slot positions
   * is a footprint: the outermost member's body hangs over its edge and its
   * head stands above it.
   */
  export function formationSubjectBox(
    props: IAutoMovieFormationSubjectBox.IProps,
  ): IAutoMovieSubjectBox {
    const motion = AutoMovieEnginePopulationFormation.prepareSampleFormationMotion(
      props.motions,
      props.formation.id,
    );
    return prepareFormationSubjectBox(props.formation, props.member)(
      motion(Math.max(0, props.seconds)),
    );
  }

  /** Prepare a formation's padded footprint for its sampled motion. */
  export function prepareFormationSubjectBox(
    formation: IAutoMovieCompiledFormation,
    member: IAutoMovieFormationMemberExtent.IResult,
  ): (motion: IAutoMovieSampledFormationMotion) => IAutoMovieSubjectBox {
    const pad: number = Math.max(0, formation.projectionRadius);
    const bounds = AutoMovieEnginePopulationFormation.prepareTransformFormationBounds(
      formation.bounds,
      formation.anchor,
      formation.facingDeg,
    );
    return (motion: IAutoMovieSampledFormationMotion): IAutoMovieSubjectBox => {
      const moved: IAutoMovieFormationBounds = bounds(motion);
      return {
        min: {
          x: moved.min.x - pad,
          y: moved.min.y + member.min,
          z: moved.min.z - pad,
        },
        max: {
          x: moved.max.x + pad,
          y: moved.max.y + member.max,
          z: moved.max.z + pad,
        },
      };
    };
  }

  /**
   * A model's rest-pose box in model space: the axis-aligned range, in metres,
   * of its portable part geometry, on all three axes. External asset bytes are
   * not opened here, so proxy parts do not establish the imported asset's pixel
   * extent.
   *
   * Every vertex is placed the way the renderer places it: by its part's own
   * transform through {@link placeTransformedPoint}, then by the rest frame of
   * the bone the part rides, or left in model space when it rides none. The
   * canonical geometry realizer supplies primitive and bicubic recipe vertices,
   * retaining finite partial output, so framing does not reject an otherwise
   * displayable recipe. A trailing partial `x, y, z` triple in a mesh is
   * ignored.
   *
   * {@link computeModelRestExtentY} is this box read on the vertical axis. The
   * horizontal half is what a subject wider than it is tall is framed and
   * graded from: a 60 m facade authored outward from its element origin has a
   * drawn box of `x 0…60, y 0…24, z −1…1`, where the vertical read alone
   * reports `y 0…24`.
   *
   * Returns null when no part has a vertex, leaving the caller's own fallback
   * in charge rather than inventing an extent. Throws, through
   * {@link skeletonRestFrames}, when the model's skeleton is malformed.
   */
  export function computeModelRestExtent(
    model: IAutoMovieModel,
  ): IAutoMovieComputeModelRestExtent.IResult {
    return modelRestExtent(model);
  }

  /**
   * A model's rest-pose vertical extent in model space, in metres: the model-Y
   * range of the supplied portable part geometry or registered collision
   * proxy.
   *
   * This is the subject height the framing grammar needs, and the reason it is
   * not {@link computeRestHeight}. A rig stops at the joints animation requires
   * and the figure does not: the generated `stickman` has no foot bone and no
   * head-top bone, so its joint span is 0.680 of the declared height, and a
   * `full` shot solved from that number shows an actor from the shins up.
   *
   * Returns null when the model has no vertex to measure, leaving the caller's
   * own fallback in charge rather than inventing a height, and throws when the
   * model's skeleton is malformed, both as {@link computeModelRestExtent} does.
   */
  export function computeModelRestExtentY(
    model: IAutoMovieModel,
  ): IAutoMovieComputeModelRestExtentY.IResult {
    const extent: IAutoMovieSubjectBox | null =
      computeModelRestExtent(model);
    return extent === null ? null : { min: extent.min.y, max: extent.max.y };
  }

  /**
   * A skeleton's rest-pose joint span in metres: the model-Y distance between
   * its lowest and highest joint once every bone's rest transform is composed
   * down the parent chain.
   *
   * This is the span between the extreme joints, which is not the subject's
   * height. A rig ends at the joints it needs for animation, and geometry
   * continues past them at both ends: the generated `stickman` puts its highest
   * joint at 0.92 of the declared height and its lowest at 0.24, so this
   * returns 0.680 of the real figure, and framing solved from it crops an
   * actor's head. {@link computeModelRestExtentY} measures supplied portable
   * parts or their proxy; the framing passes read this only when a node's model
   * measured nothing.
   *
   * Returns 0 for a skeleton with no bones, and throws, through
   * {@link skeletonRestFrames}, when a bone is duplicated, a parent is missing,
   * or the parent links cycle.
   */
  export function computeRestHeight(skeleton: IAutoMovieSkeleton): number {
    if (skeleton.bones.length === 0) return 0;
    const frames: ReadonlyMap<
      AutoMovieHumanoidBone,
      Pick<IAutoMovieTransform, "translation" | "rotation">
    > = skeletonRestFrames(skeleton);
    let min: number = Infinity;
    let max: number = -Infinity;
    for (const frame of frames.values()) {
      const y: number = frame.translation.y;
      if (y < min) min = y;
      if (y > max) max = y;
    }
    return max - min;
  }

  /**
   * The framing a subject's measured frame occupancy reads as: the framing
   * whose {@link AutoMovieEngineFramingHeightFraction} is nearest, by ratio, to
   * how many subject sizes the frame spans.
   *
   * `frameOccupancy` is the subject's share of the frame, in (0, ∞): its height
   * over the frame's height for a subject the frame holds vertically, or its
   * width over the frame's width for one whose width placed the camera. The
   * framing solve applies {@link AutoMovieEngineFramingHeightFraction} to both
   * axes, so the axis that fills more of its own side states the size
   * delivered, and `measureGrammarShotSize` passes the larger of the two.
   * Nearness is measured on a log scale, so `close` at 0.28 and `medium` at
   * 0.62 are separated where their ratio is even; an exact tie keeps the
   * framing listed first, wider before closer. Throws when the occupancy is not
   * positive.
   */
  export function classifyGrammarShotSize(
    frameOccupancy: number,
  ): IAutoMovieCameraIntent["framing"] {
    if (frameOccupancy <= 0) throw new Error("frameOccupancy must be positive.");
    const logVisibleSubjects: number = -Math.log(frameOccupancy);
    function distance(fraction: number): number {
      return Math.abs(logVisibleSubjects - Math.log(fraction));
    }
    let best: IAutoMovieCameraIntent["framing"] | null = null;
    let bestDistance: number = Infinity;
    for (const framing of Object.keys(
      AutoMovieEngineFramingHeightFraction,
    ) as IAutoMovieCameraIntent["framing"][]) {
      const candidate: number = distance(
        AutoMovieEngineFramingHeightFraction[framing],
      );
      if (candidate < bestDistance) {
        best = framing;
        bestDistance = candidate;
      }
    }
    return best!;
  }

  /** Build the framing reader for one already-gated camera subject. */
  export function createPerformShotSubjectFramer(
    context: AutoMovieEngineFilmTypes.ICreatePerformShotSubjectFramerContext,
    props: IAutoMovieCreatePerformShotSubjectFramer.IProps,
  ): (on: IAutoMovieActionTarget, start?: number) => IAutoMovieFramedSubject {
    const stagedNodes: Map<string, IAutoMovieSceneNode> = new Map(
      context.staged.scene.nodes.map(
        (entry: IAutoMovieSceneNode): [string, IAutoMovieSceneNode] => [
          entry.id,
          entry,
        ],
      ),
    );
    const drivenNodes: string[] = [];
    for (const clip of props.objectMotions)
      for (const track of clip.tracks)
        if (track.channel.kind === "node" && track.channel.path === "translation")
          drivenNodes.push(track.channel.node);
    const objects: AutoMovieEngineSequence.ISampleClipSequence | undefined =
      drivenNodes.length === 0
        ? undefined
        : AutoMovieEngineSequence.prepareSampleClipSequence(props.objectMotions);
    /*
     * Prepare a node's model-space extent, with a rig fallback when the model has
     * no measured extent.
     */
    function nodeExtent(
      node: string,
      modelExtents?: Map<IAutoMovieModel, IAutoMovieSubjectBox | null>,
    ): IAutoMovieSubjectBox {
      const staffed: IAutoMovieSceneNode | undefined = stagedNodes.get(node);
      const model: IAutoMovieModel | undefined =
        staffed === undefined
          ? undefined
          : (props.models ?? []).find(
              (entry: IAutoMovieModel): boolean => entry.id === staffed.model,
            );
      let extent: IAutoMovieSubjectBox | null = null;
      if (model !== undefined) {
        const prepared: IAutoMovieSubjectBox | null | undefined =
          modelExtents?.get(model);
        if (prepared !== undefined) extent = prepared;
        else {
          extent = computeModelRestExtent(model);
          modelExtents?.set(model, extent);
        }
      }
      const rig: IAutoMovieSkeleton | null =
        extent === null ? context.skeleton(node) : null;
      return nodeSubjectExtent(
        extent,
        rig === null ? null : computeRestHeight(rig),
      );
    }
    /*
     * The staged rotation and scale of a node, at a supplied translation.
     */
    function placement(
      node: string | null,
      translation: IAutoMovieVector3,
    ): IAutoMovieTransform {
      const staffed: IAutoMovieSceneNode | undefined =
        node === null ? undefined : stagedNodes.get(node);
      return {
        translation,
        rotation: staffed?.transform.rotation ?? { x: 0, y: 0, z: 0, w: 1 },
        scale: staffed?.transform.scale ?? { x: 1, y: 1, z: 1 },
      };
    }
    return (
      on: IAutoMovieActionTarget,
      start: number = 0,
    ): IAutoMovieFramedSubject => {
      if (on.kind === "group") {
        const nodes: IGroupNodeFraming[] = [];
        // Group instances share rest geometry. Placements and rig fallbacks
        // are still evaluated for each node.
        const modelExtents:
          | Map<IAutoMovieModel, IAutoMovieSubjectBox | null>
          | undefined = on.nodes.length > 1 ? new Map() : undefined;
        let actorDriven: boolean = false;
        for (const node of on.nodes) {
          const point: IAutoMovieVector3 | undefined =
            context.nodePositions.get(node);
          if (point === undefined) continue;
          const at: ((seconds: number) => IAutoMovieVector3) | null =
            actorMovementOf(props, node, point);
          actorDriven ||= at !== null;
          nodes.push({
            node,
            extent: nodeExtent(node, modelExtents),
            at: at ?? (() => point),
          });
        }
        const movingNodes: boolean = on.nodes.some((node: string): boolean =>
          drivenNodes.includes(node),
        );
        const formationBoxes: ((t: number) => IAutoMovieSubjectBox)[] = [];
        for (const id of on.formations ?? []) {
          const formation: IAutoMovieCompiledFormation | undefined =
            context.formationById.get(id);
          if (formation === undefined) continue;
          const box = prepareFormationSubjectBox(
            formation,
            formationMemberExtent(formation, props.models),
          );
          const motion = AutoMovieEnginePopulationFormation.prepareSampleFormationMotion(
            props.formationMotions,
            id,
          );
          formationBoxes.push((t): IAutoMovieSubjectBox =>
            box(motion(Math.max(0, t))),
          );
        }
        /*
         * Evaluate all group boxes on one freshly sampled shot instant.
         */
        const bakedOf: (
          | ((
              sampled: readonly (IAutoMovieSampledChannel | undefined)[],
            ) => IAutoMovieTransform | null)
          | undefined
        )[] = nodes.map(({ node }: IGroupNodeFraming) =>
          objects !== undefined && drivenNodes.includes(node)
            ? prepareBakedTransform(objects.keys, node)
            : undefined,
        );
        function groupBox(seconds: number): IAutoMovieSubjectBox | null {
          const channels:
            | readonly (IAutoMovieSampledChannel | undefined)[]
            | undefined = movingNodes ? objects!.sample(seconds) : undefined;
          return unionSubjectBoxes([
            ...nodes.map(
              (
                { extent, at }: IGroupNodeFraming,
                place: number,
              ): IAutoMovieSubjectBox =>
                nodeSubjectBox(
                  (channels !== undefined && bakedOf[place] !== undefined
                    ? bakedOf[place]!(channels)
                    : null) ?? placement(nodes[place]!.node, at(seconds)),
                  extent,
                ),
            ),
            ...formationBoxes.map((box): IAutoMovieSubjectBox => box(seconds)),
          ]);
        }
        const opening: IAutoMovieSubjectBox | null = groupBox(start);
        // Resolution depends on staged identities, which stay fixed across samples.
        if (opening !== null) {
          const framed: IAutoMovieFramedBox = framedBoxOf(opening);
          const moving: boolean =
            actorDriven ||
            movingNodes ||
            (on.formations ?? []).some((id: string): boolean =>
              props.formationMotions.some(
                (cue: IAutoMovieFormationMotion): boolean => cue.formation === id,
              ),
            );
          return {
            base: framed.base,
            height:
              framed.height >= AutoMovieEngineMinMeasuredSubjectHeight
                ? framed.height
                : AutoMovieEngineDefaultSubjectHeight,
            radius: framed.radius,
            at: moving
              ? (seconds: number): IAutoMovieVector3 =>
                  framedBoxOf(groupBox(seconds)!).base
              : null,
          };
        }
      }
      const point: IAutoMovieVector3 = resolvedPerformShotPoint(context, on);
      const node: string | null = on.kind === "node" ? on.node : null;
      const extent: IAutoMovieSubjectBox =
        node === null ? nodeSubjectExtent(null, null) : nodeExtent(node);
      const actorAt: ((seconds: number) => IAutoMovieVector3) | null =
        node === null ? null : actorMovementOf(props, node, point);
      if (node !== null && drivenNodes.includes(node)) {
        const driven: string = node;
        const bakedAt: ReturnType<typeof prepareBakedTransform> =
          prepareBakedTransform(objects!.keys, driven);
        function frameAt(seconds: number): IAutoMovieFramedBox {
          return framedBoxOf(
            nodeSubjectBox(
              bakedAt(objects!.sample(seconds)) ??
                placement(driven, actorAt?.(seconds) ?? point),
              extent,
            ),
          );
        }
        return {
          ...frameAt(start),
          at: (seconds: number): IAutoMovieVector3 => frameAt(seconds).base,
        };
      }
      const framed: IAutoMovieFramedBox = framedBoxOf(
        nodeSubjectBox(placement(node, point), extent),
      );
      const shift: IAutoMovieVector3 = {
        x: framed.base.x - point.x,
        y: framed.base.y - point.y,
        z: framed.base.z - point.z,
      };
      const targetAt: IAutoMovieEnginePerformShotGateContext["targetAt"] =
        context.targetAt;
      const animated: ((seconds: number) => IAutoMovieVector3) | null =
        on.kind === "bone" && targetAt !== undefined
          ? (seconds: number): IAutoMovieVector3 => targetAt(on, seconds) ?? point
          : actorAt;
      const at: ((seconds: number) => IAutoMovieVector3) | null =
        animated === null
          ? null
          : (seconds: number): IAutoMovieVector3 => {
              const value: IAutoMovieVector3 = animated(seconds);
              return {
                x: value.x + shift.x,
                y: value.y + shift.y,
                z: value.z + shift.z,
              };
            };
      return {
        base: at?.(start) ?? framed.base,
        height: framed.height,
        radius: framed.radius,
        at,
      };
    };
  }
}
