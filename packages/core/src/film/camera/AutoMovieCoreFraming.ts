import {
  IAutoMovieActionTarget,
  IAutoMovieCameraIntent,
  IAutoMovieCompiledFormation,
  IAutoMovieModel,
  IAutoMovieSkeleton,
  IAutoMovieSubjectBox,
  IAutoMovieTransform,
  IAutoMovieVector3,
  type IAutoMovieComputeModelRestExtent,
  type IAutoMovieComputeModelRestExtentY,
  type IAutoMovieCreatePerformShotSubjectFramer,
  type IAutoMovieFormationMemberExtent,
  type IAutoMovieFormationSubjectBox,
  type IAutoMovieFramedBox,
  type IAutoMovieFramedSubject,
  type IAutoMoviePointSubjectBox,
  type IAutoMovieSampledFormationMotion,
} from "@automovie/interface";

import { modelRestExtent } from "../../internal/model-rest-geometry/modelRestExtent";
import { modelRestExtentY } from "../../internal/model-rest-geometry/modelRestExtentY";
import { skeletonRestHeight } from "../../internal/model-rest-geometry/skeletonRestHeight";
import type { productionRuntimeModelId } from "../../internal/production-model/productionRuntimeModelId";
import { classifyGrammarShotSize as classifyGrammarShotSizeImplementation } from "../../internal/shot-framing/classifyGrammarShotSize";
import { createPerformShotSubjectFramer as createPerformShotSubjectFramerImplementation } from "../../internal/shot-framing/createPerformShotSubjectFramer";
import { formationMemberExtent as formationMemberExtentImplementation } from "../../internal/shot-framing/formationMemberExtent";
import { formationSubjectBox as formationSubjectBoxImplementation } from "../../internal/shot-framing/formationSubjectBox";
import { framedBoxOf as framedBoxOfImplementation } from "../../internal/shot-framing/framedBoxOf";
import { nodeSubjectBox as nodeSubjectBoxImplementation } from "../../internal/shot-framing/nodeSubjectBox";
import { nodeSubjectExtent as nodeSubjectExtentImplementation } from "../../internal/shot-framing/nodeSubjectExtent";
import { pointSubjectBox as pointSubjectBoxImplementation } from "../../internal/shot-framing/pointSubjectBox";
import { prepareFormationSubjectBox as prepareFormationSubjectBoxImplementation } from "../../internal/shot-framing/prepareFormationSubjectBox";
import { unionSubjectBoxes as unionSubjectBoxesImplementation } from "../../internal/shot-framing/unionSubjectBoxes";
import type { AutoMovieCoreDefaultSubjectHeight } from "../composition/AutoMovieCoreDefaultSubjectHeight";
import type { AutoMovieCoreFilmTypes } from "../composition/AutoMovieCoreFilmTypes";
import type { AutoMovieCoreFramingHeightFraction } from "./AutoMovieCoreFramingHeightFraction";
import type { AutoMovieCoreMinMeasuredSubjectHeight } from "../composition/AutoMovieCoreMinMeasuredSubjectHeight";

/** Measure subject boxes and rest extents and frame camera subjects. */
export namespace AutoMovieCoreFraming {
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
    return framedBoxOfImplementation(box);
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
    return nodeSubjectBoxImplementation(placement, extent);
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
   * A height below {@link AutoMovieCoreMinMeasuredSubjectHeight} is replaced
   * by {@link AutoMovieCoreDefaultSubjectHeight}. A measured model keeps its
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
    return nodeSubjectExtentImplementation(extent, rigHeight);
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
    return pointSubjectBoxImplementation(point, extent);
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
    return unionSubjectBoxesImplementation(boxes);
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
   * Falls back to {@link AutoMovieCoreDefaultSubjectHeight} standing on the
   * slot when the group's runtime model is not among `models`, draws nothing,
   * or measures shorter than {@link AutoMovieCoreMinMeasuredSubjectHeight},
   * the same stand-in and threshold a node subject takes.
   */
  export function formationMemberExtent(
    formation: Pick<IAutoMovieCompiledFormation, "model">,
    models: readonly IAutoMovieModel[] | undefined,
  ): IAutoMovieFormationMemberExtent.IResult {
    return formationMemberExtentImplementation(formation, models);
  }

  /**
   * The world-space box, in metres, that one formation's members occupy at a
   * shot-local instant.
   *
   * The unit's designed bounds go through
   * {@link AutoMovieCorePopulationFormation.prepareTransformFormationBounds}
   * under the cue sampled formation motion reports at that instant, so a mass that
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
    return formationSubjectBoxImplementation(props);
  }

  /** Prepare a formation's padded footprint for its sampled motion. */
  export function prepareFormationSubjectBox(
    formation: IAutoMovieCompiledFormation,
    member: IAutoMovieFormationMemberExtent.IResult,
  ): (motion: IAutoMovieSampledFormationMotion) => IAutoMovieSubjectBox {
    return prepareFormationSubjectBoxImplementation(formation, member);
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
   * before placing vertices when the model's skeleton is malformed.
   */
  export function computeModelRestExtent(
    model: IAutoMovieModel,
  ): IAutoMovieComputeModelRestExtent.IResult {
    return modelRestExtent(model);
  }

  /** Read model-space rest height bounds from portable mesh vertices, in metres. */
  export function computeModelRestExtentY(
    model: IAutoMovieModel,
  ): IAutoMovieComputeModelRestExtentY.IResult {
    return modelRestExtentY(model);
  }

  /** Measure the rest-pose model-Y joint span in metres. An empty skeleton spans zero. */
  export function computeRestHeight(skeleton: IAutoMovieSkeleton): number {
    return skeletonRestHeight(skeleton);
  }

  /**
   * The framing a subject's measured frame occupancy reads as: the framing
   * whose {@link AutoMovieCoreFramingHeightFraction} is nearest, by ratio, to
   * how many subject sizes the frame spans.
   *
   * `frameOccupancy` is the subject's share of the frame, in (0, ∞): its height
   * over the frame's height for a subject the frame holds vertically, or its
   * width over the frame's width for one whose width placed the camera. The
   * framing solve applies {@link AutoMovieCoreFramingHeightFraction} to both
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
    return classifyGrammarShotSizeImplementation(frameOccupancy);
  }

  /** Build the framing reader for one already-gated camera subject. */
  export function createPerformShotSubjectFramer(
    context: AutoMovieCoreFilmTypes.ICreatePerformShotSubjectFramerContext,
    props: IAutoMovieCreatePerformShotSubjectFramer.IProps,
  ): (on: IAutoMovieActionTarget, start?: number) => IAutoMovieFramedSubject {
    return createPerformShotSubjectFramerImplementation(context, props);
  }
}
