import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieFilmView,
  IAutoMovieResolvedCamera,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { gather } from "../diagnostics/gather";
import { refuse } from "../diagnostics/refuse";
import type { ICameraSample } from "./ICameraSample";
import type { IKeySegment } from "./IKeySegment";
import type { IPairGate } from "./IPairGate";
import type { IPlacement } from "./IPlacement";
import type { ISingleGate } from "./ISingleGate";
import { blendAround } from "./blendAround";
import type { frameInputs } from "./frameInputs";
import type { placeCamera } from "./placeCamera";
import { placementInput } from "./placementInput";
import { placementKeys } from "./placementKeys";
import type { placementStations } from "./placementStations";
import { prepareKeyTrack } from "./prepareKeyTrack";
import { preparePair } from "./preparePair";
import { prepareSingle } from "./prepareSingle";
import { regionCentre } from "./regionCentre";
import { regionPoints } from "./regionPoints";

/**
 * Bind the placement of a shot, so that each frame only evaluates it.
 *
 * Keys that make no way hold the camera at the first of them, and a key without a
 * place takes that of the nearest key before it, or else after it. Null remains
 * where no key has a place.
 *
 * @reference [OpenSceneGraph](https://github.com/openscenegraph/OpenSceneGraph): the
 * timing of a path's segments, its principle alone
 * @reference [Blender](https://github.com/blender/blender): world poses blended at one
 * instant, its principle alone
 */
export function preparePlacement(
  placement: IBinding["shot"]["placement"],
  inputs: ReturnType<typeof frameInputs>,
  projection: IAutoMovieFilmView.IProjection,
  origin: number,
  interval: readonly [number, number],
): IFilmResult<IPlacementReader, IPlacementReader | null> {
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
    for (
      const [i, region] of
      (goal.type === "pair" ? goal.regions : [goal.region]).entries()
    )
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
    return {
      success: true,
      value: { type: "single", region: goal.region, gate: single },
    };
  }
  function regionsAt(sample: ICameraSample): IRegions {
    const read: Map<string, IAutoMovieVector3[] | null> = new Map();
    return (region: string): IAutoMovieVector3[] | null => {
      if (!read.has(region))
        read.set(region, regionPoints(inputs, sample, region));
      return read.get(region)!;
    };
  }
  function read(
    fit: IComposition,
    regions: IRegions,
    place: typeof placeCamera,
  ): IAutoMovieResolvedCamera | null {
    if (fit.type === "single") {
      const points: IAutoMovieVector3[] | null = regions(fit.region);
      return points &&
        place({ type: "single", gate: fit.gate, projection, points });
    }
    const first: IAutoMovieVector3[] | null = regions(fit.regions[0]);
    const second: IAutoMovieVector3[] | null = regions(fit.regions[1]);
    return first &&
      second &&
      place({ type: "pair", gate: fit.gate, projection, points: [first, second] });
  }
  /** Bind one placement. It follows its regions and its parent at each read. */
  function station(
    goal: IStation,
    path: readonly string[],
  ): IFilmResult<IRead> {
    if (goal.type === "single" || goal.type === "pair") {
      const fit: IFilmResult<IComposition> = composition(goal, path);
      if (!fit.success) return fit;
      return {
        success: true,
        value: (_sample, _parents, place, regions) =>
          read(fit.value, regions, place),
      };
    }
    return {
      success: true,
      value: (sample, parents, place) => {
        const key: IPlacement | null = placementInput(
          goal,
          inputs,
          sample,
          projection,
          parents.get(goal) ?? null,
        );
        return key && place(key);
      },
    };
  }
  const found: IFindings = { errors: [], warnings: [] };
  /** One station for the whole shot. */
  function rest(
    goal: IStation,
    path: readonly string[],
  ): IFilmResult<IPlacementReader, IPlacementReader | null> {
    const only: IRead | null = gather(found, station(goal, path));
    return conclude<IPlacementReader | null>(only &&
      ((sample, parents, place) => only(sample, parents, place, regionsAt(sample))), found);
  }
  if (placement.type !== "move" && placement.type !== "keys")
    return rest(placement, ["placement"]);

  const keys: ReturnType<typeof placementKeys> = placementKeys(
    placement,
    origin,
  );
  const track: ReturnType<typeof prepareKeyTrack> = prepareKeyTrack(keys);
  if (!track || keys.some(({ declared }): boolean => declared < 0)) {
    found.errors.push(filmFinding("film.frame", "framing", ["placement"], keys.map((
      { declared },
    ): number => declared),
      "Increasing shot seconds and an easing inside its square",
      "The keys do not span distinct film instants, or an easing leaves the range from 0 to 1. The camera stays at the first key.",
      "Choose nonnegative increasing seconds and control points from 0 to 1."));
    return keys[0]
      ? rest(keys[0].goal, keys[0].path)
      : conclude<IPlacementReader | null>(null, found);
  }
  // A composition is needed only where the read interval meets one of its two sides.
  const needed: readonly boolean[] = keys.map((_, i): boolean =>
    (i === keys.length - 1 || interval[0] < keys[i + 1]!.seconds) && (i === 0 || interval[1] > keys[i - 1]!.seconds));
  const own: readonly (IRead | null)[] = keys.map(({ goal, path }, i) =>
    needed[i] ? gather(found, station(goal, path)) : null,
  );
  const reads: readonly (IRead | null)[] = own.map((read, i) => !needed[i] ? null :
    (read ?? own.slice(0, i).reverse().find((other) => other !== null) ?? own.slice(i + 1).find((
      other,
    ) => other !== null) ?? null));
  if (own.every((read): boolean => read === null))
    return conclude<IPlacementReader | null>(null, found);
  const arounds: readonly (string | null)[] = keys.map(({ around, aroundPath }, i): string | null => {
    if (around === undefined || i === keys.length - 1) return null;
    if (!(interval[0] < keys[i + 1]!.seconds && interval[1] > keys[i]!.seconds))
      return null;
    if (!inputs.regions.has(around)) {
      found.errors.push(filmFinding(
        "film.frame",
        "framing",
        aroundPath!,
        around,
        "A declared subject region",
        "The selected region is absent. The camera blends directly between the two placements.",
        "Select a region declared on this shot.",
      ));
      return null;
    }
    return around;
  });
  // OpenSceneGraph 8cead3e3340e src/osg/AnimationPath.cpp:27–84 and
  // include/osg/AnimationPath:84–90 give non-looping segment timing.
  // Blender a9adc6870907 source/blender/blenkernel/intern/constraint.cc:6796–6838
  // blends world poses evaluated at one instant. For rigid poses see
  // blenlib/intern/math_matrix_c.cc:2258–2289 and tests/BLI_math_matrix_test.cc:19–56.
  return conclude<IPlacementReader | null>((sample, parents, place) => {
    const regions: IRegions = regionsAt(sample);
    const { from, to, share }: IKeySegment = track(sample.filmSecond, sample.side);
    const left: IAutoMovieResolvedCamera | null = reads[from]?.(sample, parents, place, regions) ?? null;
    if (from === to || !left) return left;
    const right: IAutoMovieResolvedCamera | null = reads[to]?.(sample, parents, place, regions) ?? null;
    if (!right) return null;
    const around: string | null = arounds[from] ?? null;
    if (around !== null) {
      const points: IAutoMovieVector3[] | null = regions(around);
      const centre: IAutoMovieVector3 | null = points && regionCentre(points);
      return centre && blendAround(left, right, centre, share);
    }
    const position: IAutoMovieVector3 = AutoMovieGeometryVector3.prepareLerp(left.position, right.position)(share);
    // Own-arithmetic overflow check on interpolated camera position.
    if (
      Math.abs(position.x) === Infinity || Math.abs(position.y) === Infinity || Math.abs(position.z) === Infinity
    )
      return null;
    return { position, rotation: AutoMovieGeometryQuaternion.prepareSlerp(left.rotation, right.rotation)(share) };
  }, found);
}

type IPlacementReader = (
  sample: ICameraSample,
  parents: ReadonlyMap<object, IAutoMovieRigidTransform>,
  place: typeof placeCamera,
) => IAutoMovieResolvedCamera | null;
