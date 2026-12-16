import type { IAutoMovieHumanPreparedSkin, IAutoMovieMesh } from "@automovie/interface";
import { createHash } from "node:crypto";
import { freemem } from "node:os";
import { isDeepStrictEqual } from "node:util";

import { AutoMovieHumanCaptureSubject } from "../../../executable/capture/AutoMovieHumanCaptureSubject";
import { humanCaptureSkinSpec } from "../../../executable/humanCaptureSkinSpec";
import { skinMeshes } from "../../../executable/skinMeshes";
import { traceHumanSkinPreparation } from "../../../executable/traceHumanSkinPreparation";
import { AutoMovieHumanPreparedSkin as Skin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanPreparationTrace } from "../../preparation-trace/IHumanPreparationTrace";
import { createHumanPreparationTrace } from "../../preparation-trace/createHumanPreparationTrace";
import type { IHumanSkinPreparationSpec } from "../../skin-rig/archive/IHumanSkinPreparationSpec";
import type { IPreparedMeshBuffers } from "../../skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../../skin-rig/archive/readPreparedMeshBuffers";
import { samplePreparedCapture } from "./samplePreparedCapture";
import { workerTrace } from "./workerTrace";

/**
 * Compare one cold publication with its actual decoded archive. Only the
 * prepared pair survives into the draw checks. No disk cache or GPU required.
 */
export async function comparePreparedCaptures(): Promise<void> {
  const [subject, flag, ...extra]: string[] = process.argv.slice(2);
  if (!subject || (flag !== undefined && flag !== "--check") || extra.length !== 0)
    throw new Error("Provide <person>@body-matrix [--check]");
  const { person, pose }: AutoMovieHumanCaptureSubject.IOutput =
    AutoMovieHumanCaptureSubject.resolve({ name: subject });
  if (pose !== "body-matrix") throw new Error("Select a body-matrix subject");
  const selections: Readonly<Record<string, readonly number[]>> = {
    "body-matrix": [0, 1, 2, 4, 10, 14, 50, 54, 70, 140, 214, 290, 344, 352, 360],
    "body-closeups": [
      256, 257, 656, 657, 1746, 2108, 2112, 2116, 2121, 2128,
      2129, 2133, 2144, 2152, 2153, 2156, 2157, 2158,
    ],
  };
  const identities: Set<string> = new Set();
  for (const name of Object.keys(selections)) {
    AutoMovieHumanCaptureSubject.resolve({ name: person + "@" + name });
    const spec: IHumanSkinPreparationSpec = JSON.parse(
      JSON.stringify(humanCaptureSkinSpec(person, name)),
    );
    identities.add(Skin.specIdentity(spec));
    if (
      spec.chord !== 0.001 || spec.piecesChord !== 0.001 ||
      spec.grid !== undefined || spec.chords !== undefined ||
      spec.eyeGrid !== undefined || spec.mouthLod !== undefined ||
      !spec.bodyRig || spec.method !== "linear" || !spec.correctives ||
      !spec.contact || spec.includeCoordinates === false
    ) throw new Error("Expected the full capture at native resolution");
  }
  if (identities.size !== 1) throw new Error("Incompatible capture inputs");
  global.gc?.();
  console.info(JSON.stringify({ identities: [...identities], selections, free: freemem() }));
  if (flag === "--check") return;
  if (!global.gc || freemem() < 14 * 1024 ** 3)
    throw new Error("Require --expose-gc and 14 GiB free for the cold preparation");

  const start: number = performance.now();
  const pair: IAutoMovieHumanPreparedSkin[] = [];
  const trace: IHumanPreparationTrace = createHumanPreparationTrace(workerTrace.sampleThread);
  const report: ReturnType<typeof traceHumanSkinPreparation> =
    traceHumanSkinPreparation(subject, {
      digest: (bytes: Uint8Array): Uint8Array => createHash("sha256").update(bytes).digest(),
      onPhase(phase: string): void {
        console.info(JSON.stringify({ phase, elapsedMs: performance.now() - start }));
      },
    }, trace, (fresh, restored): void => {
      pair.push(fresh, restored);
    });
  console.info(JSON.stringify({ report, trace: trace.finish("complete"), workers: 0 }));
  global.gc();
  const fresh: IAutoMovieHumanPreparedSkin = pair[0]!;
  const restored: IAutoMovieHumanPreparedSkin = pair[1]!;
  const issues: string[] = [];
  if (!identities.has(report.identity)) issues.push("unexpected preparation identity");
  if (report.constructionDiagnostics.length || Object.values(report.pieceDiagnostics).some(
    (entries) => entries.length > 0,
  )) issues.push("geometry diagnostics");
  for (const key of [
    "revision", "skeleton", "jointAxes", "restFrames", "restBones", "owners",
    "coordinates", "constructionDiagnostics", "pieceDiagnostics",
  ] as const)
    if (!isDeepStrictEqual(fresh[key], restored[key])) issues.push(key);

  const originals: IAutoMovieMesh[] = skinMeshes(fresh);
  const decoded: IAutoMovieMesh[] = skinMeshes(restored);
  if (!originals.length || originals.length !== decoded.length) issues.push("mesh count");
  for (const [index, mesh] of originals.entries()) {
    const a: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(mesh);
    const b: IPreparedMeshBuffers | undefined = decoded[index] === undefined
      ? undefined
      : readPreparedMeshBuffers(decoded[index]);
    if (!a?.positions || !a.indices || !b?.positions || !b.indices) {
      issues.push("missing buffers " + index);
      continue;
    }
    for (const key of ["positions", "normals", "colors", "uvs", "reliefWeights", "indices"] as const)
      if (!isDeepStrictEqual(a[key], b[key])) issues.push(index + "." + key);
    for (const key of ["skin", "targets", "contact", "physicalVertices"] as const)
      if (!isDeepStrictEqual(mesh[key], decoded[index]![key])) issues.push(index + "." + key);
  }
  for (const [name, times] of Object.entries(selections)) {
    const frames: (readonly string[])[] = [];
    for (const [slot, skin] of pair.entries()) {
      try {
        const sampleStart: number = performance.now();
        frames.push(await samplePreparedCapture(skin, person, name, times));
        console.info(JSON.stringify({ name, slot, sampleMs: performance.now() - sampleStart }));
      } catch (error) {
        issues.push(name + " " + slot + " " + String(error));
      } finally {
        global.gc();
      }
    }
    if (frames.length !== 2) continue;
    const [a, b] = frames;
    if (a![0] !== b![0]) issues.push(name + " draw attributes");
    for (const [i, time] of times.entries())
      if (a![i + 1] !== b![i + 1]) issues.push(name + " frame " + time);
    console.info(JSON.stringify({ name, times, frames }));
  }
  console.info(JSON.stringify({
    issues, elapsedMs: performance.now() - start, peakKiB: process.resourceUsage().maxRSS,
  }));
  if (issues.length > 0) throw new Error("Prepared capture comparison failed");
}
