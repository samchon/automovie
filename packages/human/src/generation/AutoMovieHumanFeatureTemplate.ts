import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanFeatureTemplateAt } from "../internal/body-surface/feature-template/humanFeatureTemplateAt";
import { humanFeatureTemplateBetween } from "../internal/body-surface/feature-template/humanFeatureTemplateBetween";
import { humanFeatureTemplateCurve } from "../internal/body-surface/feature-template/humanFeatureTemplateCurve";
import { humanFeatureTemplateDirection } from "../internal/body-surface/feature-template/humanFeatureTemplateDirection";
import { humanFeatureTemplateHeight } from "../internal/body-surface/feature-template/humanFeatureTemplateHeight";
import { humanFeatureTemplatePlace } from "../internal/body-surface/feature-template/humanFeatureTemplatePlace";
import { humanFeatureTemplateRead } from "../internal/body-surface/feature-template/humanFeatureTemplateRead";
import { humanFeatureTemplateUnion } from "../internal/body-surface/feature-template/humanFeatureTemplateUnion";

/**
 * A surface feature with its own centre as a template in its bone's frame: a bone end, a tendon, a pad, a plate's bed.
 *
 * A feature that has its own centre (an olecranon, a patella, a malleolus, an extensor tendon, a thenar pad, a navel, a nail's bed) is
 * not a patch of heights on one person's chart. It is a small form placed on a segment: a centre and two directions in that segment's
 * frame, an extent along and across, an outline, and a height over its footprint. Stated so, it rides its bone when a joint turns and
 * it follows a person by what makes it:
 *
 * - `bone`: the skeleton shows through the skin. Its place and extent follow the segment's length and bony breadth; tissue leaves its
 *   height.
 * - `tendon`: a cord between two bones. As `bone`.
 * - `pad`: soft tissue. Its place and extent follow the skeleton; its height follows the tissue's ratio.
 *
 * The footprint is the superellipse `|x / a|^n + |y / b|^n = 1` of the two half extents: `n = 2`, the default, is an ellipse, and a
 * larger `n` squares it toward the rectangle of the extents (a nail's bed, a tendon's strip). The footprint's radius `r` is
 * `(|x / a|^n + |y / b|^n)^(1 / n)`, 1 on the edge.
 *
 * The height over the footprint is the centre's height times a profile of `r`:
 *
 * - a bump, `(1 - r^2)^3`, the default: it and its first two derivatives vanish on the edge;
 * - a plateau with a ramp (`flat`): 1 while `r` is under `flat`, then down to nothing at the edge by the quintic smoothstep, whose
 *   first two derivatives vanish at both of its ends.
 *
 * Either way a relief window that holds the footprint meets the wall with no crease (3d-modeling's lofting, on a relief's window and
 * its C2 ramp). A squared footprint takes a plateau: at its centre `r^2` bends unevenly unless `n` is 2, and a plateau is flat there.
 *
 * Four widenings serve features whose centre is a line (face-one-shot.md, "Templates: one record, widened"): a centre line that is a
 * curve through landmarks, a ridge (`through`), whose height is the profile of its distance from the line times a share along it
 * that is whole except within its half width of each end, so a ridge reads the same height across it wherever along it; two half
 * widths, one to each side of the centre line (`sides`); an end that branches from another template's line (`joins`), unioned by the
 * cubic smooth maximum (`union`); and a height that stands along the host wall's own normal (`stands`).
 */
export namespace AutoMovieHumanFeatureTemplate {
  /** The feature's half extents along and across, mm. */
  export interface IExtent {
    /** Half extent along the feature's centre line, mm. */
    along: number;

    /** Half extent across the centre line, mm. */
    across: number;
  }

  /** What makes a feature, which decides what moves its height. */
  export type Class = "bone" | "tendon" | "pad";

  /** One feature in its segment's frame. */
  export interface ITemplate {
    /** The feature's name. */
    name: string;

    /** What makes it. */
    class: Class;

    /** The segment whose frame it is placed in. */
    segment: string;

    /** Its centre in that frame, mm. */
    centre: AutoMovieVector3Tuple;

    /** The unit direction of its long extent in that frame. */
    along: AutoMovieVector3Tuple;

    /** The unit direction of its short extent in that frame, square to `along`. */
    across: AutoMovieVector3Tuple;

    /** Its half extents along and across, mm. */
    extent: IExtent;

    /** Its height at the centre, mm: positive a mound, negative a hollow. */
    height: number;

    /** The footprint's superellipse exponent, at least 2; absent, 2, an ellipse. A value over 2 needs `flat`. */
    squareness?: number;

    /** The share of the footprint's radius, in [0, 1), over which the height is whole before its ramp; absent, the bump. */
    flat?: number;

    /**
     * A centre line that is a curve: three or more landmarks in the segment's frame, joined by the natural C2 cubic through them by
     * chord length (`line`). The feature is then a ridge: its footprint is read by arc length along that line and signed distance
     * from it, `extent.along` is half the line's arc length, `centre` and `along` are the line's middle and its tangent there
     * (`curve`). Absent, the centre line is the straight segment through `centre` along `along`.
     */
    through?: AutoMovieVector3Tuple[];

    /**
     * The half widths toward `across` and away from it, mm, in place of one `extent.across` (which then equals the first). Unequal
     * sides take a plateau (`flat`): the bump's bend across the centre line is `-6 h / b^2`, so two half widths would crease the
     * skin along the centre line, where the plateau's ramp is flat to second order on both sides.
     */
    sides?: [number, number];

    /** A ridge's end that lies on another template's centre line (`IJoin`). */
    joins?: IJoin;

    /**
     * The direction the height stands along: `"frame"`, the footprint's normal `along x across` (absent, the same); `"host"`, the
     * host wall's own normal at each point of the footprint, which the reader supplies (`direction`). A ridge long against its wall's
     * radius needs the latter: on a round wall the frame's normal grazes the wall away from the footprint's middle.
     */
    stands?: "frame" | "host";

    /**
     * A ridge's height and half widths that change along its line: one entry a landmark of `through`, read between them by the natural
     * cubic in the landmarks' arc length, so the ridge stays C2 along it. `height` then holds the sign and the largest size, and
     * `extent.across` the largest half width.
     */
    varying?: IVarying;
  }

  /** A ridge's sizes at each of its landmarks (`ITemplate.varying`). */
  export interface IVarying {
    /** The height at each landmark, mm, all of the sign of `height`. */
    heights: number[];

    /** The half widths toward `across` and away from it at each landmark, mm. */
    sides: [number, number][];
  }

  /**
   * A ridge's end that lies on another template's centre line: a branch, as the crura leave the antihelix. That end has no ramp of
   * its own before the junction: the ridge holds its height up to it and ramps out past it over its own half width, inside the
   * other template's footprint, and where the two overlap `union` takes their cubic smooth maximum.
   */
  export interface IJoin {
    /** The name of the template whose centre line the end lies on. */
    template: string;

    /** Which end: `"start"`, the first landmark's, or `"end"`, the last's. */
    end: "start" | "end";

    /**
     * The smooth maximum's width `k`, mm (`union`): two fields within `k` of each other blend, farther apart the larger is kept
     * exactly. Where the two are equal the union stands `k / 6` above them: two equal ridges meet at `h + k / 6`, not `2 h`.
     */
    blend: number;
  }

  /** A point's place in a template's footprint: along its centre line from the middle, and across it, mm. */
  export interface IReading {
    /** Along the centre line from its middle: the projection on `along`, or on a curved line the arc length from its middle. */
    x: number;

    /** Across: the signed distance from the centre line toward `across`, square to the line and to the height's direction. */
    y: number;
  }

  /** How a person differs from the template's person at the feature's segment. */
  export interface IChange {
    /** The segment's length ratio along the feature's `along`. */
    along: number;

    /** The skeleton's breadth ratio along the feature's `across`. */
    across: number;

    /** The tissue's ratio there. */
    tissue: number;
  }

  /** A template placed in the figure's frame. */
  export interface IPlaced {
    /** The centre, mm. */
    centre: AutoMovieVector3Tuple;

    /** The unit direction of the long extent. */
    along: AutoMovieVector3Tuple;

    /** The unit direction of the short extent. */
    across: AutoMovieVector3Tuple;

    /** The unit direction the height stands along, `along x across`. */
    normal: AutoMovieVector3Tuple;
  }

  /** What a feature between two landmarks is given besides them. */
  export interface ISpan {
    /** The feature's name. */
    name: string;

    /** What makes it. */
    class: Class;

    /** The segment whose frame the landmarks are given in. */
    segment: string;

    /** The direction out of the skin near the feature, in that frame; it need not be unit nor square to the span. */
    outward: AutoMovieVector3Tuple;

    /** The feature's half width across the span, mm. */
    half: number;

    /** Its height at the centre, mm. */
    height: number;

    /** The footprint's exponent and the plateau's share, as `ITemplate` takes them. */
    squareness?: number;

    /** As `ITemplate.flat`. */
    flat?: number;
  }

  /**
   * A feature that runs between two landmarks of one segment: a tendon, a clavicle, a muscle's ridge, a furrow.
   *
   * @param from The landmark it starts at, in the segment's frame, mm.
   * @param to The landmark it ends at.
   * @param span Its name, class, segment, the outward direction there, its half width and its height.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The feature's long direction is the line of its two landmarks, its centre their midpoint and its half length half their distance; its short direction is square to that line and to the outward direction, so its footprint lies on the skin's side of the bone. Premise: the outward direction is not along the span.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One midpoint, one unit vector and one cross product.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No feature is named in the law; coincident landmarks and an outward direction along the span are refused.
   * @evidence contracts/development/common.md#meaningful-documentation States the frame, the units and what each number of the result is taken from.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
   * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
   */
  export function between(from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple, span: ISpan): ITemplate {
    return humanFeatureTemplateBetween(from, to, span);
  }

  /**
   * The template at a person: its place and extent by the skeleton's ratios, its height by its class.
   *
   * @param template The feature at the person it was stated on.
   * @param change The person's ratios at its segment.
   *
   * @evidence contracts/development/implementation.md#principled-implementation A feature fixed on a bone moves and stretches with the bone (its centre's components along its two directions take the two skeleton ratios, the third is kept); a bone's or a tendon's prominence is not tissue, so only a pad's height takes the tissue's ratio. The outline's exponent and the plateau's share are shape and are kept.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One branch on the class.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No feature is named in the law; nonpositive ratios and a template `admit` refuses are refused.
   * @evidence contracts/development/common.md#meaningful-documentation States what each ratio acts on.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
   * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
   */
  export function at(template: ITemplate, change: IChange): ITemplate {
    return humanFeatureTemplateAt(template, change);
  }

  /**
   * The template in the figure's frame, on its segment's frame at whatever pose that frame holds.
   *
   * @param template The feature.
   * @param frame Its segment's frame in the figure's frame.
   *
   * @evidence contracts/development/implementation.md#principled-implementation A point and two directions stated in a frame are carried by that frame's rigid map, so the feature keeps its place on the bone at every pose.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure Three frame maps and one cross product.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Nothing is read from a skin or a chart.
   * @evidence contracts/development/common.md#meaningful-documentation States the frame and what the normal is.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
   * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
   */
  export function place(template: ITemplate, frame: IAutoMovieHumanSegmentFrame): IPlaced {
    return humanFeatureTemplatePlace(template, frame);
  }

  /**
   * The template's height over its footprint at a point of the footprint's plane, mm.
   *
   * @param template The feature.
   * @param x The distance from the centre along `along`, mm.
   * @param y The distance from the centre along `across`, mm.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The footprint's radius is the superellipse's, `(|x / a|^n + |y / b|^n)^(1 / n)`. The bump `h (1 - r^2)^3` is the lowest power of `1 - r^2` whose value, slope and bend vanish on the edge; the plateau's ramp is `1 - (10 t^3 - 15 t^4 + 6 t^5)` in `t = (r - flat) / (1 - flat)`, flat to second order at both ends. So either profile meets its wall C2.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One radius and one of two profiles, zero outside the footprint.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No clamp inside the footprint; a template `admit` refuses is refused.
   * @evidence contracts/development/common.md#meaningful-documentation States the units, the two profiles and the edge's continuity.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure reading coordinates no shared work.
   * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Owns nothing.
   */
  export function height(template: ITemplate, x: number, y: number): number {
    return humanFeatureTemplateHeight(template, x, y);
  }

  /**
   * A ridge's template from its landmarks: the centre line through them (`ITemplate.through`), its middle by arc length as the
   * centre, the line's tangent there as `along`, and `across` square to it and to the outward direction.
   *
   * @param through Three or more landmarks in the segment's frame, mm, in order along the ridge.
   * @param span Its name, class, segment, the outward direction, its half width and its height.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The centre line is the natural C2 cubic through the landmarks by chord length (`line`); every other number of the record is read on that line, so the record and its line cannot disagree.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One line, one middle, one cross product.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Fewer than three landmarks, coincident neighbours and an outward direction along the line's middle are refused.
   * @evidence contracts/development/common.md#meaningful-documentation States the frame, the units and what each number of the result is read from.
   * @evidence contracts/development/implementation.md#efficient-algorithms One spline per coordinate and one arc-length quadrature per interval.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
   * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
   */
  export function curve(through: readonly AutoMovieVector3Tuple[], span: ISpan): ITemplate {
    return humanFeatureTemplateCurve(through, span);
  }

  /**
   * Where a point of the segment's frame stands in a template's footprint. On a straight template, its offsets from the centre along
   * `along` and `across`. On a ridge, the arc length from the centre line's middle to the line's point nearest it, and its signed
   * distance from that point along the line's own `across` there, `unit(n x T)`, `T` the line's tangent and `n` the height's direction
   * (`direction`).
   *
   * @param template The feature.
   * @param p The point in the segment's frame, mm.
   * @param normal The host wall's unit normal at `p`, which a template standing on its host (`stands: "host"`) needs; otherwise unread.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The nearest point of the line is the root of `(C(u) - p) . C'(u)` by Newton's method from the nearest of the line's dense samples, so the distance is measured square to the line.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One branch on the template's kind.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A host-standing template read without a normal is refused, as is a direction along the line's tangent.
   * @evidence contracts/development/common.md#meaningful-documentation States the two readings and the frame.
   * @evidence contracts/development/implementation.md#efficient-algorithms One pass over the line's samples and a few Newton steps.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure reading coordinates no shared work.
   * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Owns nothing.
   */
  export function read(template: ITemplate, p: AutoMovieVector3Tuple, normal?: AutoMovieVector3Tuple): IReading {
    return humanFeatureTemplateRead(template, p, normal);
  }

  /**
   * The unit direction a template's height stands along at a point: the footprint's normal `along x across`, or for a template
   * standing on its host (`stands: "host"`) the host wall's normal given there.
   *
   * @param template The feature.
   * @param normal The host wall's normal at the point; needed only by a host-standing template.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The two meanings of `stands`, unit length.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One branch.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A host-standing template without a nonzero normal is refused; nothing substitutes the frame's.
   * @evidence contracts/development/common.md#meaningful-documentation States which direction each choice gives.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure reading coordinates no shared work.
   * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Owns nothing.
   */
  export function direction(template: ITemplate, normal?: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return humanFeatureTemplateDirection(template, normal);
  }

  /**
   * The height of several templates at one point of their segment's frame. A ridge that joins another (`IJoin`) is blended onto the
   * field so far by the cubic smooth maximum of width `k = blend`, `max(a, b) + (k - |a - b|)^3 / (6 k^2)` where `|a - b| < k`, C2
   * in both; its share is weighed by the quintic smoothstep of its own height over `k`, so outside its footprint the field is exactly
   * what it was, and where both stand `k` or more it is the smooth maximum itself: equal heights `h` meet at `h + k / 6`, not `2 h`.
   * Every other template adds. A branch is blended after the template it joins and after every template listed before it.
   *
   * @param templates The features, each branch after the template it joins.
   * @param p The point in the segment's frame, mm.
   * @param normal The host wall's unit normal at `p`, for host-standing templates.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The cubic smooth maximum is the C2 union the head's bodies are joined by (generalization.md, Neck and head), and the smoothstep weight is C2 and zero at a zero height, so the union is C2 and exact outside every branch.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One sum and one blend per branch, in the given order.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A branch whose template is not listed before it, or that joins a template of the other sign, is refused; nothing is summed where a junction is declared.
   * @evidence contracts/development/common.md#meaningful-documentation States the union's formula, its overshoot `k / 6` and its order.
   * @evidence contracts/development/implementation.md#efficient-algorithms One reading per template.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure reading coordinates no shared work.
   * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Owns nothing.
   */
  export function union(templates: readonly ITemplate[], p: AutoMovieVector3Tuple, normal?: AutoMovieVector3Tuple): number {
    return humanFeatureTemplateUnion(templates, p, normal);
  }
}
