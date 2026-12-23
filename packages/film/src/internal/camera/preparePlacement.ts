import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFilmView, IAutoMovieResolvedCamera, IAutoMovieRigidTransform, IAutoMovieVector3,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import { refuse } from "../diagnostics/refuse";
import type { ICameraSample } from "./ICameraSample";
import type { IPairGate } from "./IPairGate";
import type { IPlacement } from "./IPlacement";
import type { ISingleGate } from "./ISingleGate";
import type { frameInputs } from "./frameInputs";
import type { placeCamera } from "./placeCamera";
import { placementInput } from "./placementInput";
import { preparePair } from "./preparePair";
import { prepareSingle } from "./prepareSingle";
import { regionPoints } from "./regionPoints";

export function preparePlacement(
  placement: IBinding["shot"]["placement"],
  inputs: ReturnType<typeof frameInputs>,
  projection: IAutoMovieFilmView.IProjection,
  origin: number,
  interval: readonly [number, number],
): IFilmResult<(
  sample: ICameraSample,
  parent: IAutoMovieRigidTransform | null,
  place: typeof placeCamera,
) => IAutoMovieResolvedCamera | null> {
  type IComposition =
    | { readonly type: "single"; readonly region: string; readonly gate: ISingleGate }
    | { readonly type: "pair"; readonly regions: readonly [string, string]; readonly gate: IPairGate };
  type IRegions = (region: string) => IAutoMovieVector3[] | null;
  function composition(
    goal: Extract<IBinding["shot"]["placement"], { type: "single" | "pair" }>,
    path: readonly string[],
  ): IFilmResult<IComposition> {
    for (const [i, region] of (goal.type === "pair" ? goal.regions : [goal.region]).entries())
      if (!inputs.regions.has(region))
        return refuse("film.frame", "framing", [...path, ...(goal.type === "pair" ? ["regions", i] : ["region"])], region,
          "A declared subject region", "The selected region is absent.", "Select a region declared on this shot.");
    if (goal.type === "pair") {
      const pair: IPairGate | null = preparePair(projection, goal);
      return pair ? { success: true, value: { type: "pair", regions: goal.regions, gate: pair } } :
        refuse("film.frame", "framing", path, { points: goal.points, theta: goal.theta },
          "Two distinct picture points and an angle on the arc between the regions",
          "No camera shows the regions at these points from this angle.",
          "Separate the points inside the picture, and keep theta above 0 and below twice (pi minus the angle between their rays).");
    }
    const single: ISingleGate | null = prepareSingle(projection, goal);
    if (!single)
      return refuse("film.frame", "framing", path, goal.region, "A bearing and ordered vertical edges",
        "The bearing or screen target cannot define a camera frame.",
        "Choose a nonvertical bearing, a target inside the picture and a top edge above the bottom edge.");
    return { success: true, value: { type: "single", region: goal.region, gate: single } };
  }
  function regionsAt(sample: ICameraSample): IRegions {
    const read: Map<string, IAutoMovieVector3[] | null> = new Map();
    return (region: string): IAutoMovieVector3[] | null => {
      if (!read.has(region)) read.set(region, regionPoints(inputs, sample, region));
      return read.get(region)!;
    };
  }
  function read(fit: IComposition, regions: IRegions, place: typeof placeCamera): IAutoMovieResolvedCamera | null {
    if (fit.type === "single") {
      const points: IAutoMovieVector3[] | null = regions(fit.region);
      return points && place({ type: "single", gate: fit.gate, projection, points });
    }
    const first: IAutoMovieVector3[] | null = regions(fit.regions[0]);
    const second: IAutoMovieVector3[] | null = regions(fit.regions[1]);
    return first && second && place({ type: "pair", gate: fit.gate, projection, points: [first, second] });
  }
  if (placement.type === "single" || placement.type === "pair") {
    const fit: IFilmResult<IComposition> = composition(placement, ["placement"]);
    if (!fit.success) return fit;
    return { success: true, value: (sample, _parent, place) => read(fit.value, regionsAt(sample), place) };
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
  // OpenSceneGraph 8cead3e3340e src/osg/AnimationPath.cpp:27–84 and
  // include/osg/AnimationPath:84–90 give non-looping segment timing.
  // Blender a9adc6870907 source/blender/blenkernel/intern/constraint.cc:6796–6838
  // blends world poses evaluated at one instant. For rigid poses see
  // blenlib/intern/math_matrix_c.cc:2258–2289 and tests/BLI_math_matrix_test.cc:19–56.
  const duration: number = end - start;
  return { success: true, value: (sample, _parent, place) => {
    const regions: IRegions = regionsAt(sample);
    if (sample.filmSecond <= first) return source && read(source, regions, place);
    if (sample.filmSecond >= last) return destination && read(destination, regions, place);
    const left: IAutoMovieResolvedCamera | null = source && read(source, regions, place);
    const right: IAutoMovieResolvedCamera | null = left && destination && read(destination, regions, place);
    if (!left || !right) return null;
    // @todo `IAutoMovieShotMove` joins one or two regions at constant speed.
    // Once a shot carries a track of placements with an easing for each key,
    // the ends are read for any placement and the easing shapes this fraction.
    const fraction: number = (sample.filmSecond - origin - start) / duration;
    if (fraction <= 0 || fraction >= 1) return null;
    const position: IAutoMovieVector3 = AutoMovieGeometryVector3.prepareLerp(left.position, right.position)(fraction);
    // Own-arithmetic overflow check on interpolated camera position.
    if (Math.abs(position.x) === Infinity || Math.abs(position.y) === Infinity || Math.abs(position.z) === Infinity) return null;
    return { position, rotation: AutoMovieGeometryQuaternion.prepareSlerp(left.rotation, right.rotation)(fraction) };
  } };
}
