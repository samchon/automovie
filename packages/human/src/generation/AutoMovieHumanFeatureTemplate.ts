import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { AutoMovieHumanSegmentFrame } from "./AutoMovieHumanSegmentFrame";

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
    along: number;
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
    const line: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
      to,
      from,
    );
    const length: number = Math.hypot(line[0], line[1], line[2]);
    if (length <= 0) throw new Error("feature template: the landmarks of " + span.name + " coincide");
    const along: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.scale(
      line,
      1 / length,
    );
    const side: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.cross(
      span.outward,
      along,
    );
    const breadth: number = Math.hypot(side[0], side[1], side[2]);
    if (breadth <= 1e-9 * Math.hypot(span.outward[0], span.outward[1], span.outward[2])) throw new Error("feature template: the outward direction of " + span.name + " runs along its span");
    const template: ITemplate = {
      name: span.name,
      class: span.class,
      segment: span.segment,
      centre: AutoMovieHumanSegmentFrame.mid(from, to),
      along,
      across: AutoMovieHumanSegmentFrame.scale(side, 1 / breadth),
      extent: { along: length / 2, across: span.half },
      height: span.height,
      ...(span.squareness === undefined ? {} : { squareness: span.squareness }),
      ...(span.flat === undefined ? {} : { flat: span.flat }),
    };
    admit(template);
    return template;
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
    for (const ratio of [change.along, change.across, change.tissue]) if (ratio <= 0) throw new Error("feature template: every ratio must be positive");
    admit(template);
    const { along, across }: ITemplate = template;
    const [a, b]: [number, number] = [
      AutoMovieHumanSegmentFrame.dot(template.centre, along),
      AutoMovieHumanSegmentFrame.dot(template.centre, across),
    ];
    const centre: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.add(
      template.centre,
      AutoMovieHumanSegmentFrame.add(
        AutoMovieHumanSegmentFrame.scale(along, (change.along - 1) * a),
        AutoMovieHumanSegmentFrame.scale(across, (change.across - 1) * b),
      ),
    );
    return {
      ...template,
      centre,
      extent: {
        along: template.extent.along * change.along,
        across: template.extent.across * change.across,
      },
      height: template.class === "pad"
        ? template.height * change.tissue
        : template.height,
    };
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
    const along: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.toWorldDirection(
      frame,
      template.along,
    );
    const across: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.toWorldDirection(
      frame,
      template.across,
    );
    return {
      centre: AutoMovieHumanSegmentFrame.toWorld(frame, template.centre),
      along,
      across,
      normal: AutoMovieHumanSegmentFrame.cross(along, across),
    };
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
    admit(template);
    if (template.through !== undefined && template.varying !== undefined) {
      const sizes: ISizes = sized(template, x);
      return sizes.height * profile(template, Math.abs(y) / (y >= 0 ? sizes.sides[0] : sizes.sides[1])) * reach(template, x);
    }
    const b: number = half(template, y);
    if (template.through !== undefined) return template.height * profile(template, Math.abs(y) / b) * reach(template, x);
    const n: number = template.squareness ?? 2;
    const r: number = (Math.abs(x / template.extent.along) ** n + Math.abs(y / b) ** n) ** (1 / n);
    return template.height * profile(template, r);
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
    const centre: ILine = line(through);
    const middle: number = centre.at(centre.length / 2);
    const along: AutoMovieVector3Tuple = unit(centre.tangent(middle));
    const side: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.cross(
      span.outward,
      along,
    );
    const breadth: number = Math.hypot(side[0], side[1], side[2]);
    if (breadth <= 1e-9 * Math.hypot(span.outward[0], span.outward[1], span.outward[2])) throw new Error("feature template: the outward direction of " + span.name + " runs along its centre line");
    const template: ITemplate = {
      name: span.name,
      class: span.class,
      segment: span.segment,
      centre: centre.point(middle),
      along,
      across: AutoMovieHumanSegmentFrame.scale(side, 1 / breadth),
      extent: { along: centre.length / 2, across: span.half },
      height: span.height,
      ...(span.squareness === undefined ? {} : { squareness: span.squareness }),
      ...(span.flat === undefined ? {} : { flat: span.flat }),
      through: through.map(
        (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [p[0], p[1], p[2]],
      ),
    };
    admit(template);
    return template;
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
    admit(template);
    const n: AutoMovieVector3Tuple = direction(template, normal);
    if (template.through === undefined) {
      const d: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
        p,
        template.centre,
      );
      return {
        x: AutoMovieHumanSegmentFrame.dot(d, template.along),
        y: AutoMovieHumanSegmentFrame.dot(d, template.across),
      };
    }
    const centre: ILine = line(template.through);
    const u: number = centre.nearest(p);
    const tangent: AutoMovieVector3Tuple = centre.tangent(u);
    const across: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.cross(
      n,
      tangent,
    );
    const length: number = Math.hypot(across[0], across[1], across[2]);
    if (!(length > 0)) throw new Error("feature template: the height of " + template.name + " stands along its centre line");
    const offset: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
      p,
      centre.point(u),
    );
    // Past an end the line runs on along its end tangent, so a point beyond it reads past `x = +-a` and meets the end's ramp.
    const past: number = u <= 0 || u >= centre.end
      ? AutoMovieHumanSegmentFrame.dot(offset, unit(tangent))
      : 0;
    return {
      x: centre.arc(u) - centre.length / 2 + past,
      y: AutoMovieHumanSegmentFrame.dot(
        offset,
        AutoMovieHumanSegmentFrame.scale(across, 1 / length),
      ),
    };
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
    if (template.stands !== "host") return unit(AutoMovieHumanSegmentFrame.cross(template.along, template.across));
    if (normal === undefined || !(Math.hypot(normal[0], normal[1], normal[2]) > 0))
      throw new Error("feature template: " + template.name + " stands on its host and needs the host's normal");
    return unit(normal);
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
    let field: number = 0;
    templates.forEach((template: ITemplate, i: number): void => {
      const reading: IReading = read(template, p, normal);
      const h: number = height(template, reading.x, reading.y);
      if (template.joins === undefined) {
        field += h;
        return;
      }
      const joined: ITemplate | undefined = templates.slice(0, i).find(
        (other: ITemplate): boolean => other.name === template.joins!.template,
      );
      if (joined === undefined) throw new Error("feature template: " + template.name + " joins " + template.joins.template + ", which is not listed before it");
      if (Math.sign(joined.height) !== Math.sign(template.height)) throw new Error("feature template: " + template.name + " and the template it joins stand to opposite sides");
      const sign: number = Math.sign(template.height);
      const k: number = template.joins.blend;
      field += sign * above(sign * (h - field), k) * smoothstep((sign * h) / k);
    });
    return field;
  }

  /*
   * A centre line: the natural C2 cubic through landmarks by chord length, each coordinate its own spline of the cumulative chord.
   */
  interface ILine {
    /** The landmarks' parameters, their cumulative chord, mm. */
    knots: number[];

    /** The parameter's end, the landmarks' total chord, mm. */
    end: number;

    /** The line's arc length, mm. */
    length: number;

    point(u: number): AutoMovieVector3Tuple;

    tangent(u: number): AutoMovieVector3Tuple;

    /** The arc length from the start to `u`. */
    arc(u: number): number;

    /** The parameter at arc length `s`. */
    at(s: number): number;

    /** The parameter of the line's point nearest `p`. */
    nearest(p: AutoMovieVector3Tuple): number;
  }

  /*
   * The line through the landmarks. Its arc length is read by eight-point Gauss-Legendre quadrature per interval (exact for the
   * speed's polynomial approximation to far below a micrometre on a feature's scale), and inverted by bisection.
   */
  function line(through: readonly AutoMovieVector3Tuple[]): ILine {
    if (through.length < 3) throw new Error("feature template: a curved centre line needs three or more landmarks");
    const knots: number[] = [0];
    for (let i: number = 1; i < through.length; ++i) {
      const step: number = Math.hypot(
        ...AutoMovieHumanSegmentFrame.sub(through[i]!, through[i - 1]!),
      );
      if (!(step > 0)) throw new Error("feature template: two neighbouring landmarks of a centre line coincide");
      knots.push(knots[i - 1]! + step);
    }
    const splines = [0, 1, 2].map((c: number) =>
      AutoMovieEngineNaturalSpline.create(
        knots,
        through.map((p: AutoMovieVector3Tuple): number => p[c]!),
      ),
    );
    const end: number = knots.at(-1)!;
    const point = (u: number): AutoMovieVector3Tuple =>
      splines.map((s): number =>
        AutoMovieEngineNaturalSpline.evaluate(s, u),
      ) as AutoMovieVector3Tuple;
    const tangent = (u: number): AutoMovieVector3Tuple =>
      splines.map(
        (s): number => AutoMovieEngineNaturalSpline.derivative(s, u)[0],
      ) as AutoMovieVector3Tuple;
    const bend = (u: number): AutoMovieVector3Tuple =>
      splines.map(
        (s): number => AutoMovieEngineNaturalSpline.derivative(s, u)[1],
      ) as AutoMovieVector3Tuple;
    const speed = (u: number): number => Math.hypot(...tangent(u));
    function between(a: number, b: number): number {
      let sum: number = 0;
      for (let g: number = 0; g < GAUSS_X.length; ++g) sum += GAUSS_W[g]! * speed((a + b) / 2 + ((b - a) / 2) * GAUSS_X[g]!);
      return (sum * (b - a)) / 2;
    }
    function arc(u: number): number {
      let s: number = 0;
      for (let i: number = 1; i < knots.length; ++i) {
        if (u <= knots[i - 1]!) break;
        s += between(knots[i - 1]!, Math.min(u, knots[i]!));
      }
      return s;
    }
    const length: number = arc(end);
    function at(s: number): number {
      let [low, high]: number[] = [0, end];
      for (let i: number = 0; i < 80; ++i) {
        const middle: number = (low! + high!) / 2;
        if (arc(middle) < s) low = middle;
        else high = middle;
      }
      return (low! + high!) / 2;
    }
    function nearest(p: AutoMovieVector3Tuple): number {
      const samples: number = 64 * (knots.length - 1);
      let u: number = 0;
      let least: number = Infinity;
      for (let i: number = 0; i <= samples; ++i) {
        const v: number = (end * i) / samples;
        const d: number = Math.hypot(
          ...AutoMovieHumanSegmentFrame.sub(point(v), p),
        );
        if (d < least) [least, u] = [d, v];
      }
      for (let i: number = 0; i < 32; ++i) {
        const r: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
          point(u),
          p,
        );
        const t: AutoMovieVector3Tuple = tangent(u);
        const f: number = AutoMovieHumanSegmentFrame.dot(r, t);
        const df: number = AutoMovieHumanSegmentFrame.dot(t, t) + AutoMovieHumanSegmentFrame.dot(r, bend(u));
        if (!(df > 0)) break;
        const next: number = Math.min(end, Math.max(0, u - f / df));
        if (Math.abs(next - u) <= 1e-15 * end) {
          u = next;
          break;
        }
        u = next;
      }
      return u;
    }
    return { knots, end, length, point, tangent, arc, at, nearest };
  }

  /** Eight-point Gauss-Legendre abscissae on [-1, 1]. */
  const GAUSS_X: readonly number[] = [
    -0.9602898564975363, -0.7966664774136267, -0.525532409916329,
    -0.1834346424956498, 0.1834346424956498, 0.525532409916329,
    0.7966664774136267, 0.9602898564975363,
  ];

  /** Their weights. */
  const GAUSS_W: readonly number[] = [
    0.1012285362903763, 0.2223810344533745, 0.3137066458778873,
    0.362683783378362, 0.362683783378362, 0.3137066458778873,
    0.2223810344533745, 0.1012285362903763,
  ];

  /*
   * A varying ridge's sizes at one place of its line.
   */
  interface ISizes {
    /** The height, mm. */
    height: number;

    /** The half widths toward `across` and away from it, mm. */
    sides: [number, number];
  }

  /*
   * A varying ridge's height and half widths at `x` along its line from the middle: the natural cubic through the landmarks' values in
   * their arc length, read at the nearest point of the line (its ends past them).
   */
  function sized(template: ITemplate, x: number): ISizes {
    const centre: ILine = line(template.through!);
    const arcs: number[] = centre.knots.map((u: number): number =>
      centre.arc(u),
    );
    const varying: IVarying = template.varying!;
    function at(values: readonly number[]): number {
      return AutoMovieEngineNaturalSpline.evaluate(
        AutoMovieEngineNaturalSpline.create(arcs, [...values]),
        Math.min(centre.length, Math.max(0, x + centre.length / 2)),
      );
    }
    return {
      height: at(varying.heights),
      sides: [
        at(varying.sides.map((s: [number, number]): number => s[0])),
        at(varying.sides.map((s: [number, number]): number => s[1])),
      ],
    };
  }

  /*
   * The half width on a side of the centre line.
   */
  function half(template: ITemplate, y: number): number {
    return template.sides === undefined
      ? template.extent.across
      : y >= 0
        ? template.sides[0]
        : template.sides[1];
  }

  /*
   * The height's share at footprint radius `r`: the bump `(1 - r^2)^3`, or the plateau to `flat` with its quintic ramp to the edge.
   */
  function profile(template: ITemplate, r: number): number {
    if (r >= 1) return 0;
    if (template.flat === undefined) return (1 - r * r) ** 3;
    if (r <= template.flat) return 1;
    return 1 - smoothstep((r - template.flat) / (1 - template.flat));
  }

  /*
   * A ridge's share along its line: whole to within its half width of each end, then down by the quintic ramp to the end. An end
   * that joins another template holds the whole height up to the end and ramps out past it over the same half width.
   */
  function reach(template: ITemplate, x: number): number {
    const a: number = template.extent.along;
    // A ridge whose sizes vary ramps out over its own end's wider side, so a deep end is not faded over another place's width.
    const r: number =
      template.varying !== undefined
        ? Math.max(...sized(template, Math.sign(x || 1) * a).sides)
        : Math.max(template.extent.across, ...(template.sides ?? []));
    const joined: number = template.joins === undefined
      ? 0
      : template.joins.end === "end"
        ? 1
        : -1;
    const out: number = Math.abs(x) - (Math.sign(x) === joined ? a : a - r);
    return out <= 0 ? 1 : 1 - smoothstep(out / r);
  }

  /*
   * The quintic smoothstep on [0, 1], clamped: its first two derivatives vanish at both ends.
   */
  function smoothstep(t: number): number {
    const c: number = Math.min(1, Math.max(0, t));
    return c * c * c * (10 - 15 * c + 6 * c * c);
  }

  /*
   * The part of the cubic smooth maximum `max(a, b) + (k - |a - b|)^3 / (6 k^2)` above `a`, as a function of `d = b - a`.
   */
  function above(d: number, k: number): number {
    if (d >= k) return d;
    if (d <= -k) return 0;
    return Math.max(d, 0) + (k - Math.abs(d)) ** 3 / (6 * k * k);
  }

  function unit(v: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return AutoMovieHumanSegmentFrame.scale(
      v,
      1 / Math.hypot(v[0], v[1], v[2]),
    );
  }

  /*
   * Refuse a template whose numbers the laws cannot read.
   */
  function admit(template: ITemplate): void {
    const { along, across }: ITemplate = template;
    if (Math.abs(AutoMovieHumanSegmentFrame.dot(along, along) - 1) > 1e-9 || Math.abs(AutoMovieHumanSegmentFrame.dot(across, across) - 1) > 1e-9 || Math.abs(AutoMovieHumanSegmentFrame.dot(along, across)) > 1e-9)
      throw new Error("feature template: the directions of " + template.name + " must be unit and square");
    if (template.extent.along <= 0 || template.extent.across <= 0) throw new Error("feature template: the extents of " + template.name + " must be positive");
    const n: number = template.squareness ?? 2;
    if (n < 2) throw new Error("feature template: the squareness of " + template.name + " must be at least 2");
    if (template.flat !== undefined && (template.flat < 0 || template.flat >= 1)) throw new Error("feature template: the plateau of " + template.name + " must lie in [0, 1)");
    if (n !== 2 && template.flat === undefined) throw new Error("feature template: the squared footprint of " + template.name + " takes a plateau");
    if (template.sides !== undefined) {
      const [toward, away]: [number, number] = template.sides;
      if (!(toward > 0 && away > 0)) throw new Error("feature template: the sides of " + template.name + " must be positive");
      if (template.extent.across !== toward) throw new Error("feature template: the across extent of " + template.name + " must be its first side");
      if (toward !== away && template.flat === undefined)
        throw new Error("feature template: the unequal sides of " + template.name + " would crease the bump along its centre line; they take a plateau");
    }
    if (template.through !== undefined) {
      const centre: ILine = line(template.through);
      if (Math.abs(template.extent.along - centre.length / 2) > 1e-9 * centre.length)
        throw new Error("feature template: the along extent of " + template.name + " must be half its centre line's arc length");
    }
    if (template.varying !== undefined) {
      const { heights, sides }: IVarying = template.varying;
      const count: number = template.through?.length ?? 0;
      if (count === 0) throw new Error("feature template: only a ridge (a curved centre line) varies along its line");
      if (heights.length !== count || sides.length !== count)
        throw new Error("feature template: " + template.name + " needs one height and one pair of sides a landmark");
      if (heights.some((h: number): boolean => h * template.height < 0))
        throw new Error("feature template: the heights along " + template.name + " stand to one side, the sign of its height");
      if (sides.some(([toward, away]: [number, number]): boolean => !(toward > 0 && away > 0)))
        throw new Error("feature template: the sides along " + template.name + " must be positive");
      if (template.flat === undefined && sides.some(([toward, away]: [number, number]): boolean => toward !== away))
        throw new Error("feature template: the unequal sides along " + template.name + " would crease the bump along its centre line; they take a plateau");
    }
    if (template.joins !== undefined) {
      if (template.through === undefined) throw new Error("feature template: only a ridge (a curved centre line) joins another template");
      if (!(template.joins.blend > 0)) throw new Error("feature template: the blend of " + template.name + "'s junction must be positive");
    }
  }
}
