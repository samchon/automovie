import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGeometry,
  AutoMovieEngineMotionBound,
  AutoMovieEnginePlanarRegion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieMesh,
  IAutoMovieMeshQueryBudget,
  IAutoMovieMeshSeparationQuery,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanReach,
  IAutoMoviePlanarPoint,
  IAutoMoviePropBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_KEY_FINEST } from "../../compose/prepared/HUMAN_KEY_FINEST";
import type { IHumanTravel } from "../../compose/prepared/IHumanTravel";
import { prepareTravelHumanBone } from "../../compose/prepared/prepareTravelHumanBone";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import type { IHumanGloveMaterialKey } from "./IHumanGloveMaterialKey";
import type { IHumanGloveProbe } from "./IHumanGloveProbe";
import { measureHumanThreadOpening } from "./measureHumanThreadOpening";
import { prepareHumanGloveJointBounds } from "./prepareHumanGloveJointBounds";

const vector: typeof AutoMovieEngineVector3 = AutoMovieEngineVector3;
const gap: number = AutoMovieEngineFilmTolerance.REFINEMENT;
const DIGITS: readonly Digit[] = ["thumb", "index", "middle", "ring", "little"];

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
  stalls, side, body, indices, clearance, samples, probes, palm, axis,
}: IProps): IStallPassage {
  const selected: Set<number> = new Set();
  const bone = HumanHand.prepareBone(side);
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
      const cap: number[] = capEntrance(seam, points);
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
    admit(tracks, read, clear): void {
      const ranges = prepareHumanGloveJointBounds(body, tracks);
      const travellers = new Map<AutoMovieHumanoidBone, ReturnType<typeof prepareTravelHumanBone>>();
      for (const { bone } of probes)
        if (!travellers.has(bone))
          travellers.set(bone, prepareTravelHumanBone(body, tracks, [], bone));
      const timeClear = samples.find(({ time }): boolean => time === clear)!;
      const clearPositions: number[] = timeClear.points.flatMap(vector.toTuple);
      const final: IAutoMovieMotionHumanPosture = read(clear);
      const budget: IAutoMovieMeshQueryBudget = { remaining: Number.MAX_SAFE_INTEGER };
      for (const stall of pockets) {
        const cavity: IAutoMovieMesh = mesh(clearPositions, [...stall.surface, ...stall.cap]);
        const winding = AutoMovieEngineGeometry.createMeshWindingQuery(
          cavity,
        );
        const separates = AutoMovieEngineGeometry.createMeshSeparationQuery(cavity);
        for (const probe of stall.solids) {
          const placed = AutoMovieEngineRigidTransform.preparePoint(probe.place(final));
          const centre = placed(vector.mean(probe.corners));
          if (!winding(vector.toTuple(centre)).inside ||
              !separates.separated(probe.corners.map(placed), { clearance: gap, budget }).certified)
            return refuse(stall.digit, "the displayed distal solid misses its named stall at clear");
        }
      }
      for (let index: number = 1; index < samples.length; ++index) {
        const first: IHumanGloveMaterialKey = samples[index - 1]!;
        const last: IHumanGloveMaterialKey = samples[index]!;
        let cloth: number = 0;
        for (const [i, point] of first.points.entries())
          cloth = Math.max(cloth, vector.distance(point, last.points[i]!));
        let start: number = first.time;
        while (start < last.time) {
          const fraction: number = (start - first.time) / (last.time - first.time);
          const positions: number[] = first.points.flatMap(
            (point, i) => vector.toTuple(vector.prepareLerp(point, last.points[i]!)(fraction)),
          );
          const readMesh: IAutoMovieMeshSeparationQuery =
            AutoMovieEngineGeometry.createMeshSeparationQuery(mesh(positions, indices));
          const caps: Map<AutoMovieHumanoidBone, IAutoMovieMeshSeparationQuery> = new Map();
          if (start >= clear)
            for (const { bone, cap } of pockets)
              caps.set(bone, AutoMovieEngineGeometry.createMeshSeparationQuery(mesh(positions, cap)));
          const posture: IAutoMovieMotionHumanPosture = read(start);
          const vertices: readonly IAutoMovieVector3[][] = probes.map(
            (probe): IAutoMovieVector3[] =>
              probe.corners.map(AutoMovieEngineRigidTransform.preparePoint(probe.place(posture))),
          );
          let end: number = last.time;
          for (;;) {
            const drift: number = cloth * ((end - start) / (last.time - first.time));
            const travel = new Map<AutoMovieHumanoidBone, IHumanTravel>();
            for (const [bone, move] of travellers)
              travel.set(bone, move({ posture, start, end }));
            const withinRange: boolean = ranges(start, end);
            if (withinRange && probes.every((probe, i): boolean => {
              const move: IHumanTravel = travel.get(probe.bone)!;
              const clearance: number | undefined = AutoMovieEngineMotionBound.chainSpeed(
                gap, [1, 1, move.turn], [drift, move.place, probe.lever],
              );
              if (clearance === undefined) return false;
              const options = { clearance, budget };
              if (!readMesh.separated(vertices[i]!, options).certified) return false;
              return caps.get(probe.bone)?.separated(vertices[i]!, options).certified ?? true;
            })) break;
            if (end - start <= Math.min(HUMAN_KEY_FINEST, last.time - first.time) / 2)
              return refuse(start, withinRange
                ? "the displayed glove passage lacks certified clearance"
                : "the glove passage could not keep its prepared joints within the displayed range");
            end = start + (end - start) / 2;
          }
          start = end;
        }
      }
    },
  };
}

type Digit = keyof IAutoMovieMotionHumanReach.IThreadGloveStalls;

interface IStall {
  digit: Digit;
  bone: AutoMovieHumanoidBone;
  surface: readonly number[];
  cap: readonly number[];
  solids: readonly IHumanGloveProbe[];
  near: number;
  far: number;
}

interface IProps {
  stalls: IAutoMovieMotionHumanReach.IThreadGloveStalls;
  side: AutoMovieHumanSide;
  body: IAutoMovieMotionHumanBody;
  indices: readonly number[];
  clearance: readonly IAutoMovieVector3[];
  samples: readonly IHumanGloveMaterialKey[];
  probes: readonly IHumanGloveProbe[];
  palm: IAutoMovieVector3;
  axis: IAutoMovieVector3;
}

interface IStallPassage {
  depth(
    place: (probe: IHumanGloveProbe) => ReturnType<IHumanGloveProbe["place"]>,
    minimum: number,
  ): number | undefined;
  admit(
    tracks: readonly IAutoMovieMotionHumanPreparedJoint[],
    read: (t: number) => IAutoMovieMotionHumanPosture,
    clear: number,
  ): void;
}

/** Close a cuff-side entrance with triangles opposite its selected cloth. */
function capEntrance(seam: readonly number[], points: readonly IAutoMovieVector3[]): number[] {
  const { normal, centre } = measureHumanThreadOpening(points);
  const edge: IAutoMovieVector3 = vector.subtract(points[1]!, points[0]!);
  const x: IAutoMovieVector3 = vector.normalize(vector.addScaled(edge, normal, -vector.dot(edge, normal)));
  const y: IAutoMovieVector3 = vector.cross(normal, x);
  const ring: IAutoMoviePlanarPoint[] = points.map((point): IAutoMoviePlanarPoint => {
    const q: IAutoMovieVector3 = vector.subtract(point, centre);
    return { x: vector.dot(q, x), y: vector.dot(q, y) };
  });
  const region = AutoMovieEnginePlanarRegion.triangulate({ outer: ring }, "glove stall");
  const cap: number[] = [];
  for (let at: number = 0; at < region.triangles.length; at += 3)
    for (const index of [at, at + 2, at + 1])
      cap.push(seam[region.sourceIndices[region.triangles[index]!]!]!);
  return cap;
}

function mesh(positions: number[], indices: readonly number[]): IAutoMovieMesh {
  return { positions, indices: [...indices], normals: null, uvs: null, skin: null };
}

function refuse(value: string | number, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance", axis: "opening", value, reason,
    fix: "stage five unobstructed stalls on the displayed digits' passage",
  });
}
