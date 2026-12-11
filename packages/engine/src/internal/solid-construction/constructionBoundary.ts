import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import type {
  IAutoMovieResult,
  IAutoMovieFamily,
  IAutoMovieLoftChain,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { AutoMovieEngineLoftSectionConnect } from "../../geometry/AutoMovieEngineLoftSectionConnect";
import type { ConstructionBoundaryFrameJets } from "./ConstructionBoundaryFrameJets";
import { constructionBoundaryClose } from "./constructionBoundaryClose";
import { constructionBoundaryEnd } from "./constructionBoundaryEnd";
import { constructionBoundaryFrames } from "./constructionBoundaryFrames";
import { constructionBoundaryLift } from "./constructionBoundaryLift";
import { constructionBoundaryRegular } from "./constructionBoundaryRegular";
import { constructionBoundaryRows } from "./constructionBoundaryRows";

export function constructionBoundary(
  host: IAutoMovieLoftChain,
  hostEnd: "bottom" | "top",
  part: IAutoMovieLoftChain,
  partEnd: "bottom" | "top",
  sign: 1 | -1,
): string | null {
  for (const chain of [host, part]) {
    const fault: string | null = constructionBoundaryRows(chain);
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
  const a: IAutoMovieLoftChain.ILayer = constructionBoundaryEnd(host, hostEnd);
  const b: IAutoMovieLoftChain.ILayer = constructionBoundaryEnd(part, partEnd);
  const firstResult: IAutoMovieResult<IAutoMovieFamily, IAutoMovieGeometryError, null> =
    AutoMovieEngineLoftSectionConnect.capture(host, a.y, sign);
  const lastResult: IAutoMovieResult<IAutoMovieFamily, IAutoMovieGeometryError, null> =
    AutoMovieEngineLoftSectionConnect.capture(part, b.y);
  if (!firstResult.success) return readGeometryFailureReason(firstResult);
  if (!lastResult.success) return readGeometryFailureReason(lastResult);
  const first: IAutoMovieFamily = firstResult.value;
  const last: IAutoMovieFamily = lastResult.value;
  if (first.kind !== "native" || last.kind !== "native")
    return "Different section orders require two actual native boundary families.";
  for (const key of ["extents", "shoulders"] as const)
    for (let q: number = 0; q < 4; q++)
      for (let derivative: number = 0; derivative < 3; derivative++)
        if (
          !constructionBoundaryClose(
            first.inputs[key][q]![derivative]!,
            last.inputs[key][q]![derivative]!,
          )
        )
          return `The native ends differ in ${key} ${q}, physical order ${derivative}.`;

  const firstFrames = constructionBoundaryFrames(a);
  const lastFrames = constructionBoundaryFrames(b);
  if (!firstFrames.success) return readGeometryFailureReason(firstFrames);
  if (!lastFrames.success) return readGeometryFailureReason(lastFrames);
  const fa: ConstructionBoundaryFrameJets = firstFrames.value;
  const fb: ConstructionBoundaryFrameJets = lastFrames.value;
  for (let derivative: number = 0; derivative < 3; derivative++)
    for (const key of ["origin", "u", "v"] as const) {
      const factor: number =
        (derivative === 1 ? sign : 1) * (key === "v" ? sign : 1);
      for (let k: number = 0; k < 3; k++)
        if (!constructionBoundaryClose(factor * fa[derivative]![key][k]!, fb[derivative]![key][k]!))
          return `The native ends differ in frame ${key}, physical order ${derivative}.`;
    }
  const firstLift = constructionBoundaryLift(a, host.order);
  const lastLift = constructionBoundaryLift(b, part.order);
  if (!firstLift.success) return readGeometryFailureReason(firstLift);
  if (!lastLift.success) return readGeometryFailureReason(lastLift);
  const la: readonly number[] = firstLift.value;
  const lb: readonly number[] = lastLift.value;
  for (let derivative: number = 0; derivative < 3; derivative++)
    if (
      !constructionBoundaryClose((derivative === 1 ? 1 : sign) * la[derivative]!, lb[derivative]!)
    )
      return `The native ends differ in lift, physical order ${derivative}.`;
  for (const [field, frame, displacement] of [
    [first, fa, la],
    [last, fb, lb],
  ] as const) {
    const fault: string | null = constructionBoundaryRegular(
      field,
      frame,
      displacement,
    );
    if (fault !== null) return fault;
  }
  return null;
}
