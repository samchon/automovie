import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFilmView, IAutoMovieResolvedCamera, IAutoMovieRigidTransform, IAutoMovieVector3,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import { refuse } from "../diagnostics/refuse";
import type { ICameraSample } from "./ICameraSample";
import type { IKeySegment } from "./IKeySegment";
import type { IPairGate } from "./IPairGate";
import type { IPlacement } from "./IPlacement";
import type { ISingleGate } from "./ISingleGate";
import type { frameInputs } from "./frameInputs";
import type { placeCamera } from "./placeCamera";
import { placementInput } from "./placementInput";
import type { placementStations } from "./placementStations";
import { prepareKeyTrack } from "./prepareKeyTrack";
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
  parents: ReadonlyMap<object, IAutoMovieRigidTransform>,
  place: typeof placeCamera,
) => IAutoMovieResolvedCamera | null> {
  type IComposition =
    | { readonly type: "single"; readonly region: string; readonly gate: ISingleGate }
    | { readonly type: "pair"; readonly regions: readonly [string, string]; readonly gate: IPairGate };
  type IRegions = (region: string) => IAutoMovieVector3[] | null;
  type IStation = ReturnType<typeof placementStations>[number];
  type IRead = (
    sample: ICameraSample, parents: ReadonlyMap<object, IAutoMovieRigidTransform>,
    place: typeof placeCamera, regions: IRegions,
  ) => IAutoMovieResolvedCamera | null;
  function composition(
    goal: Extract<IStation, { type: "single" | "pair" }>,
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
        "Choose a bearing off the up guide, a target inside the picture and a top edge above the bottom edge.");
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
  /** Bind one placement. It follows its performers and its parent at each read. */
  function station(goal: IStation, path: readonly string[]): IFilmResult<IRead> {
    if (goal.type === "single" || goal.type === "pair") {
      const fit: IFilmResult<IComposition> = composition(goal, path);
      if (!fit.success) return fit;
      return { success: true, value: (_sample, _parents, place, regions) => read(fit.value, regions, place) };
    }
    return { success: true, value: (sample, parents, place) => {
      const key: IPlacement | null = placementInput(goal, inputs, sample, projection,
        sample.filmSecond - origin, parents.get(goal) ?? null);
      return key && place(key);
    } };
  }
  if (placement.type !== "move" && placement.type !== "keys") {
    const only: IFilmResult<IRead> = station(placement, ["placement"]);
    if (!only.success) return only;
    return { success: true, value: (sample, parents, place) => only.value(sample, parents, place, regionsAt(sample)) };
  }

  const keys: readonly (Pick<Extract<IBinding["shot"]["placement"], { type: "keys" }>["keys"][number], "seconds" | "easing"> & {
    readonly goal: IStation; readonly path: readonly string[];
  })[] = placement.type === "move" ? [
    { seconds: placement.start, goal: placement.from, path: ["placement", "from"],
      ...(placement.easing === undefined ? {} : { easing: placement.easing }) },
    { seconds: placement.end, goal: placement.to, path: ["placement", "to"] },
  ] : placement.keys.map(({ placement: goal, ...key }, i) => ({ ...key, goal, path: ["placement", "keys", String(i), "placement"] }));
  // Bound on the film clock, which can round two shot seconds to one instant or
  // overflow. The reads and the needed compositions then compare the same numbers.
  const times: number[] = keys.map(({ seconds }): number => origin + seconds);
  const track: ReturnType<typeof prepareKeyTrack> = prepareKeyTrack(keys.map((key, i) => ({ ...key, seconds: times[i]! })));
  if (!track || keys.some(({ seconds }): boolean => seconds < 0))
    return refuse("film.frame", "framing", ["placement"], keys.map(({ seconds }): number => seconds),
      "Increasing shot seconds and an easing inside its square",
      "The keys do not span distinct film instants, or an easing leaves the range from 0 to 1.",
      "Choose nonnegative increasing seconds and control points from 0 to 1.");
  // A composition is needed only where the read interval meets one of its two sides.
  const reads: (IFilmResult<IRead> | null)[] = keys.map(({ goal, path }, i) =>
    (i === keys.length - 1 || interval[0] < times[i + 1]!) && (i === 0 || interval[1] > times[i - 1]!) ? station(goal, path) : null);
  const errors = reads.flatMap((item) => item && !item.success ? item.errors : []);
  if (errors.length) return { success: false, value: null, errors };
  // OpenSceneGraph 8cead3e3340e src/osg/AnimationPath.cpp:27–84 and
  // include/osg/AnimationPath:84–90 give non-looping segment timing.
  // Blender a9adc6870907 source/blender/blenkernel/intern/constraint.cc:6796–6838
  // blends world poses evaluated at one instant. For rigid poses see
  // blenlib/intern/math_matrix_c.cc:2258–2289 and tests/BLI_math_matrix_test.cc:19–56.
  return { success: true, value: (sample, parents, place) => {
    const regions: IRegions = regionsAt(sample);
    const { from, to, share }: IKeySegment = track(sample.filmSecond);
    const left: IAutoMovieResolvedCamera | null = reads[from]?.value?.(sample, parents, place, regions) ?? null;
    if (from === to || !left) return left;
    const right: IAutoMovieResolvedCamera | null = reads[to]?.value?.(sample, parents, place, regions) ?? null;
    if (!right) return null;
    const position: IAutoMovieVector3 = AutoMovieGeometryVector3.prepareLerp(left.position, right.position)(share);
    // Own-arithmetic overflow check on interpolated camera position.
    if (Math.abs(position.x) === Infinity || Math.abs(position.y) === Infinity || Math.abs(position.z) === Infinity) return null;
    return { position, rotation: AutoMovieGeometryQuaternion.prepareSlerp(left.rotation, right.rotation)(share) };
  } };
}
