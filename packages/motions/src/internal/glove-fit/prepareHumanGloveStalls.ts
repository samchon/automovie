import { AutoMovieEngineGeometry, AutoMovieEngineMotionBound, AutoMovieEngineRigidTransform } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMesh, IAutoMovieMeshQueryBudget, IAutoMovieMeshSeparationQuery, IAutoMovieMotionHumanPosture, IAutoMoviePropBox, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_KEY_FINEST } from "../action-preparation/HUMAN_KEY_FINEST";
import type { IHumanTravel } from "../prepared-motion-travel/IHumanTravel";
import { prepareTravelHumanBone } from "../prepared-motion-travel/prepareTravelHumanBone";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanGloveMaterialKey } from "./IHumanGloveMaterialKey";
import type { IHumanGloveProbe } from "./IHumanGloveProbe";
import { prepareHumanGloveJointBounds } from "./prepareHumanGloveJointBounds";
import { capGloveStallEntrance } from "./capGloveStallEntrance";
import { prepareBone as humanHandPrepareBone } from "../hand-placement/human-hand/prepareBone";
import { DIGITS } from "./prepare-human-glove-stalls/DIGITS";
import { gap } from "./prepare-human-glove-stalls/gap";
import type { IProps } from "./prepare-human-glove-stalls/IProps";
import type { IStall } from "./prepare-human-glove-stalls/IStall";
import type { IStallPassage } from "./prepare-human-glove-stalls/IStallPassage";
import { mesh } from "./prepare-human-glove-stalls/mesh";
import { refuse } from "./prepare-human-glove-stalls/refuse";
import { AutoMovieEngineVector3 as vector } from "@automovie/engine";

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
  stalls, side, body, indices, clearance, samples, probes, place, palm, axis,
}: IProps): IStallPassage {
  const selected: Set<number> = new Set();
  const bone = humanHandPrepareBone(side);
  const pockets: readonly IStall[] = DIGITS.map((digit): IStall => {
    const seam: readonly number[] = stalls[digit];
    if (seam.some((vertex): boolean => clearance[vertex] === undefined))
      return refuse(digit, "an entrance vertex is outside the indexed cloth");
    const points: readonly IAutoMovieVector3[] = seam.map((vertex) => clearance[vertex]!);
    try {
      const faces: number[] = AutoMovieEngineGeometry.selectTriangleRegion({
        indices, boundary: seam,
      });
      if (faces.some((face): boolean => selected.has(face)))
        return refuse(digit, "the stall reuses another digit's cloth patch");
      for (const face of faces) selected.add(face);
      const surface: number[] = faces.flatMap((face): number[] =>
        indices.slice(3 * face, 3 * face + 3));
      const cap: number[] = capGloveStallEntrance(seam, points);
      const distal: AutoMovieHumanoidBone = bone(`${digit}Tip`);
      const solids: IHumanGloveProbe[] = probes.filter((probe): boolean => probe.bone === distal);
      if (solids.length === 0)
        return refuse(digit, "the named digit needs a distal collision solid");
      function furthest(triangles: readonly number[]): number {
        let depth: number = -Infinity;
        for (const vertex of triangles)
          depth = Math.max(depth, vector.dot(vector.subtract(clearance[vertex]!, palm), axis));
        return depth;
      }
      return { digit, bone: distal, surface, cap, solids, near: furthest(cap), far: furthest(surface) };
    } catch (error) {
      if (error instanceof AutoMovieMotionHumanRefusal) throw error;
      return refuse(digit, "the oriented entrance does not cap a closed-ended cloth patch");
    }
  });
  const entrances = new Map(
    pockets.map(({ bone, cap }) => [bone, cap] as const),
  );
  return {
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
    admitClear(final): void {
      const clearPositions: number[] = clearance.flatMap(vector.toTuple);
      const budget: IAutoMovieMeshQueryBudget = { remaining: Number.MAX_SAFE_INTEGER };
      // Every probe's bone frame comes from one placement of the final posture.
      const frames: IAutoMovieRigidTransform[] = place(final);
      for (const stall of pockets) {
        const cavity: IAutoMovieMesh = mesh(clearPositions, [...stall.surface, ...stall.cap]);
        const winding = AutoMovieEngineGeometry.createMeshWindingQuery(
          cavity,
        );
        const separates = AutoMovieEngineGeometry.createMeshSeparationQuery(cavity);
        for (const probe of stall.solids) {
          const placed = AutoMovieEngineRigidTransform.preparePoint(
            AutoMovieEngineRigidTransform.prepareCompose(frames[probe.slot]!)(probe.local),
          );
          const centre = placed(vector.mean(probe.corners));
          if (!winding(vector.toTuple(centre)).inside ||
              !separates.separated(probe.corners.map(placed), { clearance: gap, budget }).certified)
            return refuse(stall.digit, "the displayed distal solid misses its named stall at clear");
        }
      }
    },
    certifyPassage(tracks, read, clear): void {
      const ranges = prepareHumanGloveJointBounds(body, tracks);
      const travellers = new Map<AutoMovieHumanoidBone, ReturnType<typeof prepareTravelHumanBone>>();
      for (const { bone } of probes)
        if (!travellers.has(bone))
          travellers.set(bone, prepareTravelHumanBone(body, tracks, [], bone));
      const budget: IAutoMovieMeshQueryBudget = { remaining: Number.MAX_SAFE_INTEGER };
      const vertexCount: number = clearance.length;
      const prepareCloth = AutoMovieEngineGeometry.prepareMeshSeparationQuery(
        vertexCount,
        indices,
      );
      const prepareCaps = new Map<
        AutoMovieHumanoidBone,
        ReturnType<typeof AutoMovieEngineGeometry.prepareMeshSeparationQuery>
      >();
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
          if (cloth === 0)
            surfaces = stationary ??= prepareSurfaces(
              first.points.flatMap(vector.toTuple),
            );
          else {
            const fraction: number = (start - first.time) / (last.time - first.time);
            surfaces = prepareSurfaces(first.points.flatMap((point, i) =>
              vector.toTuple(vector.prepareLerp(point, last.points[i]!)(fraction)),
            ));
          }
          const posture: IAutoMovieMotionHumanPosture = read(start);
          // One placement gives every probe's bone frame at this second.
          const frames: IAutoMovieRigidTransform[] = place(posture);
          const vertices: readonly IAutoMovieVector3[][] = probes.map(
            (probe): IAutoMovieVector3[] =>
              probe.corners.map(
                AutoMovieEngineRigidTransform.preparePoint(
                  AutoMovieEngineRigidTransform.prepareCompose(frames[probe.slot]!)(
                    probe.local,
                  ),
                ),
              ),
          );
          let end: number = last.time;
          for (;;) {
            const withinRange: boolean = ranges(start, end);
            if (withinRange) {
              const drift: number = cloth * ((end - start) / (last.time - first.time));
              const travel = new Map<AutoMovieHumanoidBone, IHumanTravel>();
              const clears: boolean = probes.every((probe, i): boolean => {
                let move: IHumanTravel | undefined = travel.get(probe.bone);
                if (move === undefined) {
                  move = travellers.get(probe.bone)!({ posture, start, end });
                  travel.set(probe.bone, move);
                }
                const clearance: number | undefined = AutoMovieEngineMotionBound.chainSpeed(
                  gap, [1, 1, move.turn], [drift, move.place, probe.lever],
                );
                if (clearance !== undefined) {
                  const options = { clearance, budget };
                  if (
                    surfaces.cloth.separated(vertices[i]!, options).certified &&
                    (start < clear ||
                      surfaces.entrance(probe.bone)?.separated(vertices[i]!, options).certified !== false)
                  )
                    return true;
                  if (clearance - gap > gap) return false;
                }
                // Further refinement below the film's spatial resolution cannot admit this span.
                return refuse(start, "the displayed glove passage lacks certified clearance");
              });
              if (clears) break;
            }
            const split: number = start + (end - start) / 2;
            if (split <= start || split >= end ||
              (!withinRange && end - start <= Math.min(HUMAN_KEY_FINEST, last.time - first.time) / 2))
              return refuse(start, withinRange
                ? "the displayed glove passage lacks certified clearance"
                : "the glove passage could not keep its prepared joints within the displayed range");
            end = split;
          }
          start = end;
        }
      }

      /** Bind moving positions while retaining each surface's index order. */
      function prepareSurfaces(positions: number[]): {
        cloth: IAutoMovieMeshSeparationQuery;
        entrance: (bone: AutoMovieHumanoidBone) => IAutoMovieMeshSeparationQuery | undefined;
      } {
        const cloth: IAutoMovieMeshSeparationQuery = prepareCloth(positions);
        const caps = new Map<AutoMovieHumanoidBone, IAutoMovieMeshSeparationQuery>();
        return {
          cloth,
          entrance(bone): IAutoMovieMeshSeparationQuery | undefined {
            const cap: readonly number[] | undefined = entrances.get(bone);
            if (cap === undefined) return undefined;
            const existing: IAutoMovieMeshSeparationQuery | undefined = caps.get(bone);
            if (existing !== undefined) return existing;
            let prepare = prepareCaps.get(bone);
            if (prepare === undefined) {
              prepare = AutoMovieEngineGeometry.prepareMeshSeparationQuery(vertexCount, cap);
              prepareCaps.set(bone, prepare);
            }
            const query: IAutoMovieMeshSeparationQuery = prepare(positions);
            caps.set(bone, query);
            return query;
          },
        };
      }
    },
  };
}
