import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinPreparationStage,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanPreparationTrace } from "../internal/preparation-trace/IHumanPreparationTrace";
import type { IHumanEmissionBounds } from "../internal/preparation-trace/IHumanEmissionBounds";
import { measureHumanEmissionBounds } from "../internal/preparation-trace/measureHumanEmissionBounds";
import type { IHumanSkinPreparationSpec } from "../internal/skin-rig/archive/IHumanSkinPreparationSpec";
import type { IPreparedMeshBuffers } from "../internal/skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../internal/skin-rig/archive/readPreparedMeshBuffers";
import { AutoMovieHumanPreparedSkin as Skin } from "../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanSkinArchiveHost } from "./IHumanSkinArchiveHost";
import { AutoMovieHumanCaptureSubject } from "./capture/AutoMovieHumanCaptureSubject";
import type { IHumanCaptureSkinFallback } from "./capture/IHumanCaptureSkinFallback";
import { constructHumanSkinArchiveInputs } from "./constructHumanSkinArchiveInputs";
import { skinMeshes } from "./skinMeshes";
import { humanCaptureSkinSpec } from "./humanCaptureSkinSpec";

/**
 * Exercise one posed capture's wire inputs through verified archive restoration.
 *
 * The optional observer records only the caller's sequence. In a worker run,
 * the face interval can contain both contact and facial work. The original
 * preparation stages report that attribution separately. Logical input byte
 * counts use binary64 per number, independent of the runtime array layout.
 */
export function traceHumanSkinPreparation(
  subject: string,
  host: IHumanSkinArchiveHost,
  trace?: IHumanPreparationTrace,
  observe?: (
    prepared: IAutoMovieHumanPreparedSkin,
    restored: IAutoMovieHumanPreparedSkin,
  ) => void,
): IPreparationResult {
  const { person, pose }: AutoMovieHumanCaptureSubject.IOutput =
    AutoMovieHumanCaptureSubject.resolve({ name: subject });
  if (pose === "reference")
    throw new Error("Choose a posed capture to prepare a skin");
  const json: string = JSON.stringify(humanCaptureSkinSpec(person, pose));
  const spec: IHumanSkinPreparationSpec = JSON.parse(json);
  const identity: string = Skin.specIdentity(spec);
  trace?.lap("admission");
  trace?.publish("spec", new TextEncoder().encode(json).byteLength, identity);
  const subStages: Skin.ISubStageProfile[] | undefined =
    trace === undefined ? undefined : [];
  const observation: Pick<Skin.IEncodeOptions, "onSubStage"> =
    subStages === undefined
      ? {}
      : {
          onSubStage(entry: Skin.ISubStageProfile): void {
            subStages.push(entry);
          },
        };

  function phase(name: string): void {
    if (name === "realization") trace?.lap("definition", "spec");
    if (name === "pieces") trace?.lap("realization", "spec");
    if (name.startsWith("contact.")) trace?.lap("before " + name);
    host.onPhase?.(name);
  }

  function stage(entry: IAutoMovieHumanSkinPreparationStage): void {
    if ((entry.stage === "skeleton" && spec.bodyRig) || entry.stage === "coordinates")
      trace?.lap(entry.stage, "body");
    else if (entry.stage === "eyes" || entry.stage === "mouth")
      trace?.lap(entry.stage, entry.stage);
    else trace?.lap(entry.stage);
  }

  const inputs: IHumanCaptureSkinFallback = constructHumanSkinArchiveInputs(spec, {
    ...(host.runPieces === undefined ? {} : { runPieces: host.runPieces }),
    ...(host.runContact === undefined ? {} : { runContact: host.runContact }),
    ...(trace === undefined && host.onPhase === undefined ? {} : { phase }),
    ...(trace === undefined ? {} : { onStage: stage }),
    ...observation,
  });
  let bounds: IHumanEmissionBounds | undefined;
  if (trace !== undefined) {
    trace.lap("publish inputs", "spec");
    const { positions, indices, coordinates } = inputs.mesh;
    trace.publish(
      "body",
      (positions.length + indices.length + coordinates.length) * Float64Array.BYTES_PER_ELEMENT,
    );
    trace.publish("eyes", pieceBytes(inputs.options.eyePieces));
    trace.publish("mouth", pieceBytes(inputs.options.mouthPieces));
    bounds = measureHumanEmissionBounds(inputs.mesh);
    trace.lap("inspect emission", "body");
  }
  host.onPhase?.("prepare");
  const skin: IAutoMovieHumanPreparedSkin = Skin.prepare(
    inputs.mesh,
    inputs.frames,
    inputs.options,
  );
  trace?.publish("prepared base attributes", attributeBytes(skin));
  host.onPhase?.("encode");
  const maximumBytes: number = 1024 * 1024 * 1024;
  const digest: Pick<Skin.IEncodeOptions, "digest"> =
    host.digest === undefined ? {} : { digest: host.digest };
  const bytes: Uint8Array = Skin.encode(skin, identity, maximumBytes, {
    ...digest,
    ...observation,
    ...(spec.includeCoordinates === undefined
      ? {}
      : { includeCoordinates: spec.includeCoordinates }),
  });
  trace?.lap("encode", "prepared base attributes");
  trace?.publish("archive", bytes.byteLength);
  const restored: IAutoMovieHumanPreparedSkin =
    Skin.decode(bytes, identity, maximumBytes, digest);
  trace?.lap("restore", "archive");
  trace?.publish("restored base attributes", attributeBytes(restored));
  const meshes: IAutoMovieMesh[] = skinMeshes(restored);
  const counts: IMeshCount[] = meshes.map((mesh: IAutoMovieMesh): IMeshCount => {
    const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(mesh);
    return {
      vertices: (buffers?.positions ?? mesh.positions).length / 3,
      triangles: (buffers?.indices ?? mesh.indices ?? []).length / 3,
    };
  });
  const payloadDigest: string = Array.from(
    bytes.subarray(-32),
    (byte: number): string => byte.toString(16).padStart(2, "0"),
  ).join("");
  trace?.lap("inspect", "restored base attributes", "archive");
  observe?.(skin, restored);
  return {
    identity,
    bounds,
    payloadDigest,
    bytes: bytes.byteLength,
    counts,
    constructionDiagnostics: restored.constructionDiagnostics,
    pieceDiagnostics: restored.pieceDiagnostics,
    stages: skin.stages,
    subStages,
  };
}

interface IPreparationResult {
  readonly identity: string;
  readonly bounds: IHumanEmissionBounds | undefined;
  readonly payloadDigest: string;
  /**
   * @minimum 0
   * @multipleOf 1
   */
  readonly bytes: number;
  readonly counts: readonly IMeshCount[];
  readonly constructionDiagnostics: IAutoMovieHumanPreparedSkin["constructionDiagnostics"];
  readonly pieceDiagnostics: IAutoMovieHumanPreparedSkin["pieceDiagnostics"];
  readonly stages: IAutoMovieHumanPreparedSkin["stages"];
  readonly subStages: readonly Skin.ISubStageProfile[] | undefined;
}

interface IMeshCount {
  /**
   * @minimum 0
   * @multipleOf 1
   */
  readonly vertices: number;
  /**
   * @minimum 0
   * @multipleOf 1
   */
  readonly triangles: number;
}

function pieceBytes(pieces: Skin.IPrepareOptions["mouthPieces"]): number {
  let length: number = 0;
  for (const piece of pieces ?? [])
    length += piece.positions.length + piece.indices.length;
  return length * Float64Array.BYTES_PER_ELEMENT;
}

/** Read the compact attributes without forcing lazy arrays to materialize. */
function attributeBytes(skin: IAutoMovieHumanPreparedSkin): number {
  let bytes: number = 0;
  for (const mesh of skinMeshes(skin)) {
    const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(mesh);
    if (buffers === undefined) throw new Error("Missing prepared mesh buffers");
    for (const field of Object.values(buffers)) bytes += field?.byteLength ?? 0;
  }
  return bytes;
}
