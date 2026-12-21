import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFilmView, IAutoMoviePerformanceReader, IAutoMovieResolvedCamera, IAutoMovieRigidTransform, IAutoMovieVector3,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import { refuse } from "../diagnostics/refuse";
import type { IPlacement } from "./IPlacement";
import type { ISingleGate } from "./ISingleGate";
import type { frameInputs } from "./frameInputs";
import type { placeCamera } from "./placeCamera";
import { placementInput } from "./placementInput";
import { prepareSingle } from "./prepareSingle";
import { regionPoints } from "./regionPoints";

export function preparePlacement(
  placement: IBinding["shot"]["placement"],
  inputs: ReturnType<typeof frameInputs>,
  projection: IAutoMovieFilmView.IProjection,
  origin: number,
  interval: readonly [number, number],
): IFilmResult<(
  sample: IAutoMoviePerformanceReader.ISample,
  parent: IAutoMovieRigidTransform | null,
  place: typeof placeCamera,
) => IAutoMovieResolvedCamera | null> {
  type Sample = IAutoMoviePerformanceReader.ISample;
  interface IComposition {
    readonly region: string;
    readonly gate: ISingleGate;
  }
  function composition(
    goal: Extract<IBinding["shot"]["placement"], { type: "single" | "pair" }>,
    path: readonly string[],
  ): IFilmResult<IComposition> {
    if (goal.type === "pair")
      return refuse("film.frame", "framing", path, goal.regions, "A supported two-region fit",
        "No supported toric solver enforces both screen points and the declared angles.",
        "Use a supported composition or declare a camera path.");
    if (!inputs.regions.has(goal.region))
      return refuse("film.frame", "framing", [...path, "region"], goal.region, "A declared subject region",
        "The selected region is absent.", "Select a region declared on this shot.");
    const single: ISingleGate | null = prepareSingle(projection, goal);
    if (!single)
      return refuse("film.frame", "framing", path, goal.region, "A bearing and centered vertical edges",
        "The bearing or screen target cannot define a camera frame.",
        "Choose a nonvertical bearing and a target midway between two ordered picture edges.");
    return { success: true, value: { region: goal.region, gate: single } };
  }
  function read(
    fit: IComposition, sample: Sample, place: typeof placeCamera, shared?: readonly IAutoMovieVector3[],
  ): IAutoMovieResolvedCamera | null {
    const points: readonly IAutoMovieVector3[] | null = shared ?? regionPoints(inputs, sample, fit.region);
    return points && place({ type: "single", gate: fit.gate, projection, points });
  }
  if (placement.type === "single" || placement.type === "pair") {
    const fit: IFilmResult<IComposition> = composition(placement, ["placement"]);
    if (!fit.success) return fit;
    return { success: true, value: (sample, _parent, place) => read(fit.value, sample, place) };
  }
  if (placement.type !== "move")
    return { success: true, value: (sample, parent, place) => {
      const key: IPlacement | null = placementInput(placement, inputs, sample, projection, sample.filmSecond - origin, parent);
      return key && place(key);
    } };

  const { start, end, from, to } = placement;
  const first: number = origin + start;
  const last: number = origin + end;
  // Own-arithmetic overflow check on origin + end.
  if (start < 0 || start >= end || first >= last || last === Infinity)
    return refuse("film.frame", "framing", ["placement"], [start, end], "Increasing shot seconds",
      "The move does not span two distinct film instants.", "Choose a nonnegative opening and a later closing time.");
  const a: IFilmResult<IComposition> | null = interval[0] < last ? composition(from, ["placement", "from"]) : null;
  const b: IFilmResult<IComposition> | null = interval[1] > first ? composition(to, ["placement", "to"]) : null;
  if ((a && !a.success) || (b && !b.success))
    return { success: false, value: null, errors: [
      ...(a && !a.success ? a.errors : []), ...(b && !b.success ? b.errors : []),
    ] };
  const source: IComposition | null = a?.value ?? null;
  const destination: IComposition | null = b?.value ?? null;
  const shared: string | null = source && source.region === destination?.region ? source.region : null;
  // OpenSceneGraph 8cead3e3340e src/osg/AnimationPath.cpp:27–84 and
  // include/osg/AnimationPath:84–90 give non-looping segment timing.
  // Blender a9adc6870907 source/blender/blenkernel/intern/constraint.cc:6796–6838
  // blends world poses evaluated at one instant. For rigid poses see
  // blenlib/intern/math_matrix_c.cc:2258–2289 and tests/BLI_math_matrix_test.cc:19–56.
  const rotation: ReturnType<typeof AutoMovieGeometryQuaternion.prepareSlerp> | null = source && destination
    ? AutoMovieGeometryQuaternion.prepareSlerp(source.gate.rotation, destination.gate.rotation) : null;
  const duration: number = end - start;
  return { success: true, value: (sample, _parent, place) => {
    if (sample.filmSecond <= first) return source && read(source, sample, place);
    if (sample.filmSecond >= last) return destination && read(destination, sample, place);
    if (!source || !destination || !rotation) return null;
    const points: IAutoMovieVector3[] | null | undefined = shared === null ? undefined : regionPoints(inputs, sample, shared);
    if (points === null) return null;
    const left: IAutoMovieResolvedCamera | null = read(source, sample, place, points);
    const right: IAutoMovieResolvedCamera | null = read(destination, sample, place, points);
    if (!left || !right) return null;
    const fraction: number = (sample.filmSecond - origin - start) / duration;
    if (fraction <= 0 || fraction >= 1) return null;
    const position: IAutoMovieVector3 = AutoMovieGeometryVector3.prepareLerp(left.position, right.position)(fraction);
    // Own-arithmetic overflow check on interpolated camera position.
    if (Math.abs(position.x) === Infinity || Math.abs(position.y) === Infinity || Math.abs(position.z) === Infinity) return null;
    return { position, rotation: rotation(fraction) };
  } };
}
