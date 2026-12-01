import {
  type IAutoMovieAssemblyJunction,
  type IAutoMovieAssemblyOpeningReveal,
  type IAutoMovieAssemblyReveal,
  type IAutoMovieMatchAssemblyJunction,
  type IAutoMovieResolvedAssembly,
  type IAutoMovieValidateMaterialAssembly,
  type IAutoMovieResolvedLayer,
  type IAutoMovieAssemblyContinuity,
  type IAutoMovieAssemblyBreak,
  type IAutoMovieValidation,
  type IAutoMovieConstraintViolation,
  type IAutoMovieMaterialAssembly,
  type IAutoMovieMaterialLayer,
} from "@automovie/interface";

import { assemblyOpeningReveal } from "./internal/assemblyOpeningReveal";
import { positive } from "../geometry/internal/positive";
import { AutoMovieEngineArchitecture } from "./AutoMovieEngineArchitecture";

/** Public operations for Auto Movie Engine Architecture Assembly. */
export namespace AutoMovieEngineArchitectureAssembly {
  /**
   * Report what a build-up finishes an opening at.
   *
   * An opening is cut at a structural size and used at a finished one. Every
   * layer that continues around the jamb lines both sides of the opening, so
   * the clear width loses twice the wrapping thickness and the clear height the
   * same; the depth each lining reaches is the run of wrapping layers measured
   * inward from that face, and whatever the two linings do not reach is bare
   * jamb.
   *
   * A lining that consumes the opening is refused rather than reported as a
   * negative clear dimension. Testing "not above zero" also refuses a computed
   * `NaN`. The resolved assembly is assumed to carry finite nonnegative
   * thicknesses, including zero-thickness membranes; arbitrary forged
   * negative-infinite layers are outside that premise.
   *
   * Only wrapping layers reachable from a face line the jamb. A layer that
   * claims to wrap from behind one that stops there cannot turn the corner,
   * which is why validation refuses it; measuring the runs rather than the
   * flags means it also cannot narrow an opening here if one ever reaches this
   * function unvalidated. When every layer wraps, the whole build-up is the
   * first face's run and the last face's run is empty.
   *
   * Throws when either structural dimension is not above zero, and when the
   * lining leaves no positive clear width or height.
   */
  export function AssemblyOpeningReveal(
    props: IAutoMovieAssemblyOpeningReveal.IProps,
  ): IAutoMovieAssemblyReveal {
    positive(props.width, "opening width");
    positive(props.height, "opening height");
    const layers: readonly IAutoMovieResolvedLayer[] = props.resolved.layers;
    let lead: number = 0;
    let first: number = 0;
    while (lead < layers.length && layers[lead]!.wrapsOpening) {
      first += layers[lead]!.thickness;
      lead += 1;
    }
    let tail: number = 0;
    while (
      tail < layers.length - lead &&
      layers[layers.length - 1 - tail]!.wrapsOpening
    )
      tail += 1;
    let last: number = 0;
    for (let index: number = layers.length - tail; index < layers.length; ++index)
      last += layers[index]!.thickness;
    const inset: number = first + last;
    const width: number = props.width - 2 * inset;
    const height: number = props.height - 2 * inset;
    if (width <= 0 || height <= 0)
      throw new Error(
        `material assembly "${props.resolved.id}" lines ${inset} m on each side, which leaves no usable opening in ${props.width} x ${props.height} m`,
      );
    return {
      width,
      height,
      inset,
      first,
      last,
      bare: props.resolved.total - first - last,
      layers: [
        ...layers.slice(0, lead),
        ...layers.slice(layers.length - tail),
      ].map((layer: IAutoMovieResolvedLayer): string => layer.id),
    };
  }

  /**
   * Report which construction roles survive a junction between two build-ups.
   *
   * Two walls meeting at a corner are two build-ups on one measuring line, and
   * the question a junction asks is not whether they look alike but whether
   * each role reaches across. A role both sides declare is continuous, and the
   * signed spans say whether it actually lines up or merely exists on both
   * sides: an insulation layer that ends where the next one begins is a thermal
   * bridge, and a barrier that stops at a corner is a leak.
   *
   * Roles are matched as declared: the caller decides what a role name means,
   * and a build-up that spends the same role over several layers has those
   * layers summed and spanned together rather than silently reduced to the
   * first one.
   *
   * Spans are compared as numbers on one measuring line, so both build-ups must
   * have been resolved against the same axis and origin; nothing here checks
   * that, because a resolved assembly's axis is host-local and cannot prove two
   * hosts share a line. `overlap` is negative when the spans are apart, and a
   * role is `aligned` when the gap is no larger than `tolerance`. Continuous
   * roles follow the left side's first-appearance order; broken roles list the
   * left side's first, then the right side's. A negative tolerance throws an
   * `Error`.
   *
   * @param props.left Build-up on one side of the junction, resolved on the
   *   shared line.
   * @param props.right Build-up on the other side, resolved on the same line as
   *   `left`.
   * @param props.tolerance Greatest metre gap between two spans still counted
   *   as aligned.
   * @returns The continuous roles with their spans and overlap, and the roles
   *   only one side carries.
   */
  export function matchAutoMovieAssemblyJunction(
    props: IAutoMovieMatchAssemblyJunction.IProps,
  ): IAutoMovieAssemblyJunction {
    if (props.tolerance < 0) throw new Error("junction tolerance must be >= 0");
    const left: Map<string, IRoleSpan> = rolesOf(props.left);
    const right: Map<string, IRoleSpan> = rolesOf(props.right);
    const continuous: IAutoMovieAssemblyContinuity[] = [];
    const broken: IAutoMovieAssemblyBreak[] = [];
    for (const [role, span] of left) {
      const other: IRoleSpan | undefined = right.get(role);
      if (other === undefined) {
        broken.push({ role, side: "left", thickness: span.thickness });
        continue;
      }
      const overlap: number =
        Math.min(span.max, other.max) - Math.max(span.min, other.min);
      continuous.push({
        role,
        left: { min: span.min, max: span.max },
        right: { min: other.min, max: other.max },
        overlap,
        aligned: overlap >= -props.tolerance,
      });
    }
    for (const [role, span] of right)
      if (!left.has(role))
        broken.push({ role, side: "right", thickness: span.thickness });
    return { continuous, broken };
  }

  /**
   * Place a validated build-up on the host's own signed measuring line.
   *
   * This is the step that makes a build-up a dimension rather than a list. The
   * first layer's outer face starts at
   * {@link IAutoMovieMaterialAssembly.offset}, each layer advances along the
   * stacking axis in the declared sense, and the summed thickness is the
   * overall dimension the host must be drawn at. A caller that sizes a wall
   * from `total` and cuts an opening through it can then ask
   * {@link assemblyOpeningReveal} what the opening finishes at.
   *
   * An invalid build-up is refused here rather than resolved into numbers that
   * look usable, the same way a built environment refuses to lower.
   *
   * Positions are signed metres along the host axis. Negative sense makes a
   * positive-thickness layer advance downward; zero-thickness membranes or
   * rounded increments can have equal endpoints. `extent` orders the assembly
   * ends. `total` sums thicknesses and the overall `end` is offset plus signed
   * total, which can differ from the final accumulated layer end by rounding.
   * Failed validation throws an `Error` naming its first finding.
   *
   * @param props.assembly Layered build-up to place.
   * @param props.substances Substances the layers may cite, or omitted.
   * @param props.host Host dimension the layers must sum to, or omitted.
   * @returns The placed layers, the total and the assembly's signed extent.
   */
  export function resolveAutoMovieMaterialAssembly(
    props: IAutoMovieValidateMaterialAssembly.IProps,
  ): IAutoMovieResolvedAssembly {
    const validated: IAutoMovieValidation =
      AutoMovieEngineArchitecture.validateMaterialAssembly(props);
    if (validated.success === false) {
      const first: IAutoMovieConstraintViolation = validated.violations[0]!;
      throw new Error(
        `material assembly "${props.assembly.id}" is invalid at ${first.path}: ${first.expected}`,
      );
    }
    const assembly: IAutoMovieMaterialAssembly = props.assembly;
    const direction: number = assembly.sense === "positive" ? 1 : -1;
    let cursor: number = assembly.offset;
    let total: number = 0;
    const resolved: IAutoMovieResolvedLayer[] = assembly.layers.map(
      (layer: IAutoMovieMaterialLayer): IAutoMovieResolvedLayer => {
        const start: number = cursor;
        const end: number = cursor + direction * layer.thickness;
        cursor = end;
        total += layer.thickness;
        return {
          id: layer.id,
          role: layer.role,
          substance: layer.substance,
          material: layer.material,
          thickness: layer.thickness,
          start,
          end,
          center: start / 2 + end / 2,
          finish: layer.finish,
          wrapsOpening: layer.wrapsOpening,
        };
      },
    );
    const end: number = assembly.offset + direction * total;
    return {
      id: assembly.id,
      axis: assembly.axis,
      total,
      start: assembly.offset,
      end,
      extent: {
        min: Math.min(assembly.offset, end),
        max: Math.max(assembly.offset, end),
      },
      layers: resolved,
    };
  }
}

/*
 * The hull and summed thickness of layers sharing one role.
 */
interface IRoleSpan {
  /*
   * Least signed layer endpoint.
   */
  min: number;

  /*
   * Greatest signed layer endpoint.
   */
  max: number;

  /*
   * Sum of matching layer thicknesses.
   */
  thickness: number;
}

/*
 * Fold one build-up's layers into one span per role, in first-seen order.
 */
function rolesOf(assembly: IAutoMovieResolvedAssembly): Map<string, IRoleSpan> {
  const roles: Map<string, IRoleSpan> = new Map();
  for (const layer of assembly.layers) {
    const min: number = Math.min(layer.start, layer.end);
    const max: number = Math.max(layer.start, layer.end);
    const previous: IRoleSpan | undefined = roles.get(layer.role);
    if (previous === undefined)
      roles.set(layer.role, { min, max, thickness: layer.thickness });
    else
      roles.set(layer.role, {
        min: Math.min(previous.min, min),
        max: Math.max(previous.max, max),
        thickness: previous.thickness + layer.thickness,
      });
  }
  return roles;
}
