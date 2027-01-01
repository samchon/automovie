import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionImport,
  IAutoMovieTrack,
} from "@automovie/interface";

import type { IAutoMovieCameraImport } from "../../motion/IAutoMovieCameraImport";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../fault/ImportFault";
import { takePart } from "../fault/takePart";
import type { IGltfStructure } from "../gltf/IGltfStructure";
import { accessorAt } from "../gltf/accessor/accessorAt";
import { readAccessor } from "../gltf/accessor/readAccessor";
import { readAnimationTimes } from "../gltf/animation/readAnimationTimes";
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
  /^\/cameras\/(\d+)\/(perspective|orthographic)\/(yfov|aspectRatio|znear|zfar|xmag|ymag)$/u;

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

  // 1. Parse top-level glTF cameras[] and optional sensor/distortion/clock extras.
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

  // 2. Identify camera-bearing nodes and their ancestor chains so unrelated rig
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

  // 3. Parse KHR_animation_pointer lens tracks before readMotionParts so we know
  //    which pointer channels belong to cameras and avoid spurious node-channel faults.
  const lensTracksByCamera: Map<number, IAutoMovieCameraImport.ILensTrack[]> =
    new Map();
  const consumedPointerPaths: Set<string> = new Set();
  readCameraLensTracks(
    structure,
    parsedCameras,
    lensTracksByCamera,
    consumedPointerPaths,
    findings,
  );

  if (cameraNodes.length === 0) {
    return {
      reading: recordMotionReading("gltf", bytes, null, resources, findings),
      cameras: [],
      findings,
    };
  }

  // 4. Reuse Exchange's standard node hierarchy and pose animation reader, restricted
  //    to nodes in camera ancestor chains.
  const motionFindings: IAutoMovieGltfInspection.IFinding[] = [];
  const { nodes, takes } = readMotionParts(
    structure,
    motionFindings,
    cameraChainIndices,
  );
  for (const finding of motionFindings) {
    if (
      consumedPointerPaths.has(finding.path) ||
      (finding.path.endsWith(".target") &&
        consumedPointerPaths.has(finding.path.slice(0, -".target".length)))
    ) {
      continue;
    }
    findings.push(finding);
  }

  const nodeById: Map<string, (typeof nodes)[number]> = new Map();
  for (const node of nodes) nodeById.set(node.id, node);

  // 5. Assemble one ICamera per node referencing a valid camera declaration.
  // Each camera owns its mutable tracks and nested records; only tracks and
  // clock arrays shared by nodes of the same camera are copied per camera.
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
    while (cursor !== undefined) {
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
  const matchedTracks: IAutoMovieTrack[][] = resolved.map(
    ({ chainIds }): IAutoMovieTrack[] => {
      const list: IAutoMovieTrack[] = [];
      for (const take of takes) {
        for (const track of take.tracks) {
          if (
            track.channel.kind === "node" &&
            chainIds.has(track.channel.node) &&
            track.channel.path !== "weights"
          )
            list.push(track);
        }
      }
      return list;
    },
  );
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
  const nodesPerCamera: Map<number, number> = new Map();
  for (const { cameraIndex } of resolved)
    nodesPerCamera.set(cameraIndex, (nodesPerCamera.get(cameraIndex) ?? 0) + 1);
  const lensSources: readonly (readonly IAutoMovieCameraImport.ILensTrack[])[] =
    resolved.map(({ cameraIndex }): readonly IAutoMovieCameraImport.ILensTrack[] =>
      lensTracksByCamera.get(cameraIndex) ?? [],
    );
  const lensTrackUses: Map<IAutoMovieCameraImport.ILensTrack, number> = new Map();
  const lensTimesUses: Map<readonly number[], Set<number>> = new Map();
  for (let camera: number = 0; camera < lensSources.length; ++camera) {
    for (const track of lensSources[camera]!) {
      lensTrackUses.set(
        track,
        (lensTrackUses.get(track) ?? 0) + 1,
      );
      let users: Set<number> | undefined = lensTimesUses.get(track.times);
      if (users === undefined) {
        users = new Set();
        lensTimesUses.set(track.times, users);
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
        lensTimesUses,
      );

    const keyTimeSet: Set<number> = new Set();
    for (const track of poseTracks) {
      for (const t of track.times) keyTimeSet.add(t);
    }
    for (const track of lensTracks) {
      for (const t of track.times) keyTimeSet.add(t);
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

    const sharedCamera: boolean = (nodesPerCamera.get(validCameraIndex) ?? 1) > 1;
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
): readonly IAutoMovieCameraImport.ILensTrack[] {
  const sharedTimes: Map<readonly number[], number[]> = new Map();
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
          ? declaredSensorWidthMm / sensorHeightMm
          : null;
    const sensorWidthMm: number | null =
      declaredSensorWidthMm !== null
        ? declaredSensorWidthMm
        : sensorHeightMm !== null && aspectRatio !== null
          ? sensorHeightMm * aspectRatio
          : null;
    const focalLengthMm: number | null =
      sensorHeightMm !== null
        ? sensorHeightMm / (2 * AutoMovieGeometryMath.tan(yfov / 2))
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

    return {
      index,
      id: `camera_${index}`,
      name,
      lens: {
        type: "orthographic",
        yfov: null,
        aspectRatio: xmag / ymag,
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

function readCameraLensTracks(
  structure: IGltfStructure,
  parsedCameras: ReadonlyMap<number, IParsedCameraEntry>,
  tracksByCamera: Map<number, IAutoMovieCameraImport.ILensTrack[]>,
  consumedPointerPaths: Set<string>,
  findings: IAutoMovieGltfInspection.IFinding[],
): void {
  for (let animIdx: number = 0; animIdx < structure.animations.length; ++animIdx) {
    const rawAnim: unknown = structure.animations[animIdx];
    if (typeof rawAnim !== "object" || rawAnim === null) continue;
    const anim = rawAnim as Record<string, unknown>;
    const animPath: string = `animations[${animIdx}]`;
    const channels: unknown[] = Array.isArray(anim.channels) ? anim.channels : [];
    const samplers: unknown[] = Array.isArray(anim.samplers) ? anim.samplers : [];
    const clocks: Map<unknown, number[] | string> = new Map();

    for (let chIdx: number = 0; chIdx < channels.length; ++chIdx) {
      const chPath: string = `${animPath}.channels[${chIdx}]`;
      const rawCh: unknown = channels[chIdx];
      if (typeof rawCh !== "object" || rawCh === null) continue;
      const channel = rawCh as Record<string, unknown>;
      const rawTarget: unknown = channel.target;
      if (typeof rawTarget !== "object" || rawTarget === null) continue;
      const target = rawTarget as Record<string, unknown>;
      if (target.path !== "pointer") continue;
      const exts: unknown = target.extensions;
      if (typeof exts !== "object" || exts === null) continue;
      const ptrExt: unknown = (exts as Record<string, unknown>).KHR_animation_pointer;
      if (typeof ptrExt !== "object" || ptrExt === null) continue;
      const pointer: unknown = (ptrExt as Record<string, unknown>).pointer;
      if (typeof pointer !== "string") continue;

      const match: RegExpExecArray | null = CAMERA_POINTER_PATTERN.exec(pointer);
      if (match === null) continue;

      const cameraIndex: number = Number(match[1]!);
      const lensKind: string = match[2]!;
      const property = match[3]! as IAutoMovieCameraImport.ILensTrack["property"];
      const parsed: IParsedCameraEntry | undefined = parsedCameras.get(cameraIndex);
      if (parsed === undefined || parsed.lens.type !== lensKind) {
        findings.push({
          path: `${chPath}.target.extensions.KHR_animation_pointer.pointer`,
          reason: `Camera pointer ${JSON.stringify(pointer)} does not match an admitted ${lensKind} camera.`,
        });
        consumedPointerPaths.add(chPath);
        continue;
      }

      const track: IAutoMovieCameraImport.ILensTrack | null = takePart(
        findings,
        (): IAutoMovieCameraImport.ILensTrack => {
          integerIndex(channel.sampler, samplers.length, `${chPath}.sampler`, true);
          const samplerIdx: number = channel.sampler as number;
          const samplerPath: string = `${animPath}.samplers[${samplerIdx}]`;
          const sampler: Record<string, unknown> = object(
            samplers[samplerIdx],
            samplerPath,
          );
          const interpolation: IAutoMovieTrack["interpolation"] =
            motionInterpolation(
              sampler.interpolation,
              `${samplerPath}.interpolation`,
              findings,
            );
          const cachedClock: number[] | string | undefined = clocks.get(
            sampler.input,
          );
          if (typeof cachedClock === "string")
            throw new ImportFault(`${samplerPath}.input`, cachedClock);
          let times: number[];
          if (cachedClock !== undefined) {
            times = cachedClock;
          } else {
            try {
              times = readAnimationTimes(
                structure.source,
                sampler.input,
                `${samplerPath}.input`,
              );
              clocks.set(sampler.input, times);
            } catch (error) {
              if (error instanceof ImportFault)
                clocks.set(sampler.input, error.reason);
              throw error;
            }
          }
          const outAccessor: Record<string, unknown> = accessorAt(
            structure.source.accessors,
            sampler.output,
            `${samplerPath}.output`,
          );
          if (outAccessor.type !== "SCALAR" || outAccessor.componentType !== 5126) {
            throw new ImportFault(
              `${samplerPath}.output`,
              "Camera lens track output must be a float SCALAR accessor.",
            );
          }
          const expectedCount: number =
            interpolation === "cubicspline" ? times.length * 3 : times.length;
          if (outAccessor.count !== expectedCount) {
            throw new ImportFault(
              `${samplerPath}.output`,
              `Expected ${expectedCount} scalar lens values for ${times.length} keys.`,
            );
          }
          const values: number[] = Array.from(
            readAccessor(structure.source, sampler.output as number),
          );
          return { property, times, values, interpolation };
        },
        null,
        `Camera lens channel ${chIdx} was left out.`,
      );
      consumedPointerPaths.add(chPath);
      if (track !== null) {
        const list: IAutoMovieCameraImport.ILensTrack[] | undefined =
          tracksByCamera.get(cameraIndex);
        if (list !== undefined) list.push(track);
        else tracksByCamera.set(cameraIndex, [track]);
      }
    }
  }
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
