import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionImport,
  IAutoMovieTrack,
} from "@automovie/interface";

import type { IAutoMovieCameraImport } from "../../motion/IAutoMovieCameraImport";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../fault/ImportFault";
import { takePart } from "../fault/takePart";
import { accessorAt } from "../gltf/accessor/accessorAt";
import { readAccessor } from "../gltf/accessor/readAccessor";
import { admitAnimationValues } from "../gltf/animation/admitAnimationValues";
import type { IReadAnimationChannelProps } from "../gltf/animation/IReadAnimationChannelProps";
import { readAnimationChannel } from "../gltf/animation/readAnimationChannel";
import { integerIndex } from "../gltf/properties/integerIndex";
import { object } from "../gltf/properties/object";
import { optionalName } from "../gltf/properties/optionalName";
import { readRecords } from "../gltf/properties/readRecords";
import { readMotionParts } from "../gltf/readMotionParts";
import { motionInterpolation } from "../gltf/scene/motionInterpolation";
import type { IGltfMotionSource } from "../motion-import/gltf/IGltfMotionSource";
import { openGltfMotion } from "../motion-import/gltf/openGltfMotion";
import { recordMotionReading } from "../motion-import/recordMotionReading";

const CAMERA_POINTER_PATTERN: RegExp =
  /^\/cameras\/(0|[1-9]\d*)\/(perspective|orthographic)\/(yfov|aspectRatio|znear|zfar|xmag|ymag)$/u;

interface IParsedCameraEntry {
  readonly index: number;
  readonly id: string;
  readonly name: string | null;
  readonly lens: IAutoMovieCameraImport.ILens;
  readonly distortion: IAutoMovieCameraImport.IDistortion | null;
  readonly rate: IAutoMovieCameraImport.IFrameRate | null;
}

interface ICameraNodeRef {
  readonly nodeIndex: number;
  readonly cameraIndex: number;
}

/**
 * Reads glTF 2.0 / GLB camera declarations, hierarchical pose animations and
 * `KHR_animation_pointer` lens tracks while preserving source units (metres),
 * source keyframe clocks (seconds) and honest findings for any malformed or
 * unsupported part (#8802).
 *
 * @reference Khronos glTF 2.0 specification, section 3.10 "Cameras" & `KHR_animation_pointer`.
 */
export function readGltfCameraImport(
  bytes: Uint8Array,
  options: IAutoMovieMotionImport.IGltf = {},
): IAutoMovieCameraImport {
  const opened: IGltfMotionSource = openGltfMotion(bytes, options);
  const { structure, resources, findings }: IGltfMotionSource = opened;

  // Parse top-level glTF cameras[] and optional sensor/distortion/clock extras.
  const rawCameras: Record<string, unknown>[] = readRecords(
    structure.document.cameras,
    "cameras",
    findings,
  );
  const parsedCameras: Map<number, IParsedCameraEntry> = new Map();
  for (let i: number = 0; i < rawCameras.length; ++i) {
    const entry: IParsedCameraEntry | null = parseCameraEntry(
      rawCameras[i]!,
      i,
      findings,
    );
    if (entry !== null) parsedCameras.set(i, entry);
  }

  // Identify camera-bearing nodes and their ancestor chains so unrelated rig
  //    animation channels are never decoded.
  const cameraNodes: ICameraNodeRef[] = [];
  const cameraChainIndices: Set<number> = new Set();
  for (let nodeIndex: number = 0; nodeIndex < structure.nodes.length; ++nodeIndex) {
    const rawNode: unknown = structure.nodes[nodeIndex];
    if (typeof rawNode !== "object" || rawNode === null) continue;
    const rawCameraIndex: unknown = (rawNode as Record<string, unknown>).camera;
    if (rawCameraIndex === undefined) continue;

    const validCameraIndex: number | null = takePart(
      findings,
      (): number | null => {
        integerIndex(
          rawCameraIndex,
          rawCameras.length,
          `nodes[${nodeIndex}].camera`,
          true,
        );
        return rawCameraIndex as number;
      },
      null,
      "The node's camera reference was left out.",
    );
    if (validCameraIndex === null) continue;
    if (!parsedCameras.has(validCameraIndex)) continue;

    cameraNodes.push({ nodeIndex, cameraIndex: validCameraIndex });
    let walk: number | undefined = nodeIndex;
    while (walk !== undefined && !cameraChainIndices.has(walk)) {
      cameraChainIndices.add(walk);
      walk = structure.parentByIndex[walk];
    }
  }

  if (cameraNodes.length === 0) {
    return {
      reading: recordMotionReading("gltf", bytes, null, resources, findings),
      cameras: [],
      findings,
    };
  }

  // Read both kinds of channel in source order on the same accessor clock.
  const lenses: Map<number, Map<number, IAutoMovieCameraImport.ILensTrack[]>> = new Map();
  const { nodes, takes } = readMotionParts(
    structure,
    findings,
    cameraChainIndices,
    (props: IReadAnimationChannelProps): IAutoMovieTrack[] =>
      readCameraPointer(props, parsedCameras, cameraChainIndices, lenses),
  );

  const nodeById: Map<string, (typeof nodes)[number]> = new Map();
  for (const node of nodes) nodeById.set(node.id, node);

  // A camera owns its mutable tracks, even across common animated ancestors.
  const resolved: {
    readonly entry: IParsedCameraEntry;
    readonly nodeIndex: number;
    readonly cameraIndex: number;
    readonly targetNode: (typeof nodes)[number];
    readonly parentChain: IAutoMovieCameraImport.INodeRest[];
    readonly chainIds: ReadonlySet<string>;
  }[] = [];
  for (const { nodeIndex, cameraIndex: validCameraIndex } of cameraNodes) {
    const entry: IParsedCameraEntry | undefined = parsedCameras.get(validCameraIndex);
    if (entry === undefined) continue;
    const nodeId: string = `node_${nodeIndex}`;
    const targetNode = nodeById.get(nodeId);
    if (targetNode === undefined) continue;
    const parentChain: IAutoMovieCameraImport.INodeRest[] = [];
    const chainIds: Set<string> = new Set();
    let cursor: (typeof nodes)[number] | undefined = targetNode;
    while (cursor !== undefined && cursor.matrix === null) {
      parentChain.push({
        id: cursor.id,
        name: cursor.name,
        translation: { ...cursor.transform.translation },
        rotation: { ...cursor.transform.rotation },
        scale: { ...cursor.transform.scale },
      });
      chainIds.add(cursor.id);
      cursor = cursor.parent === null ? undefined : nodeById.get(cursor.parent);
    }
    if (cursor !== undefined) {
      findings.push({
        path: `nodes[${nodeIndex}].camera`,
        reason: `The camera was left out because nodes[${cursor.index}].matrix cannot be represented by its pose tracks.`,
      });
      continue;
    }
    parentChain.reverse();
    resolved.push({
      entry,
      nodeIndex,
      cameraIndex: validCameraIndex,
      targetNode,
      parentChain,
      chainIds,
    });
  }
  // Index the actual occurrences, including cameras sharing a declaration.
  const byNode: Map<string, number[]> = new Map();
  const byCamera: Map<number, number[]> = new Map();
  const matchedTracks: IAutoMovieTrack[][] = [];
  const lensSources: IAutoMovieCameraImport.ILensTrack[][] = [];
  const selected: Map<number, number> = new Map();
  for (const [index, { chainIds, cameraIndex }] of resolved.entries()) {
    for (const id of chainIds) {
      const owners: number[] | undefined = byNode.get(id);
      if (owners) owners.push(index);
      else byNode.set(id, [index]);
    }
    const owners: number[] | undefined = byCamera.get(cameraIndex);
    if (owners) owners.push(index);
    else byCamera.set(cameraIndex, [index]);
    matchedTracks.push([]);
    lensSources.push([]);
  }
  for (const [index, take] of takes.entries()) {
    const skipped: Set<number> = new Set();
    const accept: (camera: number) => boolean = (camera: number): boolean => {
      const first: number | undefined = selected.get(camera);
      if (first === undefined) selected.set(camera, index);
      else if (first !== index) {
        if (!skipped.has(camera)) {
          skipped.add(camera);
          findings.push({
            path: `animations[${index}]`,
            reason: `Camera node ${resolved[camera]!.nodeIndex} uses animations[${first}]. This separate take was left out.`,
          });
        }
        return false;
      }
      return true;
    };
    for (const track of take.tracks) {
      if (track.channel.kind !== "node" || track.channel.path === "weights") continue;
      for (const camera of byNode.get(track.channel.node) ?? [])
        if (accept(camera)) matchedTracks[camera]!.push(track);
    }
    for (const [id, tracks] of lenses.get(index) ?? [])
      for (const camera of byCamera.get(id) ?? [])
        if (accept(camera)) lensSources[camera] = tracks;
  }
  const trackUses: Map<IAutoMovieTrack, number> = new Map();
  const timesUses: Map<readonly number[], Set<number>> = new Map();
  for (let camera: number = 0; camera < matchedTracks.length; ++camera) {
    for (const track of matchedTracks[camera]!) {
      trackUses.set(track, (trackUses.get(track) ?? 0) + 1);
      let users: Set<number> | undefined = timesUses.get(track.times);
      if (users === undefined) {
        users = new Set();
        timesUses.set(track.times, users);
      }
      users.add(camera);
    }
  }
  const lensTrackUses: Map<IAutoMovieCameraImport.ILensTrack, number> = new Map();
  for (let camera: number = 0; camera < lensSources.length; ++camera) {
    for (const track of lensSources[camera]!) {
      lensTrackUses.set(
        track,
        (lensTrackUses.get(track) ?? 0) + 1,
      );
      let users: Set<number> | undefined = timesUses.get(track.times);
      if (users === undefined) {
        users = new Set();
        timesUses.set(track.times, users);
      }
      users.add(camera);
    }
  }

  const cameras: IAutoMovieCameraImport.ICamera[] = [];
  const reportedDistortion: Set<number> = new Set();
  for (let camera: number = 0; camera < resolved.length; ++camera) {
    const { entry, nodeIndex, cameraIndex: validCameraIndex, targetNode, parentChain } =
      resolved[camera]!;
    const nodeId: string = `node_${nodeIndex}`;

    const sharedTimes: Map<readonly number[], number[]> = new Map();
    const poseTracks: IAutoMovieTrack[] = [];
    for (const track of matchedTracks[camera]!) {
      const uses: number = timesUses.get(track.times)?.size ?? 1;
      let times: number[] = track.times;
      if (uses > 1) {
        let copy: number[] | undefined = sharedTimes.get(track.times);
        if (copy === undefined) {
          copy = track.times.slice();
          sharedTimes.set(track.times, copy);
        }
        times = copy;
      }
      if ((trackUses.get(track) ?? 1) === 1) {
        if (times !== track.times) track.times = times;
        poseTracks.push(track);
      } else {
        poseTracks.push({
          ...track,
          channel: { ...track.channel },
          times,
          values: track.values.slice(),
        });
      }
    }

    const lensTracks: readonly IAutoMovieCameraImport.ILensTrack[] =
      isolateLensTracks(
        lensSources[camera]!,
        lensTrackUses,
        timesUses,
        sharedTimes,
      );

    const keyTimeSet: Set<number> = new Set();
    const seen: Set<readonly number[]> = new Set();
    for (const tracks of [poseTracks, lensTracks])
      for (const { times } of tracks) {
        if (seen.has(times)) continue;
        seen.add(times);
        for (const t of times) keyTimeSet.add(t);
      }
    const keyTimes: number[] = [...keyTimeSet].sort(
      (a: number, b: number): number => a - b,
    );
    const startSeconds: number = keyTimes.length > 0 ? keyTimes[0]! : 0;
    const endSeconds: number =
      keyTimes.length > 0 ? keyTimes[keyTimes.length - 1]! : 0;

    if (
      entry.distortion !== null &&
      hasNonzeroDistortion(entry.distortion) &&
      !reportedDistortion.has(validCameraIndex)
    ) {
      reportedDistortion.add(validCameraIndex);
      findings.push({
        path: `cameras[${validCameraIndex}].extras.distortion`,
        reason:
          "Brown-Conrady lens distortion coefficients were preserved as source data because rectilinear Film projection does not warp pixels.",
      });
    }

    const sharedCamera: boolean = byCamera.get(validCameraIndex)!.length > 1;
    cameras.push({
      id: entry.id,
      name: entry.name,
      nodeId,
      nodeName: targetNode.name,
      type: entry.lens.type,
      units: "metres",
      clock: {
        unit: "seconds",
        startSeconds,
        endSeconds,
        keyTimes,
        rate:
          entry.rate === null
            ? null
            : sharedCamera
              ? { ...entry.rate }
              : entry.rate,
      },
      restLens: sharedCamera ? { ...entry.lens } : entry.lens,
      lensTracks,
      distortion:
        entry.distortion === null
          ? null
          : sharedCamera
            ? { ...entry.distortion }
            : entry.distortion,
      parentChain,
      poseTracks,
    });
  }

  return {
    reading: recordMotionReading("gltf", bytes, null, resources, findings),
    cameras,
    findings,
  };
}

function isolateLensTracks(
  tracks: readonly IAutoMovieCameraImport.ILensTrack[],
  trackUses: ReadonlyMap<IAutoMovieCameraImport.ILensTrack, number>,
  timesUses: ReadonlyMap<readonly number[], ReadonlySet<number>>,
  sharedTimes: Map<readonly number[], number[]>,
): readonly IAutoMovieCameraImport.ILensTrack[] {
  return tracks.map((track): IAutoMovieCameraImport.ILensTrack => {
    const timesUsers: number = timesUses.get(track.times)?.size ?? 1;
    let times: readonly number[] = track.times;
    if (timesUsers > 1) {
      let copy: number[] | undefined = sharedTimes.get(track.times);
      if (copy === undefined) {
        copy = track.times.slice();
        sharedTimes.set(track.times, copy);
      }
      times = copy;
    }
    const trackUsers: number = trackUses.get(track) ?? 1;
    if (trackUsers === 1 && times === track.times) return track;
    return {
      property: track.property,
      times,
      values: trackUsers === 1 ? track.values : track.values.slice(),
      interpolation: track.interpolation,
    };
  });
}

function parseCameraEntry(
  raw: Record<string, unknown>,
  index: number,
  findings: IAutoMovieGltfInspection.IFinding[],
): IParsedCameraEntry | null {
  const path: string = `cameras[${index}]`;
  function derived(value: number, property: string): number | null {
    if (value > 0 && value < Infinity) return value;
    findings.push({
      path: `${path}.perspective`,
      reason: `The derived ${property} is outside the positive finite range and was left out.`,
    });
    return null;
  }
  const name: string | null = optionalName(raw.name, path, findings);
  const type: unknown = raw.type;
  const extras: Record<string, unknown> | null =
    typeof raw.extras === "object" &&
    raw.extras !== null &&
    !Array.isArray(raw.extras)
      ? (raw.extras as Record<string, unknown>)
      : null;

  const sensorHeightMm: number | null = readOptionalPositive(
    extras?.sensorHeightMm,
    `${path}.extras.sensorHeightMm`,
    findings,
  );
  const declaredSensorWidthMm: number | null = readOptionalPositive(
    extras?.sensorWidthMm,
    `${path}.extras.sensorWidthMm`,
    findings,
  );
  const shiftXMm: number =
    readOptionalSigned(extras?.shiftXMm, `${path}.extras.shiftXMm`, findings) ??
    0;
  const shiftYMm: number =
    readOptionalSigned(extras?.shiftYMm, `${path}.extras.shiftYMm`, findings) ??
    0;
  const distortion: IAutoMovieCameraImport.IDistortion | null = readDistortion(
    extras?.distortion,
    `${path}.extras.distortion`,
    findings,
  );
  const rate: IAutoMovieCameraImport.IFrameRate | null = readFrameRate(
    extras?.clock,
    `${path}.extras.clock`,
    findings,
  );

  if (type === "perspective") {
    const persp: Record<string, unknown> | null = takePart(
      findings,
      (): Record<string, unknown> =>
        object(raw.perspective, `${path}.perspective`),
      null,
      "The perspective camera was left out.",
    );
    if (persp === null) return null;

    const yfov: number | null = readRequiredPositive(
      persp.yfov,
      `${path}.perspective.yfov`,
      findings,
    );
    const znear: number | null = readRequiredPositive(
      persp.znear,
      `${path}.perspective.znear`,
      findings,
    );
    if (yfov === null || yfov >= Math.PI || znear === null) {
      if (yfov !== null && yfov >= Math.PI) {
        findings.push({
          path: `${path}.perspective.yfov`,
          reason: "Perspective yfov must be less than pi radians; camera was left out.",
        });
      }
      return null;
    }

    const declaredAspect: number | null = readOptionalPositive(
      persp.aspectRatio,
      `${path}.perspective.aspectRatio`,
      findings,
    );
    const zfar: number | null = readOptionalPositive(
      persp.zfar,
      `${path}.perspective.zfar`,
      findings,
    );
    if (zfar !== null && zfar <= znear) {
      findings.push({
        path: `${path}.perspective.zfar`,
        reason: "Perspective zfar must exceed znear; camera was left out.",
      });
      return null;
    }

    const aspectRatio: number | null =
      declaredAspect !== null
        ? declaredAspect
        : declaredSensorWidthMm !== null && sensorHeightMm !== null
          ? derived(declaredSensorWidthMm / sensorHeightMm, "aspect ratio")
          : null;
    const sensorWidthMm: number | null =
      declaredSensorWidthMm !== null
        ? declaredSensorWidthMm
        : sensorHeightMm !== null && aspectRatio !== null
          ? derived(sensorHeightMm * aspectRatio, "sensor width")
          : null;
    const focalLengthMm: number | null =
      sensorHeightMm !== null
        ? derived(sensorHeightMm / (2 * AutoMovieGeometryMath.tan(yfov / 2)), "focal length")
        : null;

    return {
      index,
      id: `camera_${index}`,
      name,
      lens: {
        type: "perspective",
        yfov,
        aspectRatio,
        xmag: null,
        ymag: null,
        znear,
        zfar,
        sensorHeightMm,
        sensorWidthMm,
        focalLengthMm,
        shiftXMm,
        shiftYMm,
      },
      distortion,
      rate,
    };
  }

  if (type === "orthographic") {
    const ortho: Record<string, unknown> | null = takePart(
      findings,
      (): Record<string, unknown> =>
        object(raw.orthographic, `${path}.orthographic`),
      null,
      "The orthographic camera was left out.",
    );
    if (ortho === null) return null;

    const xmag: number | null = readRequiredPositive(
      ortho.xmag,
      `${path}.orthographic.xmag`,
      findings,
    );
    const ymag: number | null = readRequiredPositive(
      ortho.ymag,
      `${path}.orthographic.ymag`,
      findings,
    );
    const znear: number | null = readNonNegative(
      ortho.znear,
      `${path}.orthographic.znear`,
      findings,
    );
    const zfar: number | null = readRequiredPositive(
      ortho.zfar,
      `${path}.orthographic.zfar`,
      findings,
    );
    if (
      xmag === null ||
      ymag === null ||
      znear === null ||
      zfar === null ||
      zfar <= znear
    ) {
      if (znear !== null && zfar !== null && zfar <= znear) {
        findings.push({
          path: `${path}.orthographic.zfar`,
          reason: "Orthographic zfar must exceed znear; camera was left out.",
        });
      }
      return null;
    }

    const aspectRatio: number = xmag / ymag;
    if (!(aspectRatio > 0 && aspectRatio < Infinity)) {
      findings.push({
        path: `${path}.orthographic`,
        reason: "The orthographic aspect ratio is outside the positive finite range. The camera was left out.",
      });
      return null;
    }
    return {
      index,
      id: `camera_${index}`,
      name,
      lens: {
        type: "orthographic",
        yfov: null,
        aspectRatio,
        xmag,
        ymag,
        znear,
        zfar,
        sensorHeightMm,
        sensorWidthMm: declaredSensorWidthMm,
        focalLengthMm: null,
        shiftXMm,
        shiftYMm,
      },
      distortion,
      rate,
    };
  }

  findings.push({
    path: `${path}.type`,
    reason: `Unsupported camera type ${JSON.stringify(type)}; camera was left out.`,
  });
  return null;
}

function readCameraPointer(
  props: IReadAnimationChannelProps,
  cameras: ReadonlyMap<number, IParsedCameraEntry>,
  ancestors: ReadonlySet<number>,
  lenses: Map<number, Map<number, IAutoMovieCameraImport.ILensTrack[]>>,
): IAutoMovieTrack[] {
  const { structure, path, take, samplers, moved, findings } = props;
  const channel: Record<string, unknown> = object(props.channel, path);
  const target: Record<string, unknown> = object(channel.target, `${path}.target`);
  const at: string = `${path}.target.extensions.KHR_animation_pointer`;
  if (target.path !== "pointer" || target.node !== undefined)
    throw new ImportFault(`${path}.target`, "An animation pointer requires path pointer and no node.");
  const extensions: Record<string, unknown> = object(target.extensions, `${path}.target.extensions`);
  const pointer: unknown = object(extensions.KHR_animation_pointer, at).pointer;
  if (typeof pointer !== "string")
    throw new ImportFault(`${at}.pointer`, "Expected an animation pointer.");
  const pose: RegExpExecArray | null =
    /^\/nodes\/(0|[1-9]\d*)\/(translation|rotation|scale)$/u.exec(pointer);
  if (pose) {
    const node: number = Number(pose[1]);
    integerIndex(node, structure.nodes.length, `${at}.pointer`, true);
    if (!ancestors.has(node)) return [];
    return [readAnimationChannel({
      ...props,
      channel: { ...channel, target: { node, path: pose[2] } },
    })];
  }
  const match: RegExpExecArray | null = CAMERA_POINTER_PATTERN.exec(pointer);
  if (!match)
    throw new ImportFault(`${at}.pointer`, `Unsupported camera pointer ${JSON.stringify(pointer)}.`);
  const id: number = Number(match[1]);
  const kind: string = match[2]!;
  const property: IAutoMovieCameraImport.ILensTrack["property"] =
    match[3]! as IAutoMovieCameraImport.ILensTrack["property"];
  const entry: IParsedCameraEntry | undefined = cameras.get(id);
  const raw: unknown = (structure.document.cameras as unknown[] | undefined)?.[id];
  if (
    !entry || entry.lens.type !== kind ||
    (kind === "perspective"
      ? property === "xmag" || property === "ymag"
      : property === "yfov" || property === "aspectRatio") ||
    entry.lens[property] === null ||
    object(object(raw, at)[kind], at)[property] !== entry.lens[property]
  )
    throw new ImportFault(`${at}.pointer`, `No admitted lens property at ${pointer}.`);
  if (moved.has(pointer))
    throw new ImportFault(path, `An earlier channel already moves ${pointer}.`);
  integerIndex(channel.sampler, samplers.length, `${path}.sampler`, true);
  const index: number = channel.sampler as number;
  const samplerPath: string = `${props.samplerPath}[${index}]`;
  const sampler: Record<string, unknown> = object(samplers[index], samplerPath);
  const interpolation: IAutoMovieTrack["interpolation"] = motionInterpolation(
    sampler.interpolation, `${samplerPath}.interpolation`, findings,
  );
  const times: number[] = props.clock(sampler.input, `${samplerPath}.input`);
  const output: string = `${samplerPath}.output`;
  const accessor: Record<string, unknown> = accessorAt(
    structure.source.accessors, sampler.output, output,
  );
  if (accessor.type !== "SCALAR" || accessor.componentType !== 5126 || accessor.normalized === true)
    throw new ImportFault(output, "Camera lens track output must be a float SCALAR accessor.");
  const cubic: boolean = interpolation === "cubicspline";
  const count: number = times.length * (cubic ? 3 : 1);
  if (accessor.count !== count)
    throw new ImportFault(output, `Expected ${count} scalar lens values for ${times.length} keys.`);
  const values: number[] = Array.from(readAccessor(structure.source, sampler.output as number));
  admitAnimationValues(values, output);
  const zero: boolean = kind === "orthographic" && property === "znear";
  for (let place: number = cubic ? 1 : 0; place < values.length; place += cubic ? 3 : 1) {
    const value: number = values[place]!;
    if ((zero ? value >= 0 : value > 0) && (property !== "yfov" || value < Math.PI))
      continue;
    throw new ImportFault(output, `Invalid ${property} sample at ${place}.`);
  }
  moved.add(pointer);
  let group: Map<number, IAutoMovieCameraImport.ILensTrack[]> | undefined = lenses.get(take);
  if (!group) {
    group = new Map();
    lenses.set(take, group);
  }
  const list: IAutoMovieCameraImport.ILensTrack[] = group.get(id) ?? [];
  list.push({ property, times, values, interpolation });
  group.set(id, list);
  return [];
}

function readRequiredPositive(
  value: unknown,
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): number | null {
  if (typeof value === "number" && value > 0 && value < Infinity) return value;
  findings.push({
    path,
    reason: "Expected a positive number.",
  });
  return null;
}

function readNonNegative(
  value: unknown,
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): number | null {
  if (typeof value === "number" && value >= 0 && value < Infinity) return value;
  findings.push({
    path,
    reason: "Expected a non-negative number.",
  });
  return null;
}

function readOptionalPositive(
  value: unknown,
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): number | null {
  if (value === undefined || value === null) return null;
  return readRequiredPositive(value, path, findings);
}

function readOptionalSigned(
  value: unknown,
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value === "number" && Math.abs(value) < Infinity) return value;
  findings.push({ path, reason: "Expected a finite signed number." });
  return null;
}

function readDistortion(
  value: unknown,
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieCameraImport.IDistortion | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "object" || Array.isArray(value)) {
    findings.push({ path, reason: "Expected a distortion coefficient object." });
    return null;
  }
  const rec = value as Record<string, unknown>;
  const k1: number = readOptionalSigned(rec.k1, `${path}.k1`, findings) ?? 0;
  const k2: number = readOptionalSigned(rec.k2, `${path}.k2`, findings) ?? 0;
  const p1: number = readOptionalSigned(rec.p1, `${path}.p1`, findings) ?? 0;
  const p2: number = readOptionalSigned(rec.p2, `${path}.p2`, findings) ?? 0;
  const k3: number = readOptionalSigned(rec.k3, `${path}.k3`, findings) ?? 0;
  return { k1, k2, p1, p2, k3 };
}

function readFrameRate(
  value: unknown,
  path: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieCameraImport.IFrameRate | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "object" || Array.isArray(value)) {
    findings.push({ path, reason: "Expected a rational clock object." });
    return null;
  }
  const rec = value as Record<string, unknown>;
  const numerator: unknown = rec.numerator;
  const denominator: unknown = rec.denominator;
  if (
    typeof numerator === "number" &&
    typeof denominator === "number" &&
    Number.isInteger(numerator) &&
    Number.isInteger(denominator) &&
    numerator > 0 &&
    denominator > 0
  ) {
    return { numerator, denominator };
  }
  findings.push({
    path,
    reason: "Clock frame rate requires positive integer numerator and denominator.",
  });
  return null;
}

function hasNonzeroDistortion(d: IAutoMovieCameraImport.IDistortion): boolean {
  return d.k1 !== 0 || d.k2 !== 0 || d.p1 !== 0 || d.p2 !== 0 || d.k3 !== 0;
}
