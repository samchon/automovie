import {
  AutoMovieCoreGeometry,
  AutoMovieCoreMotionBound,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3 as vector,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieMeshQueryBudget,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePropBox,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_KEY_FINEST } from "../action-preparation/HUMAN_KEY_FINEST";
import { prepareBone as humanHandPrepareBone } from "../hand-placement/human-hand/prepareBone";
import type { IHumanTravel } from "../prepared-motion-travel/IHumanTravel";
import type { IHumanGloveMaterialKey } from "./IHumanGloveMaterialKey";
import type { IHumanGloveProbe } from "./IHumanGloveProbe";
import { capGloveStallEntrance } from "./capGloveStallEntrance";
import { DIGITS } from "./prepare-human-glove-stalls/DIGITS";
import type { IProps } from "./prepare-human-glove-stalls/IProps";
import type { IStall } from "./prepare-human-glove-stalls/IStall";
import type { IStallPassage } from "./prepare-human-glove-stalls/IStallPassage";
import { gap } from "./prepare-human-glove-stalls/gap";
import { mesh } from "./prepare-human-glove-stalls/mesh";
import { refuse } from "./prepare-human-glove-stalls/refuse";
import { prepareGloveStallSurfaces } from "./prepareGloveStallSurfaces";
import { prepareGloveTravel } from "./prepareGloveTravel";
import { prepareHumanGloveJointBounds } from "./prepareHumanGloveJointBounds";

/**
 * Bind the closed ends of five named glove stalls and certify their passage.
 *
 * Each directed seam selects one manifold cloth patch. Reversing a triangulated
 * entrance caps the patch for winding tests. FCL's conservative advancement
 * accepts a separation that exceeds the summed travel of both sides, refining
 * only unresolved spans of the already prepared motion.
 *
 * @see https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/narrowphase/detail/traversal/distance/shape_conservative_advancement_traversal_node-inl.h#L75-L95
 */
export function prepareHumanGloveStalls({
  stalls, side, body, indices, clearance, samples, probes, place, palm, axis, offset, clear, fingers = [],
}: IProps): IAutoMovieResult<IStallPassage, IAutoMovieMotionError, null> {
  const selected: Set<number> = new Set();
  const bone = humanHandPrepareBone(side);
  const pockets: IStall[] = [];
  const errors: IAutoMovieMotionError[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  for (const digit of DIGITS) {
    const seam: readonly number[] = stalls[digit];
    if (seam.some((vertex): boolean => clearance[vertex] === undefined)) {
      errors.push(
        refuse(
          digit,
          "an entrance vertex is outside the indexed cloth",
          offset + clear,
        ),
      );
      continue;
    }
    const points: readonly IAutoMovieVector3[] = seam.map(
      (vertex) => clearance[vertex]!,
    );
    const point: IAutoMovieVector3 | undefined = points.length === 0
      ? undefined
      : vector.mean(points);
    const patch: ReturnType<typeof AutoMovieCoreGeometry.selectTriangleRegion> = AutoMovieCoreGeometry.selectTriangleRegion(
      { indices, boundary: seam },
    );
    warnings.push(...locate(patch.warnings ?? [], digit, clear, point));
    if (!patch.success) {
      errors.push(...locate(patch.errors, digit, clear, point));
      continue;
    }
    const faces: NonNullable<typeof patch.value> = patch.value;
    if (faces.some((face): boolean => selected.has(face))) {
      errors.push(
        refuse(
          digit,
          "the stall reuses another digit's cloth patch",
          offset + clear,
          point,
        ),
      );
      continue;
    }
    const surface: number[] = faces.flatMap((face): number[] =>
      indices.slice(3 * face, 3 * face + 3),
    );
    const opening: ReturnType<typeof capGloveStallEntrance> = capGloveStallEntrance(
      seam,
      points,
    );
    warnings.push(...locate(opening.warnings ?? [], digit, clear, point));
    if (!opening.success) {
      errors.push(...locate(opening.errors, digit, clear, point));
      continue;
    }
    const cap: NonNullable<typeof opening.value> = opening.value;
    const distal: AutoMovieHumanoidBone = bone(`${digit}Tip`);
    const solids: IHumanGloveProbe[] = probes.filter(
      (probe): boolean => probe.bone === distal,
    );
    if (solids.length === 0) {
      errors.push(
        refuse(
          digit,
          "the named digit needs a distal collision solid",
          offset + clear,
          point,
        ),
      );
      continue;
    }
    for (const face of faces) selected.add(face);
    pockets.push({
      digit,
      bone: distal,
      surface,
      cap,
      solids,
      near: furthest(cap),
      far: furthest(surface),
    });

    function furthest(triangles: readonly number[]): number {
      let depth: number = -Infinity;
      for (const vertex of triangles)
        depth =
          Math.max(depth, vector.dot(vector.subtract(clearance[vertex]!, palm), axis));
      return depth;
    }
  }
  const findings: { warnings?: typeof warnings } = warnings.length === 0
    ? {}
    : { warnings };
  if (errors.length !== 0)
    return { success: false, value: null, errors, ...findings };
  const surfacesFor: ReturnType<typeof prepareGloveStallSurfaces> = prepareGloveStallSurfaces(
    clearance.length,
    indices,
    new Map(pockets.map(({ bone, cap }: IStall) => [bone, cap] as const)),
  );
  function prepareCavity(positions: number[], stall: IStall) {
    const cavity: IAutoMovieMesh = mesh(positions, [
      ...stall.surface,
      ...stall.cap,
    ]);
    const separates: ReturnType<typeof AutoMovieCoreGeometry.createMeshSeparationQuery> =
      AutoMovieCoreGeometry.createMeshSeparationQuery(cavity);
    if (!separates.success) return separates;
    return {
      success: true as const,
      value: {
        separates: separates.value,
        winding: AutoMovieCoreGeometry.createMeshWindingQuery(cavity),
      },
    };
  }
  type Cavity = ReturnType<typeof prepareCavity>;
  const original: number[] = clearance.flatMap(vector.toTuple);
  // Only a trial that reaches a digit needs its cavity. The workspace
  // belongs to this angle search and retains no pose or trial verdict.
  const cavities: (Cavity | undefined)[] = [];
  function matchesClear(points: readonly IAutoMovieVector3[]): boolean {
    return points.length * 3 === original.length && points.every(
      (point: IAutoMovieVector3, i: number): boolean => Object.is(point.x, original[3 * i]) &&
        Object.is(point.y, original[3 * i + 1]) && Object.is(point.z, original[3 * i + 2]),
    );
  }
  // A static material recording has one resident surface for every angle.
  // Recheck its coordinates before reuse because callers can move vertices.
  let fixed: ReturnType<NonNullable<typeof surfacesFor.value>> | undefined;
  let fingerRanges: ReturnType<typeof prepareHumanGloveJointBounds> | undefined;
  let bindTravel: ReturnType<typeof prepareGloveTravel> | undefined;
  const passage: IStallPassage = {
    depth(place, minimum): number | undefined {
      let near: number = minimum;
      let far: number = Infinity;
      for (const stall of pockets) {
        // Reorient the actual bounds through the world-to-cuff frame supplied by
        // the caller. The wider cap/closed end bound proposes a depth only.
        for (const probe of stall.solids) {
          const reach: IAutoMoviePropBox = probe.bounds(place(probe));
          near = Math.max(near, stall.near + gap - reach.min.z);
          far = Math.min(far, stall.far - gap - reach.max.z);
        }
      }
      return near <= far ? near + (far - near) / 2 : undefined;
    },
    admitClear(
      final,
      time,
      displayed,
    ): readonly IAutoMovieMotionError[] | undefined {
      // Only the original clear shape owns prepared cavities. A changed
      // buffer supplies fresh positions for this attempt alone.
      const current: number[] | undefined = matchesClear(clearance) ? undefined : clearance.flatMap(vector.toTuple);
      const budget: IAutoMovieMeshQueryBudget = { remaining: Number.MAX_SAFE_INTEGER };
      // Every probe's bone frame comes from one placement of the final posture.
      const frames: readonly IAutoMovieRigidTransform[] = displayed ?? place(final);
      for (const [index, stall] of pockets.entries()) {
        const cavity: Cavity = current === undefined
          ? (cavities[index] ??= prepareCavity(original, stall))
          : prepareCavity(current, stall);
        if (!cavity.success)
          return locate(cavity.errors, stall.digit, time, palm);
        const { separates, winding } = cavity.value;
        for (const probe of stall.solids) {
          const placed = AutoMovieCoreRigidTransform.preparePoint(
            AutoMovieCoreRigidTransform.prepareCompose(frames[probe.slot]!)(probe.local),
          );
          const centre = placed(vector.mean(probe.corners));
          if (winding(vector.toTuple(centre)).inside) {
            const gapAt: ReturnType<typeof separates.separated> =
              separates.separated(probe.corners.map(placed), { clearance: gap, budget });
            if (!gapAt.success)
              return locate(gapAt.errors, stall.digit, time, centre);
            if (gapAt.value.certified) continue;
          }
          return [refuse(stall.digit, "the displayed distal solid misses its named stall at clear", offset + time, centre)];
        }
      }
      return undefined;
    },
    certifyPassage(
      tracks,
      read,
      clear,
    ): readonly IAutoMovieMotionError[] | undefined {
      if (!surfacesFor.success) {
        const time: number = samples[0]?.time ?? clear;
        return locate(surfacesFor.errors, time, time);
      }
      const ranges: ReturnType<typeof prepareHumanGloveJointBounds> =
        prepareHumanGloveJointBounds(body, tracks);
      const travel: ReturnType<ReturnType<typeof prepareGloveTravel>> =
        (bindTravel ??= prepareGloveTravel(body, fingers))(tracks);
      const budget: IAutoMovieMeshQueryBudget = { remaining: Number.MAX_SAFE_INTEGER };
      const prepareSurfaces: typeof surfacesFor.value = surfacesFor.value;
      let stationary: ReturnType<typeof prepareSurfaces> | undefined;
      for (let index: number = 1; index < samples.length; ++index) {
        const first: IHumanGloveMaterialKey = samples[index - 1]!;
        const last: IHumanGloveMaterialKey = samples[index]!;
        let cloth: number = 0;
        for (const [i, point] of first.points.entries())
          cloth = Math.max(cloth, vector.distance(point, last.points[i]!));
        if (cloth !== 0) stationary = undefined;
        let start: number = first.time;
        while (start < last.time) {
          let surfaces: ReturnType<typeof prepareSurfaces>;
          const inside: boolean = start >= clear;
          if (cloth === 0) {
            if (stationary === undefined || (!stationary.inside && inside))
              stationary = matchesClear(first.points)
                ? (fixed ??= prepareSurfaces(original, true))
                : prepareSurfaces(first.points.flatMap(vector.toTuple), inside);
            surfaces = stationary;
          } else {
            const fraction: number = (start - first.time) / (last.time - first.time);
            surfaces = prepareSurfaces(first.points.flatMap((point, i) =>
              vector.toTuple(vector.prepareLerp(point, last.points[i]!)(fraction)),
            ), inside);
          }
          if (!surfaces.cloth.success)
            return locate(surfaces.cloth.errors, start, start);
          const posture: IAutoMovieMotionHumanPosture = read(start);
          // One placement gives every probe's bone frame at this second.
          const frames: IAutoMovieRigidTransform[] = place(posture);
          const vertices: readonly IAutoMovieVector3[][] = probes.map(
            (probe): IAutoMovieVector3[] =>
              probe.corners.map(
                AutoMovieCoreRigidTransform.preparePoint(
                  AutoMovieCoreRigidTransform.prepareCompose(frames[probe.slot]!)(
                    probe.local,
                  ),
                ),
              ),
          );
          const finest: number = Math.min(HUMAN_KEY_FINEST, last.time - first.time) / 2;
          let end: number = last.time;
          for (;;) {
            // At the motion grid limit, refine only the joint proof. Keep
            // the cloth interval and its full travel envelope unchanged.
            let blocked: AutoMovieHumanoidBone | undefined;
            const report: (bone: AutoMovieHumanoidBone) => void =
              (bone: AutoMovieHumanoidBone): void => { blocked = bone; };
            const refine: boolean = end - start <= finest;
            const withinRange: boolean = ranges(start, end, refine, report) &&
              (fingers.length === 0 || (fingerRanges ??= prepareHumanGloveJointBounds(body, fingers))(
                start, end, refine, report,
              ));
            if (withinRange) {
              const drift: number = cloth * ((end - start) / (last.time - first.time));
              let clears: boolean = true;
              for (const [i, probe] of probes.entries()) {
                const move: IHumanTravel = travel(probe.bone, start, end);
                const clearance: number | undefined = AutoMovieCoreMotionBound.chainSpeed(
                  gap, [1, 1, move.turn], [drift, move.place, probe.lever],
                );
                if (clearance !== undefined) {
                  const options = { clearance, budget };
                  const separated: ReturnType<NonNullable<ReturnType<typeof AutoMovieCoreGeometry.createMeshSeparationQuery>["value"]>["separated"]> = surfaces.cloth.value.separated(vertices[i]!, options);
                  if (!separated.success)
                    return locate(separated.errors, start, start, vector.mean(vertices[i]!));
                  if (separated.value.certified) {
                    const entrance: ReturnType<typeof surfaces.entrance> =
                      inside ? surfaces.entrance(probe.bone) : undefined;
                    if (entrance?.success === false)
                      return locate(entrance.errors, start, start, vector.mean(vertices[i]!));
                    const cleared: ReturnType<NonNullable<ReturnType<typeof AutoMovieCoreGeometry.createMeshSeparationQuery>["value"]>["separated"]> | undefined = entrance?.value.separated(vertices[i]!, options);
                    if (cleared?.success === false)
                      return locate(cleared.errors, start, start, vector.mean(vertices[i]!));
                    if (cleared === undefined || cleared.value.certified)
                      continue;
                  }
                  if (clearance - gap > gap) {
                    clears = false;
                    break;
                  }
                }
                // Further refinement below the film's spatial resolution cannot admit this span.
                return [refuse(start, "the displayed glove passage lacks certified clearance", offset + start, vector.mean(vertices[i]!))];
              }
              if (clears) break;
            }
            const split: number = start + (end - start) / 2;
            if (split <= start || split >= end ||
              (!withinRange && end - start <= finest))
              return [refuse(start, withinRange
                ? "the displayed glove passage lacks certified clearance"
                : "the glove passage could not keep its prepared joints within the displayed range" +
                  (blocked === undefined ? "" : ` (${blocked}, ${start} to ${end} s)`), offset + start)];
            end = split;
          }
          start = end;
        }
      }

      return undefined;
    },
  };
  return { success: true, value: passage, ...findings };

  function locate(
    findings: readonly (IAutoMovieGeometryError | IAutoMovieMotionError)[],
    value: string | number,
    localTime: number,
    point?: IAutoMovieVector3,
  ): readonly IAutoMovieMotionError[] {
    return findings.map((source) => ({
      ...refuse(value, source.reason, offset + localTime, point),
      severity: source.severity,
      source,
    }));
  }
}
