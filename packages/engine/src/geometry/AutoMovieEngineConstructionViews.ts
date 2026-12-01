import type {
  IAutoMovieConstructionAxis,
  IAutoMovieConstructionFullness,
  IAutoMovieConstructionOutline,
  IAutoMovieConstructionOutlinePair,
  IAutoMovieConstructionParameter,
  IAutoMovieConstructionSource,
  IAutoMovieConstructionView,
  IAutoMovieResult,
  IAutoMovieSolidIntersection,
  IAutoMovieVector3,
  IAutoMovieViewAxis,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieEngineViewAxis } from "./AutoMovieEngineViewAxis";
import { AutoMovieEngineViewOutline } from "./AutoMovieEngineViewOutline";
import { AutoMovieEngineViewParallelAxis } from "./AutoMovieEngineViewParallelAxis";
import { AutoMovieEngineConstruction } from "./AutoMovieEngineConstruction";

/**
 * A construction tree's view part as the view-to-section operator's input
 * (`IAutoMovieViewPart`): declared metres become kernel millimetres once, while
 * an explicit source leaf reads its already evaluated input from this call's
 * context.
 *
 * Lengths (stations, chart coordinates, girths, axis points, steps) are scaled
 * by {@link SCALE}; shares, departures and directions are not.
 */
export namespace AutoMovieEngineConstructionViews {
  /** Millimetres per metre: the kernel's unit over the tree's. */
  export const SCALE: number = 1000;

  /**
   * The operator's part for a view.
   *
   * @param view A declarative metre view or an explicit evaluated-source leaf.
   * @param sources This invocation's immutable source map, containing
   *   millimetre inputs and their actual function owners.
   * @returns The part in millimetres, or the axis/source admission rule it
   *   broke. Outline/order/section admission belongs to ViewLoft, not this
   *   copy.
   */
  export function part(
    view: IAutoMovieConstructionView | IAutoMovieConstructionSource,
    sources?: ReadonlyMap<string, IAutoMovieViewPart>,
  ): IAutoMovieResult<IAutoMovieViewPart> {
    if (view.type === "source") {
      if (view.source.length === 0)
        return {
          success: false,
          reason: "an evaluated source needs a nonempty invocation key",
        };
      const source: IAutoMovieViewPart | undefined = sources?.get(view.source);
      if (source === undefined)
        return {
          success: false,
          reason: `evaluated source ${view.source} is absent from this invocation`,
        };
      if (source === null || source.name !== view.name)
        return {
          success: false,
          reason: `evaluated source ${view.source} does not name ${view.name}`,
        };
      return { success: true, value: source };
    }
    const axis: IAutoMovieResult<IAutoMovieViewAxis.IAxis> = frame(view.axis);
    if (!axis.success) return axis;
    return {
      success: true,
      value: {
        name: view.name,
        axis: axis.value,
        stations: view.stations.map((s: number): number => s * SCALE),
        front: pair(view.front),
        side: pair(view.side),
        fullness: fullness(view.fullness),
        ...(view.pole === "open" ? {} : { pole: view.pole }),
        order: view.order,
        samples: view.samples,
      },
    };
  }

  /**
   * The frame function an axis record names.
   *
   * @param axis The axis, metres.
   * @returns The axis in millimetres, or the admission rule it broke. An
   *   explicitly requested jointed material roll preserves the base
   *   origin/normal plane and scales its two physical stations once while
   *   retaining the caller's signed direction.
   */
  export function frame(
    axis: IAutoMovieConstructionAxis,
  ): IAutoMovieResult<IAutoMovieViewAxis.IAxis> {
    switch (axis.type) {
      case "straight":
        return {
          success: true,
          value: AutoMovieEngineViewAxis.straight(
            point(axis.origin),
            vector(axis.u),
            vector(axis.v),
          ),
        };
      case "level":
        return {
          success: true,
          value:
            axis.origin === null
              ? AutoMovieEngineViewAxis.horizontal()
              : AutoMovieEngineViewAxis.level(
                  knots(axis.origin.x),
                  knots(axis.origin.z),
                ),
        };
      case "curved":
        return {
          success: true,
          value: AutoMovieEngineViewAxis.minimal(
            axis.knots.map(
              (k): IAutoMovieViewAxis.IAxisKnot => ({
                station: k.station * SCALE,
                point: point(k.point),
              }),
            ),
            vector(axis.u),
            axis.step * SCALE,
          ),
        };
      case "jointed": {
        const base: IAutoMovieResult<IAutoMovieViewAxis.IAxis> =
          AutoMovieEngineViewAxis.jointed(
            axis.centres.map(point),
            axis.halves.map((h: number): number => h * SCALE),
            vector(axis.up),
          );
        if (!base.success || axis.roll === undefined) return base;
        return AutoMovieEngineConstruction.rollViewAxis(
          base.value,
          axis.roll.from * SCALE,
          axis.roll.to * SCALE,
          vector(axis.roll.up),
        );
      }
      case "parallel":
        return AutoMovieEngineViewParallelAxis.from(axis);
    }
  }

  /**
   * A join curve's parameter record as the trace's parameter, the angle's
   * centre in millimetres.
   *
   * @param p The parameter, metres.
   * @returns The kernel's parameter.
   */
  export function parameter(
    p: IAutoMovieConstructionParameter,
  ): IAutoMovieSolidIntersection.IParameter {
    switch (p.type) {
      case "phase":
        return { kind: "phase" };
      case "arc":
        return p.rail === "station"
          ? { kind: "arc", lean: true }
          : { kind: "arc" };
      case "angle":
        return {
          kind: "angle",
          centre: point(p.centre),
          normal: vector(p.normal),
          reference: vector(p.reference),
        };
    }
  }

  /**
   * Copy a world point from construction-frame metres to kernel millimetres.
   *
   * @param p World coordinates, metres; finite representable scaled values are
   *   a consumer premise.
   * @returns A new three-component millimetre vector, with nonfinite products
   *   left observable.
   */
  export function point(p: IAutoMovieVector3): [number, number, number] {
    return [p.x * SCALE, p.y * SCALE, p.z * SCALE];
  }

  /**
   * Copy a direction's components without a length-unit conversion.
   *
   * @param p Dimensionless direction in the construction's frame; this copy
   *   does not admit its length or angle.
   * @returns A new tuple with exactly the supplied components, without
   *   normalization.
   */
  export function vector(p: IAutoMovieVector3): [number, number, number] {
    return [p.x, p.y, p.z];
  }

  /*
   * An original length-valued outline in millimetres, with its source parameter
   * preserved.
   *
   * Converts source station, scalar and parameter-endpoint lengths together by
   * the metre-to-millimetre factor through the shared outline owner. Named
   * knots and parameter identity survive without sampling. One linear knot copy
   * and constant parameter conversion produce caller-owned data; the helper
   * retains nothing and coordinates no effectful work.
   */
  function length(
    outline: IAutoMovieConstructionOutline,
  ): IAutoMovieViewPart.IOutline {
    return AutoMovieEngineViewOutline.scale(outline, SCALE, SCALE);
  }

  /*
   * An original dimensionless outline, with only station and parameter-endpoint
   * lengths converted to millimetres.
   *
   * Converts station and source-parameter endpoints once through the same owner
   * as length outlines, preserving dimensionless values with a unit scalar
   * factor. It neither scales a fullness share nor infers a parameter from
   * sections. One linear knot copy and constant parameter conversion produce
   * caller-owned data, with no retained state or effectful work to coordinate.
   */
  function share(
    outline: IAutoMovieConstructionOutline,
  ): IAutoMovieViewPart.IOutline {
    return AutoMovieEngineViewOutline.scale(outline, SCALE, 1);
  }

  /*
   * A scalar path of lengths in millimetres.
   */
  function knots(
    outline: IAutoMovieConstructionOutline,
  ): IAutoMovieViewAxis.IAxisKnot1[] {
    return outline.knots.map(
      (k): IAutoMovieViewAxis.IAxisKnot1 => ({
        station: k.station * SCALE,
        value: k.value * SCALE,
      }),
    );
  }

  /*
   * A view's two edges in millimetres.
   */
  function pair(
    p: IAutoMovieConstructionOutlinePair,
  ): IAutoMovieViewPart.IPair {
    return { positive: length(p.positive), negative: length(p.negative) };
  }

  /*
   * The fullness owner in the operator's records.
   */
  function fullness(
    f: IAutoMovieConstructionFullness,
  ): IAutoMovieViewPart.IFullness {
    function quarters(
      q: [
        IAutoMovieConstructionOutline,
        IAutoMovieConstructionOutline,
        IAutoMovieConstructionOutline,
        IAutoMovieConstructionOutline,
      ],
    ): IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IOutline> {
      return [share(q[0]), share(q[1]), share(q[2]), share(q[3])];
    }
    switch (f.type) {
      case "girth":
        return {
          kind: "girth",
          girth: length(f.girth),
          ...(f.departures === null
            ? {}
            : { departures: quarters(f.departures) }),
        };
      case "shoulder":
        return {
          kind: "shoulder",
          shoulder: share(f.shoulder),
          ...(f.departures === null
            ? {}
            : { departures: quarters(f.departures) }),
        };
      case "top":
        return { kind: "top", shoulders: quarters(f.shoulders) };
    }
  }
}
