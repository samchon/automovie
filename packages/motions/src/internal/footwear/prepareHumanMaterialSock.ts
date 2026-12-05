import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGeometry,
  AutoMovieEnginePhysics,
  AutoMovieEnginePlanarGeometry,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMeshPhysicalSource,
  IAutoMovieMeshPiece,
  IAutoMovieMeshRayCaster,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanReach,
  IAutoMoviePropBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import { preparePlacePreparedBone } from "../prepared-track-sampling/preparePlacePreparedBone";
import { frameHumanSurface } from "../reference-frames/frameHumanSurface";
import { measureHumanThreadOpening } from "../apparel/overhead/measureHumanThreadOpening";
import type { ISockFaceProbe } from "./ISockFaceProbe";
import type { ISockObservedSolid } from "./ISockObservedSolid";
import type { SockFaceClearance } from "./SockFaceClearance";
import { prepareSockFaceClearance } from "./prepareSockFaceClearance";
import { sockFaceBoundsGap } from "./sockFaceBoundsGap";

/** The engine's vector operations. */
const vector: typeof AutoMovieEngineVector3 = AutoMovieEngineVector3;

/** The film's site tolerance, metres. */
const site: number = AutoMovieEngineFilmTolerance.SITE;

/** The identity placement. */
const identity: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Fit a seated foot along the sole entrance of a separately held cloth sock.
 * Align to the opening as in Clegg et al., Animating Human Dressing, §5.1.
 * The leg changes alone, and the independent cloth retains its grip.
 */
export function prepareHumanMaterialSock<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IThread<Instant>,
  material: IAutoMovieMotionHumanReach.IThreadSockMaterial<Instant>,
  { ready, opening, clear, end }: ISockTimes,
): IAutoMovieMotionHumanPreparedPart {
  const { body, entry, offset } = context;
  const { limb } = props;
  if (limb !== "leftLeg" && limb !== "rightLeg")
    refuse("limb", limb, "a sock passage moves one leg");
  const side: AutoMovieHumanSide = limb === "leftLeg" ? "left" : "right";
  const opposite: AutoMovieHumanSide = side === "left" ? "right" : "left";
  if (entry.base.kind !== "seated" || context.carrier !== undefined ||
      !entry.feet[opposite].planted)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base", axis: "base", value: entry.base.kind,
      reason: "sock insertion needs a stationary seat and a planted opposite foot",
      fix: "enter seated with the opposite foot bearing on the floor",
    });
  if (props.direction === "off" || props.held !== undefined)
    refuse("opening", props.opening, "use the prior material solve to hold the sock open for insertion");
  if (offset < 0 || offset + end > material.end)
    refuse("times", offset + end, "the sock insertion must fit inside the prepared film span");

  const domain: IAutoMovieMotionHumanProp.ISoftDomain | undefined =
    context.prop(props.garment).prop.soft;
  if (domain === undefined || "lattice" in domain || domain.rims?.[props.opening] === undefined)
    refuse("opening", props.opening, "name a cuff boundary on the indexed sock cloth");
  const marker: number = domain.rims[props.opening]!;
  if (!domain.anchors.some(({ particle, binding }): boolean =>
    particle === marker && binding?.kind === "actor-bone" && binding.actor !== context.subject &&
    (binding.bone === "leftHand" || binding.bone === "rightHand")))
    refuse("opening", props.opening, "pin the named cuff particle to a separate holder's hand");
  if (domain.anchors.some(({ binding }): boolean =>
    binding?.kind === "actor-bone" && binding.actor === context.subject) ||
    domain.colliders.some((collider): boolean =>
      collider.kind === "body-capsule" && collider.actor === context.subject))
    refuse("opening", props.opening, "solve the sock independently of the wearer");
  const cuff: readonly number[] = readCuff(domain, marker);
  const samples: ISockSample[] = prepareSamples(
    domain,
    material.sock.particles,
    offset,
    [0, ready, opening, clear, end],
  );
  const atOpening: ISockSample = samples.find(
    ({ time }): boolean => time === opening,
  )!;
  const rim: IAutoMovieVector3[] = cuff.map(
    (index): IAutoMovieVector3 => atOpening.points[index]!,
  );
  const measured: IAutoMovieMotionHumanReach.IThreadOpening = measureHumanThreadOpening(
    rim,
  );
  const chamber: IAutoMovieVector3 = vector.subtract(
    vector.mean(atOpening.points),
    measured.centre,
  );
  const axis: IAutoMovieVector3 = vector.dot(chamber, measured.normal) < 0
    ? vector.scale(measured.normal, -1)
    : measured.normal;
  const edge: IAutoMovieVector3 = vector.subtract(rim[1]!, rim[0]!);
  const tangent: IAutoMovieVector3 = vector.normalize(
    vector.addScaled(edge, axis, -vector.dot(edge, axis)),
  );
  const frame: IAutoMovieRigidTransform = frameHumanSurface(
    measured.centre,
    vector.cross(axis, tangent),
    axis,
  );
  const relative: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
    AutoMovieEngineRigidTransform.prepareRelative(frame);
  const project: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
    AutoMovieEngineRigidTransform.prepareLocalPoint(frame);
  for (const sample of samples) sample.points = sample.points.map(project);
  let first: number = Infinity;
  let last: number = -Infinity;
  for (const { time, points } of samples) {
    const outline: IAutoMovieVector3[] = cuff.map(
      (index): IAutoMovieVector3 => points[index]!,
    );
    const plane: number[] = outline.map(({ z }): number => z);
    first = Math.min(first, ...plane);
    last = Math.max(last, ...plane);
    if (first < -site || last > site ||
        !AutoMovieEnginePlanarGeometry.pointInPolygon({ x: 0, y: 0 }, outline) ||
        !AutoMovieEnginePlanarGeometry.polygonIsSimple(outline))
      refuse("opening", offset + time, "the cuff must stay open across the straight toe passage");
    if (points.some(({ z }): boolean => z < -site))
      refuse("opening", offset + time, "the sock folds behind the cuff into the approach");
  }

  const home: IAutoMovieRigidTransform = preparePlacePreparedBone(body, `${side}Foot`)(
    entry.posture,
  );
  const { position: ankle, rotation } = home;
  const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
  const readToe: SoleSite = prepareSoleSite(
    body,
    body.surfaces.sockets[`toe${suffix}`],
  );
  const readHeel: SoleSite = prepareSoleSite(
    body,
    body.surfaces.sockets[`heel${suffix}`],
  );
  const worldToe: IAutoMovieVector3 = readToe(entry.posture);
  const worldHeel: IAutoMovieVector3 = readHeel(entry.posture);
  const toe: IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareLocalPoint(home)(
    worldToe,
  );
  const forward: IAutoMovieVector3 = vector.subtract(worldToe, worldHeel);
  if (vector.dot(axis, forward) <= site)
    refuse("opening", props.opening, "stage the sock ahead of the seated toe");
  const probes: ISockProbe[] = prepareProbes(body, side, relative);
  const foot: ISockProbe[] = probes.filter(
    ({ part }): boolean => part !== "shin",
  );
  if (!["shin", "foot", "toe"].every((part): boolean => probes.some((probe): boolean => probe.part === part)))
    refuse("limb", limb, "supply physical geometry for the foot, articulated toes and shin");
  const initialFoot: IAutoMoviePropBox[] = foot.map(
    (probe): IAutoMoviePropBox => probe.read(entry.posture).bounds,
  );
  const toeOffset: IAutoMovieVector3 = vector.subtract(worldToe, ankle);
  const initialToe: IAutoMovieVector3 = project(worldToe);
  const rear: number = first - Math.max(...initialFoot.map(({ max }): number => max.z)) + initialToe.z - 2 * site;
  const inside: number = last - Math.min(...initialFoot.map(({ min }): number => min.z)) + initialToe.z + 2 * site;
  const approach: number = initialToe.z > rear ? ready / 2 : 0;
  const bend: IAutoMovieVector3 = preparePlacePreparedBone(body, `${side}LowerLeg`)(
    entry.posture,
  ).position;
  const targets: ISockTarget[] = [{ cue: "entry", time: 0, point: ankle }];
  if (approach > 0) targets.push({
    cue: "retreat", time: approach, point: vector.addScaled(ankle, axis, rear - initialToe.z),
  });
  for (const [cue, time, depth] of [["ready", ready, rear], ["opening", opening, 0], ["clear", clear, inside]] as const)
    targets.push({ cue, time, point: vector.subtract(vector.addScaled(measured.centre, axis, depth), toeOffset) });
  let track: IAutoMovieMotionHumanPreparedLimb;
  try {
    track = prepareHumanLimbTrack({
      body, limb, start: 0, end, command: "AutoMovieMotionHumanReach.thread",
      ...(context.work === undefined ? {} : { work: context.work }),
      keys: targets.map(({ time, point }) => ({
        type: time === opening ? "pass" : "stop",
        time, pose: entry.pose,
        goal: { point, rotation, bend, contact: toe, reach: "exact" },
        retainFittedWrist: true,
      })),
    });
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal) || error.kind !== "reach") throw error;
    const key: string | undefined = /^keys\[(\d+)\]/u.exec(error.axis)?.[1];
    const target: ISockTarget | undefined = key === undefined
      ? undefined
      : targets[Number(key)];
    if (target === undefined) throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: error.kind,
      axis: error.axis,
      value: target.point,
      feasible: error.feasible,
      reason: `${error.reason} at the sock ${target.cue} cue (film second ${offset + target.time})`,
      fix: error.fix,
    });
  }
  verifyPassage(context, track, probes, samples, cuff, domain.indices, {
    ready,
    opening,
    clear,
    approach,
    first,
    last,
    readToe,
    readHeel,
    project,
  });
  return prepareHumanPart({
    tracks: [track],
    events: [
      { name: "opening", time: opening },
      { name: "clear", time: clear },
    ],
  });
}

/** Read the sole contact from its displayed owner, including toe articulation. */
function prepareSoleSite(body: IAutoMovieMotionHumanBody, site: IAutoMovieHumanoidSurfaces.IFrame): SoleSite {
  const place: ReturnType<typeof preparePlacePreparedBone> = preparePlacePreparedBone(
    body,
    site.bone,
  );
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    AutoMovieEngineRigidTransform.preparePoint(place(posture))(site.point);
}

/** The indexed material has one connected, capped chamber and one open edge loop. */
function readCuff(domain: IAutoMovieMotionHumanProp.IIndexedSoftCloth, marker: number): readonly number[] {
  const vertices: number[] = domain.mass.map((_, index): number => index);
  const pieces: IAutoMovieMeshPiece[] = AutoMovieEngineGeometry.measureMeshPieces(
    {
      positions: domain.rest,
      indices: domain.indices,
      normals: null,
      uvs: null,
      skin: null,
      physicalVertices: {
        sources: vertices.map(
          (id): IAutoMovieMeshPhysicalSource => ({ domain: domain.id, id }),
        ),
        vertices,
      },
    },
    true,
  );
  const loops: number[][] | null | undefined = pieces[0]?.boundaryCycles;
  const cuff: number[] | undefined = loops?.[0];
  if (pieces.length !== 1 || loops?.length !== 1 || !cuff?.includes(marker))
    refuse("opening", marker, "the sock needs one connected chamber with the cuff as its sole opening");
  return cuff;
}

/** Read the film keys which bound the material's linear interpolation. */
function prepareSamples(
  domain: IAutoMovieMotionHumanProp.IIndexedSoftCloth,
  read: IAutoMovieMotionHumanReach.IThreadSock["particles"],
  offset: number,
  cues: readonly number[],
): ISockSample[] {
  const end: number = cues[cues.length - 1]!;
  const step: number = domain.solver.fixedStepDuration;
  const times: Set<number> = new Set(cues);
  for (let k: number = Math.floor(offset / step) + 1; k * step < offset + end; ++k)
    if (k * step > offset) times.add(k * step - offset);
  return [...times].sort((a, b): number => a - b).map((time): ISockSample => {
    const packed: readonly number[] = read(offset + time);
    return {
      time,
      points: domain.mass.map(
        (_, i): IAutoMovieVector3 => ({
          x: packed[3 * i]!,
          y: packed[3 * i + 1]!,
          z: packed[3 * i + 2]!,
        }),
      ),
    };
  });
}

/** Bind each of the body's native shin, foot and toe solids to its posed bone. */
function prepareProbes(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  relative: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative>,
): ISockProbe[] {
  return body.colliders.segments.flatMap(({ bone, offset, rotation, shapes }): ISockProbe[] => {
    if (bone !== `${side}LowerLeg` && bone !== `${side}Foot` && bone !== `${side}Toes`) return [];
    const posedBone: AutoMovieHumanoidBone = bone as AutoMovieHumanoidBone;
    const frame: ReturnType<typeof preparePlacePreparedBone> = preparePlacePreparedBone(body, posedBone);
    const local: IAutoMovieRigidTransform = { position: offset, rotation };
    const part: ISockProbe["part"] = bone === `${side}LowerLeg` ? "shin" : bone === `${side}Foot` ? "foot" : "toe";
    return shapes.map((shape): ISockProbe => {
      const geometry: ShapeContact = AutoMovieEnginePhysics.prepareShapeContact(shape);
      const interior: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(shape.transform)(
        shape.kind === "hull" ? vector.mean(shape.points) : identity.position,
      );
      return {
        part, bone: posedBone, id: shape.id, geometry,
        placeSolid: AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape),
        read(posture: IAutoMovieMotionHumanPosture): IPlacedSolid {
          const pose: IAutoMovieRigidTransform =
            AutoMovieEngineRigidTransform.prepareCompose(relative(frame(posture)))(local);
          return {
            pose, bounds: geometry.bounds(pose),
            interior: AutoMovieEngineRigidTransform.preparePoint(pose)(interior),
          };
        },
      };
    });
  });
}

/** Check the displayed limb against the cloth intervals and the capped volume. */
function verifyPassage(
  { body, entry, offset }: IAutoMovieMotionHumanActionContext,
  track: IAutoMovieMotionHumanPreparedLimb,
  probes: readonly ISockProbe[],
  samples: readonly ISockSample[],
  cuff: readonly number[],
  indices: number[],
  { ready, opening, clear, approach, first, last, readToe, readHeel, project }: ISockPassage,
): void {
  const lay: ReturnType<typeof prepareLayPreparedLimb> = prepareLayPreparedLimb(
    body,
    track,
  );
  const certify: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk> =
    AutoMovieEnginePhysics.preparePhysicalShapeGjk(
      AutoMovieEngineFilmTolerance.REFINEMENT,
    );
  const faces: number[][] = Array.from(
    { length: indices.length / 3 },
    (_, index): number[] => indices.slice(index * 3, index * 3 + 3),
  );
  // Place the displayed foot at a second and hold it to that second's cue.
  function observe(time: number): ISockObservation {
    const posture: IAutoMovieMotionHumanPosture = lay(time, [], entry.posture);
    const front: IAutoMovieVector3 = project(readToe(posture));
    const back: IAutoMovieVector3 = project(readHeel(posture));
    const solids: IPlacedSolid[] = probes.map(({ read }): IPlacedSolid =>
      read(posture),
    );
    if (time === opening && (vector.length(front) > site || back.z >= first))
      refuse("opening", offset + time, "the displayed toe must reach the cuff before the heel");
    for (const [index, probe] of probes.entries()) {
      if (probe.part === "shin") continue;
      if (time === ready && solids[index]!.bounds.max.z >= first)
        refuse("opening", offset + time, "align the whole foot outside the cuff at ready");
      if (time >= clear && (solids[index]!.bounds.min.z <= last || back.z <= last))
        refuse("opening", offset + time, "the displayed heel and toe must lie fully past the cuff at clear");
    }
    return { front, back, solids };
  }
  let previous: ISockSample = samples[0]!;
  let prior: ISockObservation = observe(previous.time);
  for (const sample of samples) {
    const next: ISockObservation = sample === previous
      ? prior
      : observe(sample.time);
    const times: number[] = sample === previous
      ? []
      : [(previous.time + sample.time) / 2];
    if (previous.time < approach && approach < sample.time) times.push(approach);
    const observations: readonly ISockObservation[] = sample === previous
      ? [next]
      : [prior, ...times.map(observe), next];
    const occupied: IAutoMoviePropBox[] = probes.map(
      (_, index): IAutoMoviePropBox =>
        join(
          observations.map(
            ({ solids }): IAutoMoviePropBox => solids[index]!.bounds,
          ),
        ),
    );
    for (const [face, triangle] of faces.entries()) {
      const endpoints: IAutoMovieVector3[] = triangle.flatMap((index): IAutoMovieVector3[] =>
        [previous.points[index]!, sample.points[index]!]);
      const sweep: IAutoMoviePropBox = enclose(endpoints);
      let clearance: SockFaceClearance | undefined;
      for (const [index, box] of occupied.entries()) {
        if (sockFaceBoundsGap(sweep, box) >= AutoMovieEngineFilmTolerance.REFINEMENT)
          continue;
        const read: SockFaceClearance = (clearance ??=
          prepareSockFaceClearance(endpoints, sweep, certify));
        const probe: ISockProbe = probes[index]!;
        for (const observation of observations) {
          const limb: IPlacedSolid = observation.solids[index]!;
          const distance: number | undefined = read(probe, limb);
          if (distance !== undefined && distance < -AutoMovieEngineFilmTolerance.RIGID)
            refuse("opening", distance, `sock face ${face} leaves insufficient clearance for ${probe.bone}/${probe.id} at film second ${offset + sample.time}`);
        }
      }
    }
    if (sample.time >= clear) {
      const rim: IAutoMovieVector3[] = cuff.map(
        (index): IAutoMovieVector3 => sample.points[index]!,
      );
      const ray: IAutoMovieMeshRayCaster = AutoMovieEngineGeometry.createMeshRayCaster(
        {
          positions: sample.points.flatMap(vector.toTuple),
          indices,
          normals: null,
          uvs: null,
          skin: null,
        },
      );
      // The cuff closes the shell for the membership test. A rearward ray
      // crosses that cap alone. A forward hit verifies the closed toe end.
      for (const point of [next.front, next.back, ...next.solids.flatMap(({ interior }, index): IAutoMovieVector3[] =>
        probes[index]!.part === "shin" ? [] : [interior])]) {
        const origin: readonly number[] = vector.toTuple(point);
        if (!AutoMovieEnginePlanarGeometry.pointInPolygon(point, rim) ||
            ray.blocked(origin, [0, 0, -1], Infinity) ||
            !ray.blocked(origin, [0, 0, 1], Infinity))
          refuse("opening", offset + sample.time, "the displayed foot must stay within the sock's closed chamber");
      }
    }
    previous = sample;
    prior = next;
  }
}

/** Bound the endpoint triangles or observed solid boxes in the passage frame. */
function enclose(points: readonly IAutoMovieVector3[]): IAutoMoviePropBox {
  return {
    min: {
      x: Math.min(...points.map(({ x }): number => x)),
      y: Math.min(...points.map(({ y }): number => y)),
      z: Math.min(...points.map(({ z }): number => z)),
    },
    max: {
      x: Math.max(...points.map(({ x }): number => x)),
      y: Math.max(...points.map(({ y }): number => y)),
      z: Math.max(...points.map(({ z }): number => z)),
    },
  };
}

/** Bound several boxes in one. */
function join(boxes: readonly IAutoMoviePropBox[]): IAutoMoviePropBox {
  return enclose(
    boxes.flatMap(({ min, max }): IAutoMovieVector3[] => [min, max]),
  );
}

/** Refuse a sock passage the staged cloth or cues do not admit. */
function refuse(axis: string, value: string | number, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "stage a clear sock chamber with a separately held cuff",
  });
}

/** The sock passage's cues in action seconds. */
interface ISockTimes {
  /** The foot lies whole outside the cuff. */
  ready: number;

  /** The toe reaches the cuff. */
  opening: number;

  /** The heel and toe lie past the cuff. */
  clear: number;

  /** The action ends. */
  end: number;
}

/** The cloth's particles at one action second, in the passage frame. */
interface ISockSample {
  /** The action second. */
  time: number;

  /** The particles' positions. */
  points: IAutoMovieVector3[];
}

/** One ankle stop or pass of the foot's track. */
interface ISockTarget {
  /** The cue the target serves. */
  cue: "entry" | "retreat" | "ready" | "opening" | "clear";

  /** The action second. */
  time: number;

  /** The ankle, world metres. */
  point: IAutoMovieVector3;
}

/** One native shin, foot or toe solid bound to its posed bone. */
interface ISockProbe extends ISockFaceProbe {
  /** The limb part the solid belongs to. */
  part: "shin" | "foot" | "toe";

  /** The bone carrying the solid. */
  bone: AutoMovieHumanoidBone;

  /** The solid's collider ID. */
  id: string;

  /** Place the solid at a posture in the passage frame. */
  read(posture: IAutoMovieMotionHumanPosture): IPlacedSolid;
}

/** A placed limb solid with a point inside it. */
interface IPlacedSolid extends ISockObservedSolid {
  /** A point inside the solid, passage frame. */
  interior: IAutoMovieVector3;
}

/** The displayed foot at one action second, in the passage frame. */
interface ISockObservation {
  /** The toe's sole site. */
  front: IAutoMovieVector3;

  /** The heel's sole site. */
  back: IAutoMovieVector3;

  /** Every probe's placed solid, in probe order. */
  solids: IPlacedSolid[];
}

/** The cues and passage-frame readings the passage check needs. */
interface ISockPassage extends Pick<ISockTimes, "ready" | "opening" | "clear"> {
  /** The end of the foot's retreat, or zero without one. */
  approach: number;

  /** The cuff plane's least depth over the passage. */
  first: number;

  /** The cuff plane's greatest depth over the passage. */
  last: number;

  /** Read the toe's sole site, world metres. */
  readToe: SoleSite;

  /** Read the heel's sole site, world metres. */
  readHeel: SoleSite;

  /** Carry a world point into the passage frame. */
  project(point: IAutoMovieVector3): IAutoMovieVector3;
}

/** Read a sole site at a posture, world metres. */
type SoleSite = (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3;

/** A solid's exact contact geometry. */
type ShapeContact = ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>;
