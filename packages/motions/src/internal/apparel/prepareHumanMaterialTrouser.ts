import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEnginePlanarGeometry,
  AutoMovieEngineProp,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePlanarPoint,
  IAutoMoviePropBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanLimbTrack } from "../../internal/prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPerformanceSoftRims } from "../human-performance-reading/prepareHumanPerformanceSoftRims";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import { preparePlacePreparedBone } from "../prepared-track-sampling/preparePlacePreparedBone";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { measureHumanThreadOpening } from "./overhead/measureHumanThreadOpening";

/**
 * Thread one foot through successively aligned waist and cuff openings.
 *
 * Clegg et al., Animating Human Dressing (2015), §§5.1 and 6, align the
 * seated foot with the waistband and then with its own leg opening.
 * Prepare only the straight corridor admitted by the prior cloth solve.
 */
export function prepareHumanMaterialTrouser<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IThread<Instant>,
  material: IAutoMovieMotionHumanReach.IThreadTrouserMaterial<Instant>,
  times: ITrouserTimes,
): IAutoMovieMotionHumanPreparedPart {
  const { body, entry, offset } = context;
  const { trouser } = material;
  const { ready, opening, crossing, clear, end } = times;
  if (props.limb !== "leftLeg" && props.limb !== "rightLeg")
    refuse("parameter", "limb", props.limb, "a trouser passage moves one leg");
  if (entry.base.kind !== "seated" || context.carrier !== undefined)
    refuse("base", "base", entry.base.kind, "the trouser passage requires a stationary seated entry");
  if (props.direction === "off" || props.held !== undefined)
    refuse("affordance", "opening", props.opening, "don the trousers with the grip already in the material solve");
  if (offset < 0 || offset + end > material.end)
    refuse("parameter", "times", end, "place the whole course inside the prepared material span");

  const domain = context.prop(props.garment).prop.soft;
  if (domain === undefined || "lattice" in domain || props.opening === trouser.cuff ||
    domain.rims?.[props.opening] === undefined || domain.rims[trouser.cuff] === undefined)
    refuse("affordance", "opening", props.opening, "name distinct waist and cuff rims on the indexed cloth");
  const waistMarker: number = domain.rims[props.opening]!;
  if (!domain.anchors.some(({ particle, binding }): boolean =>
    particle === waistMarker && binding?.kind === "actor-bone" &&
    (binding.bone === "leftHand" || binding.bone === "rightHand")))
    refuse("affordance", "opening", props.opening, "bind the named waistband particle to the holding hand");

  const side: AutoMovieHumanSide = props.limb === "leftLeg" ? "left" : "right";
  const legBones: ReadonlySet<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>(
    [`${side}UpperLeg`, `${side}LowerLeg`, `${side}Foot`, `${side}Toes`],
  );
  if (domain.anchors.some(({ binding }): boolean => binding?.kind === "actor-bone" &&
    binding.actor === context.subject && legBones.has(binding.bone)) ||
    domain.colliders.some((collider): boolean => collider.kind === "body-capsule" &&
      collider.actor === context.subject &&
      (legBones.has(collider.capsule.from) || legBones.has(collider.capsule.to))))
    refuse("affordance", "opening", props.opening, "solve the trouser opening independently of the threading leg");

  const rims: ReadonlyMap<string, readonly number[]> = prepareHumanPerformanceSoftRims(
    domain,
  )!;
  const waistIndices: readonly number[] = rims.get(props.opening)!;
  const cuffIndices: readonly number[] = rims.get(trouser.cuff)!;
  if (cuffIndices.includes(waistMarker))
    refuse("affordance", "opening", trouser.cuff, "the cuff must be a different material boundary from the waistband");
  const waistAtOpening: readonly number[] = trouser.particles(offset + opening);
  const cuffAtCrossing: readonly number[] = trouser.particles(
    offset + crossing,
  );
  const waist = measureHumanThreadOpening(
    waistIndices.map((index) => vertex(waistAtOpening, index)),
  );
  const cuffRim: readonly IAutoMovieVector3[] = cuffIndices.map((index) =>
    vertex(cuffAtCrossing, index),
  );
  const cuff = measureHumanThreadOpening(cuffRim);
  const vector: typeof AutoMovieEngineVector3 = AutoMovieEngineVector3;
  const forwardFromWaist: IAutoMovieVector3 = vector.subtract(
    cuff.centre,
    waist.centre,
  );
  const axis: IAutoMovieVector3 =
    vector.dot(cuff.normal, forwardFromWaist) >= 0
      ? cuff.normal
      : vector.scale(cuff.normal, -1);
  const alignment: number = vector.dot(axis, waist.normal);
  const separation: number = vector.dot(
    vector.subtract(waist.centre, cuff.centre),
    waist.normal,
  );
  const inlet: number = separation / alignment;
  if (vector.dot(cuff.normal, waist.normal) >= 0 || inlet >= 0)
    refuse("affordance", "opening", props.opening, "the waist must face outward before the selected cuff");

  const { ankle, rotation } = entry.feet[side];
  const toes: number | undefined = entry.posture.joints[`${side}Toes`]?.[0];
  const toe: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "toe")(
    toes,
  );
  const heel: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "heel")();
  const localForward: IAutoMovieVector3 = vector.subtract(toe, heel);
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    localForward,
  );
  if (vector.dot(axis, forward) <= 0)
    refuse("affordance", "opening", trouser.cuff, "stage the cuff ahead of the seated foot");
  const localCentre: IAutoMovieVector3 = vector.mean([toe, heel]);
  const offsetFromAnkle: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    localCentre,
  );
  const depth: number = body.measure.footLength / 2 + AutoMovieEngineFilmTolerance.SITE;
  const through = (distance: number): IAutoMovieVector3 =>
    vector.subtract(
      vector.addScaled(cuff.centre, axis, distance),
      offsetFromAnkle,
    );
  const aligned: IAutoMovieVector3 = through(inlet - depth);
  const back: number = vector.dot(vector.subtract(aligned, ankle), axis);
  // A foot starting below the cloth first backs away from the waistband.
  // It then lifts on the entry side instead of cutting diagonally through it.
  const retreat: number | undefined = back < 0 ? ready / 2 : undefined;
  const project = prepareProjection(
    cuff.centre,
    axis,
    vector.subtract(cuffRim[1]!, cuffRim[0]!),
  );
  const sampleTimes: number[] = [
    0,
    ready,
    opening,
    crossing,
    clear,
    end,
    ...(retreat === undefined ? [] : [retreat]),
  ];
  const step: number = domain.solver.fixedStepDuration;
  for (let index: number = Math.floor(offset / step) + 1; index * step < offset + end; ++index) {
    const time: number = index * step - offset;
    if (time > 0 && time < end) sampleTimes.push(time);
  }
  const samples: number[] = [...new Set(sampleTimes)].sort(
    (a: number, b: number): number => a - b,
  );
  const clothKeys: Map<number, readonly number[]> = new Map(
    samples.map((time): readonly [number, readonly number[]] => [
      time,
      time === opening
        ? waistAtOpening
        : time === crossing
          ? cuffAtCrossing
          : trouser.particles(offset + time),
    ]),
  );
  const tube: ITrouserTube = prepareTube(
    domain.indices,
    waistIndices,
    cuffIndices,
    project,
    offset,
    clothKeys,
  );

  const bend: IAutoMovieVector3 =
    preparePlacePreparedBone(body, `${side}LowerLeg`)(entry.posture).position;
  const keys: [number, IAutoMovieVector3][] = [[0, ankle]];
  if (retreat !== undefined)
    keys.push([retreat, vector.addScaled(ankle, axis, back)]);
  keys.push(
    [ready, aligned],
    [opening, through(inlet)],
    [crossing, through(0)],
    [clear, through(depth)],
  );
  const track = prepareHumanLimbTrack({
    body,
    limb: props.limb,
    start: 0,
    end,
    command: "AutoMovieMotionHumanReach.thread",
    ...(context.work === undefined ? {} : { work: context.work }),
    keys: keys.map(([time, point], i) => ({
      type: i === 0 || time === retreat || i === keys.length - 1
        ? "stop"
        : "pass",
      time,
      pose: entry.pose,
      goal: { point, rotation, bend, contact: localCentre, reach: "exact" },
      retainFittedWrist: true,
    })),
  });
  const lay = prepareLayPreparedLimb(body, track);
  const placeFoot = preparePlacePreparedBone(body, `${side}Foot`);
  const probes = body.colliders.segments
    .filter(({ bone }): boolean => bone === `${side}LowerLeg` || bone === `${side}Foot` || bone === `${side}Toes`)
    .flatMap(({ bone, offset, rotation, shapes }) => {
      const frame = preparePlacePreparedBone(body, bone as AutoMovieHumanoidBone);
      const local: IAutoMovieRigidTransform = { position: offset, rotation };
      return shapes.map((shape) => {
        const prepared: ShapeContact = AutoMovieEnginePhysics.prepareShapeContact(shape);
        const segment = AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape);
        const { min, max } = prepared.bounds(IDENTITY);
        const corners: IAutoMovieVector3[] = [min.x, max.x].flatMap((x: number) =>
          [min.y, max.y].flatMap((y: number) =>
            [min.z, max.z].map((z: number): IAutoMovieVector3 => ({ x, y, z }))));
        return {
          bone, id: shape.id,
          clearance(posture: IAutoMovieMotionHumanPosture, faceAt: FaceAt): IWallGap {
            const transform: IAutoMovieRigidTransform =
              AutoMovieEngineRigidTransform.prepareCompose(frame(posture))(local);
            const point = AutoMovieEngineRigidTransform.preparePoint(transform);
            const projected: IAutoMovieVector3[] = corners.map((corner): IAutoMovieVector3 => project(point(corner)));
            if (withinTube(projected, tube)) return { gap: Infinity };
            const shapeBox: IAutoMoviePropBox = emptyBox();
            for (const corner of projected) addToBox(shapeBox, corner);
            let nearest: IWallGap = { gap: Infinity };
            let bounds: IAutoMoviePhysicalShapeBounds.IResult | undefined;
            let readSegment: ReturnType<typeof segment> | undefined;
            for (const [index, wallBox] of tube.walls.entries()) {
              if (!AutoMovieEngineProp.propBoundsOverlap(shapeBox, wallBox)) continue;
              const face: IObservedFace = faceAt(index);
              let gap: number = Infinity;
              if (face.geometry === undefined) {
                readSegment ??= segment(transform);
                for (const [edge, from] of face.points.entries())
                  gap = Math.min(gap, readSegment(from, face.points[(edge + 1) % 3]!));
              } else {
                bounds ??= prepared.bounds(transform);
                gap = AutoMovieEnginePhysics.readShapePairContact(
                  prepared, face.geometry, transform, face.pose,
                  [bounds, face.bounds],
                ).distance;
              }
              if (gap < nearest.gap) nearest = { gap, face: index };
            }
            return nearest;
          },
        };
      });
    });
  if (probes.length === 0)
    refuse("affordance", "limb", props.limb, "the threading leg needs physical shapes for its clearance");
  const checks: number[] = samples.flatMap((time, index) =>
    index === 0 ? [time] : [(samples[index - 1]! + time) / 2, time],
  );
  const keyPoints: ReadonlyMap<number, IAutoMovieVector3> = new Map(keys);
  const footMisses: { time: number; distance: number; heading: number }[] = [];
  const blocked: IWallMiss[] = [];
  for (const time of checks) {
    const posture: IAutoMovieMotionHumanPosture = lay(time, [], entry.posture);
    const faceAt: FaceAt = prepareFaceRead(
      tube.triangles,
      () => clothKeys.get(time) ?? trouser.particles(offset + time),
    );
    const point: IAutoMovieVector3 | undefined = keyPoints.get(time);
    if (point !== undefined) {
      const foot: IAutoMovieRigidTransform = placeFoot(posture);
      const observed: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(foot)(
        localCentre,
      );
      const distance: number = vector.distance(
        observed,
        vector.add(point, offsetFromAnkle),
      );
      const heading: number = vector.dot(
        axis,
        AutoMovieEngineQuaternion.rotateVector(foot.rotation, localForward),
      );
      if (distance > AutoMovieEngineFilmTolerance.SITE || heading <= 0)
        footMisses.push({ time, distance, heading });
    }
    for (const probe of probes) {
      const contact: IWallGap = probe.clearance(posture, faceAt);
      if (contact.gap < -AutoMovieEngineFilmTolerance.RIGID)
        blocked.push({ time: offset + time, bone: probe.bone, shape: probe.id, ...contact });
    }
  }
  const wallMisses = {
    first: blocked[0],
    last: blocked.at(-1),
    count: blocked.length,
  };
  if (footMisses.length !== 0)
    refuse("reach", "times", { footMisses, wallMisses }, "the displayed foot cannot cross the trouser openings toe first");
  if (blocked.length !== 0) {
    const first = blocked[0]!;
    const last = blocked.at(-1)!;
    refuse(
      "affordance",
      "opening",
      wallMisses,
      `the displayed leg intersects the cloth at ${blocked.length} checks: ${first.bone}/${first.shape} at face ${first.face}, ${first.gap.toFixed(4)} m at ${first.time.toFixed(3)} s; last ${last.bone}/${last.shape} at face ${last.face}, ${last.gap.toFixed(4)} m at ${last.time.toFixed(3)} s`,
    );
  }
  return prepareHumanPart({
    tracks: [track],
    events: [
      { name: "opening", time: opening },
      { name: "cuff", time: crossing },
      { name: "clear", time: clear },
    ],
  });
}

/** Find a cylinder the material walls leave open between its linear steps. */
function prepareTube(
  indices: readonly number[],
  waist: readonly number[],
  cuff: readonly number[],
  project: Projection,
  offset: number,
  clothKeys: ReadonlyMap<number, readonly number[]>,
): ITrouserTube {
  const origin: IAutoMoviePlanarPoint = { x: 0, y: 0 };
  const polygon: typeof AutoMovieEnginePlanarGeometry = AutoMovieEnginePlanarGeometry;
  let radius: number = Infinity;
  let min: number = Infinity;
  let max: number = -Infinity;
  const triangles: number[][] = Array.from(
    { length: indices.length / 3 },
    (_, i): number[] => indices.slice(i * 3, i * 3 + 3),
  );
  const walls: IAutoMoviePropBox[] = triangles.map(emptyBox);
  let prior: { vertices: readonly IAutoMovieVector3[]; margin: number } | undefined;
  for (const [time, positions] of clothKeys) {
    const vertices: IAutoMovieVector3[] = [];
    let travel: number = 0;
    for (let i: number = 0; i < positions.length / 3; ++i) {
      const point: IAutoMovieVector3 = project(vertex(positions, i));
      const previous: IAutoMovieVector3 | undefined = prior?.vertices[i];
      if (previous !== undefined)
        travel = Math.max(travel, Math.hypot(point.x - previous.x, point.y - previous.y));
      vertices.push(point);
      min = Math.min(min, point.z);
      max = Math.max(max, point.z);
    }
    if (!polygon.pointInPolygon(origin, waist.map((index) => vertices[index]!)) ||
      !polygon.pointInPolygon(origin, cuff.map((index) => vertices[index]!)))
      refuse("affordance", "opening", offset + time, "the selected cuff line must stay inside both openings");
    let margin: number = Infinity;
    for (const [i, face] of triangles.entries()) {
      const wall: IAutoMoviePropBox = walls[i]!;
      const triangle: IAutoMovieVector3[] = face.map((index: number) => {
        const point: IAutoMovieVector3 = vertices[index]!;
        addToBox(wall, point);
        return { x: point.x, y: point.y, z: 0 };
      });
      if (polygon.pointInPolygon(origin, triangle)) margin = 0;
      for (const [edge, first] of triangle.entries()) {
        const last: IAutoMovieVector3 = triangle[(edge + 1) % 3]!;
        margin = Math.min(margin, AutoMovieEngineMath.preparePointSegmentDistance(first, last)({ x: 0, y: 0, z: 0 }));
      }
    }
    // Every projected triangle moves by at most the greatest movement of its
    // vertices. The nearer linear endpoint is at most half an interval away.
    radius = Math.min(radius, Math.min(margin, prior?.margin ?? margin) - travel / 2);
    prior = { vertices, margin };
  }
  if (radius <= AutoMovieEngineFilmTolerance.SITE)
    refuse("affordance", "opening", radius, "the cloth walls leave no clear straight trouser passage");
  const margin: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  for (const wall of walls) {
    addToBox(wall, {
      x: wall.min.x - margin,
      y: wall.min.y - margin,
      z: wall.min.z - margin,
    });
    addToBox(wall, {
      x: wall.max.x + margin,
      y: wall.max.y + margin,
      z: wall.max.z + margin,
    });
  }
  return { min, max, radius, walls, triangles };
}

/**
 * Resolve possible contacts against posed triangles after the swept face
 * broad phase (JoltPhysics 7f019b7, CollideConvexVsTriangles.cpp). A prism
 * thicker by the film's refinement supplies a solid convex support map.
 */
function prepareFaceRead(
  indices: readonly (readonly number[])[],
  read: () => readonly number[],
): FaceAt {
  let positions: readonly number[] | undefined;
  const faces: (IObservedFace | undefined)[] = [];
  const vector: typeof AutoMovieEngineVector3 = AutoMovieEngineVector3;
  return (index: number): IObservedFace => {
    const cached: IObservedFace | undefined = faces[index];
    if (cached !== undefined) return cached;
    positions ??= read();
    const points: IAutoMovieVector3[] = indices[index]!.map((i) =>
      vertex(positions!, i),
    );
    const [a, b, c] = points;
    const normal: IAutoMovieVector3 = vector.cross(
      vector.subtract(b!, a!),
      vector.subtract(c!, a!),
    );
    if (vector.length(normal) === 0) return (faces[index] = { points });
    const depth: IAutoMovieVector3 = vector.scale(
      vector.normalize(normal),
      AutoMovieEngineFilmTolerance.REFINEMENT / 2,
    );
    const centre: IAutoMovieVector3 = vector.mean(points);
    const geometry: ShapeContact = AutoMovieEnginePhysics.prepareShapeContact({
      id: `cloth-face-${index}`,
      material: "cloth",
      kind: "hull",
      transform: IDENTITY,
      points: points.flatMap((point) => {
        const local: IAutoMovieVector3 = vector.subtract(point, centre);
        return [vector.add(local, depth), vector.subtract(local, depth)];
      }),
    });
    const pose: IAutoMovieRigidTransform = {
      position: centre,
      rotation: IDENTITY.rotation,
    };
    return (faces[index] = { geometry, pose, bounds: geometry.bounds(pose) });
  };
}

function emptyBox(): IAutoMoviePropBox {
  return {
    min: { x: Infinity, y: Infinity, z: Infinity },
    max: { x: -Infinity, y: -Infinity, z: -Infinity },
  };
}

function addToBox(box: IAutoMoviePropBox, point: IAutoMovieVector3): void {
  box.min.x = Math.min(box.min.x, point.x);
  box.min.y = Math.min(box.min.y, point.y);
  box.min.z = Math.min(box.min.z, point.z);
  box.max.x = Math.max(box.max.x, point.x);
  box.max.y = Math.max(box.max.y, point.y);
  box.max.z = Math.max(box.max.z, point.z);
}

/** Read one world-space physical particle from the packed cloth sample. */
function vertex(points: readonly number[], index: number): IAutoMovieVector3 {
  const position: number = index * 3;
  return {
    x: points[position]!,
    y: points[position + 1]!,
    z: points[position + 2]!,
  };
}

/** Read the cloth corridor's radial and axial coordinates. */
function prepareProjection(origin: IAutoMovieVector3, axis: IAutoMovieVector3, edge: IAutoMovieVector3): Projection {
  const vector: typeof AutoMovieEngineVector3 = AutoMovieEngineVector3;
  const x: IAutoMovieVector3 = vector.normalize(
    vector.addScaled(edge, axis, -vector.dot(edge, axis)),
  );
  const y: IAutoMovieVector3 = vector.cross(axis, x);
  return (point: IAutoMovieVector3): IAutoMovieVector3 => {
    const relative: IAutoMovieVector3 = vector.subtract(point, origin);
    return {
      x: vector.dot(relative, x),
      y: vector.dot(relative, y),
      z: vector.dot(relative, axis),
    };
  };
}

/** Bound the collider box after clipping away the parts outside the cloth's span. */
function withinTube(corners: readonly IAutoMovieVector3[], tube: ITrouserTube): boolean {
  let radius: number = 0;
  for (const [index, start] of corners.entries()) {
    if (start.z >= tube.min && start.z <= tube.max)
      radius = Math.max(radius, Math.hypot(start.x, start.y));
    for (const bit of [1, 2, 4]) {
      if ((index & bit) !== 0) continue;
      const end: IAutoMovieVector3 = corners[index | bit]!;
      for (const plane of [tube.min, tube.max]) {
        if ((start.z < plane) === (end.z < plane)) continue;
        const fraction: number = (plane - start.z) / (end.z - start.z);
        radius = Math.max(radius, Math.hypot(
          start.x + (end.x - start.x) * fraction,
          start.y + (end.y - start.y) * fraction,
        ));
      }
    }
  }
  return radius + AutoMovieEngineFilmTolerance.SITE <= tube.radius;
}

function refuse(
  kind: "parameter" | "base" | "affordance" | "reach",
  axis: string,
  value: unknown,
  reason: string,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind,
    axis,
    value,
    reason,
    fix: "stage a reachable seated foot and hold a clear waistband and cuff in sequence",
  });
}

type Projection = (point: IAutoMovieVector3) => IAutoMovieVector3;
type ShapeContact = ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>;
type FaceAt = (index: number) => IObservedFace;

interface IWallGap {
  gap: number;
  face?: number;
}

interface IWallMiss extends IWallGap {
  time: number;
  bone: string;
  shape: string;
}

type IObservedFace = {
  geometry?: never;
  points: readonly IAutoMovieVector3[];
} | {
  geometry: ShapeContact;
  pose: IAutoMovieRigidTransform;
  bounds: IAutoMoviePhysicalShapeBounds.IResult;
};

interface ITrouserTimes {
  ready: number;
  opening: number;
  crossing: number;
  clear: number;
  end: number;
}

interface ITrouserTube {
  min: number;
  max: number;
  radius: number;
  walls: readonly IAutoMoviePropBox[];
  triangles: readonly (readonly number[])[];
}

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
