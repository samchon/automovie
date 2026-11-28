import type {
  IAutoMovieFamily,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieEngineLoftFrameSource } from "../../AutoMovieEngineLoftFrameSource";
import { AutoMovieEngineLoftSection } from "../../AutoMovieEngineLoftSection";
import { AutoMovieEngineLoftSectionConnect } from "../../AutoMovieEngineLoftSectionConnect";
import { AutoMovieEngineLoftSectionNative } from "../../AutoMovieEngineLoftSectionNative";
import { AutoMovieEngineLoftSectionSource } from "../../AutoMovieEngineLoftSectionSource";

/*
 * Admit already matching native ends without rewriting either chain.
 *
 * Complete native scalar2 and signed frame2 determine every phase and mixed
 * derivative by the existing native and world product rules. Compatibility rows
 * are validated at their own density and remain unchanged. The admitted
 * additional displacement is absent or phase-constant lift2; reliefs and
 * phase-dependent lifts require another whole-boundary certificate.
 *
 * Regularity uses a sufficient analytic condition: the frame's first axis
 * derivatives lie in the section plane, and the complete station velocity has a
 * nonzero normal component. Thus it cannot be parallel to any nonzero native
 * phase tangent. A turning plane is explicitly unsupported by this admission.
 * Every compatibility row is checked, with the existing source/span lookup
 * costs, before constant-size boundary preparation. Temporary source/frame
 * records have call lifetime; no source fit or module cache is introduced.
 */
export function constructionBoundary(
  host: IAutoMovieLoftChain,
  hostEnd: "bottom" | "top",
  part: IAutoMovieLoftChain,
  partEnd: "bottom" | "top",
  sign: 1 | -1,
): string | null {
  for (const chain of [host, part]) {
    const fault: string | null = rows(chain);
    if (fault !== null) return fault;
    if ((chain.reliefs?.length ?? 0) !== 0)
      return "Different section orders require native ends without relief fields.";
  }
  if (
    host.rule !== part.rule ||
    (host.mirrored ?? false) !== (part.mirrored ?? false) ||
    host.orientation !== part.orientation
  )
    return "The native ends have different phase or outward-orientation conventions.";
  const a: IAutoMovieLoftChain.ILayer = end(host, hostEnd);
  const b: IAutoMovieLoftChain.ILayer = end(part, partEnd);
  const firstResult: IAutoMovieResult<IAutoMovieFamily> =
    AutoMovieEngineLoftSectionConnect.capture(host, a.y, sign);
  const lastResult: IAutoMovieResult<IAutoMovieFamily> =
    AutoMovieEngineLoftSectionConnect.capture(part, b.y);
  if (!firstResult.success) return firstResult.reason;
  if (!lastResult.success) return lastResult.reason;
  const first: IAutoMovieFamily = firstResult.value;
  const last: IAutoMovieFamily = lastResult.value;
  if (first.kind !== "native" || last.kind !== "native")
    return "Different section orders require two actual native boundary families.";
  for (const key of ["extents", "shoulders"] as const)
    for (let q: number = 0; q < 4; q++)
      for (let derivative: number = 0; derivative < 3; derivative++)
        if (
          !close(
            first.inputs[key][q]![derivative]!,
            last.inputs[key][q]![derivative]!,
          )
        )
          return `The native ends differ in ${key} ${q}, physical order ${derivative}.`;

  const firstFrames = frames(a);
  const lastFrames = frames(b);
  if (!firstFrames.success) return firstFrames.reason;
  if (!lastFrames.success) return lastFrames.reason;
  const fa: Frames = firstFrames.value;
  const fb: Frames = lastFrames.value;
  for (let derivative: number = 0; derivative < 3; derivative++)
    for (const key of ["origin", "u", "v"] as const) {
      const factor: number =
        (derivative === 1 ? sign : 1) * (key === "v" ? sign : 1);
      for (let k: number = 0; k < 3; k++)
        if (!close(factor * fa[derivative]![key][k]!, fb[derivative]![key][k]!))
          return `The native ends differ in frame ${key}, physical order ${derivative}.`;
    }
  const firstLift = lift(a, host.order);
  const lastLift = lift(b, part.order);
  if (!firstLift.success) return firstLift.reason;
  if (!lastLift.success) return lastLift.reason;
  const la: readonly number[] = firstLift.value;
  const lb: readonly number[] = lastLift.value;
  for (let derivative: number = 0; derivative < 3; derivative++)
    if (
      !close((derivative === 1 ? 1 : sign) * la[derivative]!, lb[derivative]!)
    )
      return `The native ends differ in lift, physical order ${derivative}.`;
  for (const [field, frame, displacement] of [
    [first, fa, la],
    [last, fb, lb],
  ] as const) {
    const fault: string | null = regular(field, frame, displacement);
    if (fault !== null) return fault;
  }
  return null;
}

/*
 * Physical value, first and second derivatives of one actual section frame.
 */
type Frames = readonly [
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftSectionFrame,
];

/*
 * Three world coordinates, in the order retained by the original frame.
 */
type Vector = readonly [number, number, number];

/*
 * A captured whole native generating family, independent of compatibility
 * density.
 */
type Native = Extract<IAutoMovieFamily, { kind: "native" }>;

/*
 * Validate each chain's own density and binding without copying or changing it.
 */
function rows(chain: IAutoMovieLoftChain): string | null {
  if (chain.order <= 0 || chain.layers.length < 2)
    return `The native end of ${chain.name} has no valid section density/domain.`;
  for (let index: number = 0; index < chain.layers.length; index++) {
    const layer: IAutoMovieLoftChain.ILayer = chain.layers[index]!;
    if (index > 0 && layer.y <= chain.layers[index - 1]!.y)
      return `The native chain ${chain.name} has no increasing regular domain.`;
    for (const key of ["coefficients", "slopes", "curvatures"] as const) {
      const row: number[] | undefined = layer[key];
      if (key === "curvatures" && row === undefined) continue;
      if (row === undefined || row.length !== 2 * chain.order)
        return `The native chain ${chain.name} has incompatible density rows.`;
    }
    AutoMovieEngineLoftSectionSource.validate(chain, index, index);
  }
  if (!AutoMovieEngineLoftSection.regular(chain))
    return `The native chain ${chain.name} has unavailable physical2 or an incomplete adjoining law.`;
  return null;
}

/*
 * The declared end is a real principal endpoint, never an interior cut or pole.
 */
function end(
  chain: IAutoMovieLoftChain,
  side: "bottom" | "top",
): IAutoMovieLoftChain.ILayer {
  return chain.layers[side === "bottom" ? 0 : chain.layers.length - 1]!;
}

/*
 * Read complete numeric frame2 and verify any retained callable against its
 * snapshot.
 */
function frames(layer: IAutoMovieLoftChain.ILayer): IAutoMovieResult<Frames> {
  AutoMovieEngineLoftFrameSource.validate(layer);
  if (
    layer.frame === undefined ||
    layer.frameSlopes === undefined ||
    layer.frameCurvatures === undefined
  )
    return {
      success: false,
      reason: "A shared native end needs actual complete frame2.",
    };
  const result: Frames = [
    layer.frame,
    layer.frameSlopes,
    layer.frameCurvatures,
  ];
  for (const frame of result)
    for (const key of ["origin", "u", "v"] as const)
      for (let k: number = 0; k < 3; k++)
        if (frame[key].length !== 3)
          return {
            success: false,
            reason: "A shared native end has incomplete/overflowed frame2.",
          };
  if (layer.frameSource !== undefined) {
    const actual: ReturnType<NonNullable<typeof layer.frameSource.axis.jet>> =
      layer.frameSource.axis.jet!(layer.y);
    if (actual === null)
      return {
        success: false,
        reason: "A shared native end has unavailable actual axis2.",
      };
    const original: Frames = [actual.value, actual.first, actual.second];
    for (let derivative: number = 0; derivative < 3; derivative++)
      for (const key of ["origin", "u", "v"] as const)
        for (let k: number = 0; k < 3; k++)
          if (
            !close(original[derivative]![key][k]!, result[derivative]![key][k]!)
          )
            return {
              success: false,
              reason:
                "The actual native-end axis2 differs from its retained frame2.",
            };
  }
  return { success: true, value: result };
}

/*
 * Absence means the declared zero displacement; present lift needs all actual
 * orders.
 */
function lift(
  layer: IAutoMovieLoftChain.ILayer,
  order: number,
): IAutoMovieResult<readonly number[]> {
  const rows: (number[] | undefined)[] = [
    layer.lift,
    layer.liftSlopes,
    layer.liftCurvatures,
  ];
  if (rows.every((row: number[] | undefined): boolean => row === undefined))
    return { success: true, value: [0, 0, 0] };
  const result: number[] = [];
  for (const row of rows) {
    if (row === undefined || row.length !== order)
      return {
        success: false,
        reason: "A shared native end needs actual complete lift2.",
      };
    for (let q: number = 0; q < row.length; q++)
      if (row[q] !== row[0])
        return {
          success: false,
          reason:
            "Different section orders do not support phase-dependent lift2.",
        };
    result.push(row[0]!);
  }
  return { success: true, value: result };
}

/*
 * Native admission plus nonzero transverse speed certifies every phase of this
 * planar ring.
 */
function regular(
  field: Native,
  frame: Frames,
  displacement: readonly number[],
): string | null {
  const normal: Vector = cross(frame[0].v, frame[0].u);
  const normalFirst: Vector = add(
    cross(frame[1].v, frame[0].u),
    cross(frame[0].v, frame[1].u),
  );
  const size: number = dot(normal, normal);
  const speed: number =
    dot(normal, frame[1].origin) +
    displacement[1]! * size +
    displacement[0]! * dot(normal, normalFirst);
  if (size <= 0 || speed === 0)
    return "The shared native end has a degenerate or nontransverse frame/lift jet.";
  if (dot(normal, frame[1].u) !== 0 || dot(normal, frame[1].v) !== 0)
    return "Different section orders require a boundary plane without normal turning.";

  // The existing native owner admits the full positive curve; this is not a phase-sample equality proof.
  AutoMovieEngineLoftSectionNative.jet(field.inputs)(0);
  return null;
}

/*
 * Permit only binary64 evaluation noise, independently of tessellation or a fit
 * budget.
 */
function close(a: number, b: number): boolean {
  return (
    Math.abs(a - b) <=
    32 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b))
  );
}

/*
 * Oriented plane normal and its derivative use the original unnormalized frame.
 */
function cross(a: Vector, b: Vector): Vector {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/*
 * Sum the two product-rule terms of the frame normal derivative.
 */
function add(a: Vector, b: Vector): Vector {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

/*
 * Normal components distinguish transverse motion from an in-plane tangent.
 */
function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
