import { createHash } from "node:crypto";

import { AutoMovieCoreMath } from "@automovie/core";
import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import type { IHumanSkinContactBakeContext } from "../../page/IHumanSkinContactBakeContext";
import type { IHumanSkinContactFieldTask } from "../../page/IHumanSkinContactFieldTask";
import type { IHumanSkinContactFitInput } from "../../page/IHumanSkinContactFitInput";
import type { IHumanSkinContactRunner } from "../../page/IHumanSkinContactRunner";
import type { IHumanSkinContactSampleRequest } from "../../page/IHumanSkinContactSampleRequest";
import type { IHumanSkinContactSampleResult } from "../../page/IHumanSkinContactSampleResult";
import type { IHumanSkinContactWorkerDispatch } from "../../page/IHumanSkinContactWorkerDispatch";

/**
 * Synthetic worker-capable preparation entry exercising the CLI
 * `worker_threads` pool end-to-end inside `runHumanSkinPreparation`.
 *
 * Uses `AutoMovieCoreMath.pow` (`powBinary64`) inside both field-fitting and
 * sample-wave evaluations so `workers: 0`, `workers: 1` and `workers: N` runs
 * verify bit-identical archive output across process and thread boundaries.
 */
export function prepareHumanSkinArchive(
  spec: unknown,
  host: {
    readonly runContact?: IHumanSkinContactRunner;
    readonly digest: (payload: Uint8Array) => Uint8Array;
  },
): { identity: string; archive: Uint8Array } {
  const count: number =
    typeof spec === "object" &&
    spec !== null &&
    !Array.isArray(spec) &&
    typeof (spec as { samples?: unknown }).samples === "number"
      ? (spec as { samples: number }).samples
      : 12;
  const positions: Float64Array = new Float64Array(count * 3);
  const normals: Float64Array = new Float64Array(count * 3);
  for (let i: number = 0; i < count; ++i) {
    positions[3 * i] = 0.01 * (i + 1);
    positions[3 * i + 1] = 0.02 * (i + 1);
    positions[3 * i + 2] = 0.03 * (i + 1);
    normals[3 * i] = 1;
    normals[3 * i + 1] = 0;
    normals[3 * i + 2] = 0;
  }
  const tasks: IHumanSkinContactFieldTask[] = Array.from(
    { length: count },
    (_: unknown, region: number): IHumanSkinContactFieldTask => ({
      region,
      vertices: new Int32Array([region]),
      segment: null,
      joined: [false, false],
      samples: 1,
    }),
  );
  const requests: IHumanSkinContactSampleRequest[] = Array.from(
    { length: count },
    (_: unknown, i: number): IHumanSkinContactSampleRequest => ({
      jobIndex: i % 2,
      angle: 0.1 * (i + 1),
    }),
  );
  const context: IHumanSkinContactBakeContext = {
    positions,
    normals,
    indices: new Int32Array([0, 1, 2]),
    skin: {
      joints: ["hips"],
      boneIndices: new Uint16Array(count * 4),
      weights: new Float32Array(count * 4),
      method: "linear",
    },
    regions: [],
    carriers: [],
    vertexRegions: new Int8Array(count),
    clearance: 0.001,
    skeleton: { id: "fixture", bones: [] },
    restBones: [],
    jointAxes: {},
    restFrames: {},
    jobs: [],
  };
  const fallback: IHumanSkinContactWorkerDispatch =
    prepareHumanSkinArchive.createWorkerDispatch();
  const runBody = (
    fitRegions: (
      input: IHumanSkinContactFitInput,
    ) => (IAutoMovieImplicitRegion | null)[],
    sampleAll: (
      req: readonly IHumanSkinContactSampleRequest[],
    ) => IHumanSkinContactSampleResult[],
  ): Uint8Array => {
    const fields: (IAutoMovieImplicitRegion | null)[] = fitRegions({
      positions,
      normals,
      tasks,
    });
    const results: IHumanSkinContactSampleResult[] = sampleAll(requests);
    const payload: Float64Array = new Float64Array(
      fields.length + results.length * 3,
    );
    for (let i: number = 0; i < fields.length; ++i)
      payload[i] = fields[i]?.radius ?? -1;
    for (let i: number = 0; i < results.length; ++i) {
      payload[fields.length + 3 * i] = results[i]!.shifts[0]!;
      payload[fields.length + 3 * i + 1] = results[i]!.shifts[1]!;
      payload[fields.length + 3 * i + 2] = results[i]!.shifts[2]!;
    }
    return new Uint8Array(
      payload.buffer,
      payload.byteOffset,
      payload.byteLength,
    );
  };
  const bodyBytes: Uint8Array =
    host?.runContact === undefined
      ? runBody(
          (input) => fallback.fitRegions(input),
          (req) => {
            fallback.initBake(context);
            try {
              return fallback.sampleWave(req);
            } finally {
              fallback.clearBake();
            }
          },
        )
      : host.runContact((executor) =>
          runBody(
            (input) => executor.fitRegions(input),
            (req) =>
              executor.withBakeContext(context, (sampleWave) =>
                sampleWave(req),
              ),
          ),
        );
  const identity: string = `sha256:${createHash("sha256")
    .update(JSON.stringify(spec ?? null))
    .digest("hex")}`;
  const payload: Buffer = Buffer.from(bodyBytes);
  if (!createHash("sha256").update(payload).digest().equals(host.digest(payload)))
    throw new Error("Incorrect archive trailer digest.");
  const archive: Uint8Array = Buffer.concat([
    Buffer.from(identity, "utf8"),
    payload,
  ]);
  return { identity, archive };
}

/** Companion worker dispatcher for the worker-pool CLI fixture. */
export namespace prepareHumanSkinArchive {
  /** Create a deterministic dispatcher exercising `powBinary64` over shared positions. */
  export function createWorkerDispatch(): IHumanSkinContactWorkerDispatch {
    let scale: number = 0;
    return {
      fitRegions(
        input: IHumanSkinContactFitInput,
      ): (IAutoMovieImplicitRegion | null)[] {
        return input.tasks.map(
          (task: IHumanSkinContactFieldTask): IAutoMovieImplicitRegion => {
            const v: number = task.vertices[0]!;
            const radius: number = AutoMovieCoreMath.pow(
              input.positions[3 * v]! + input.positions[3 * v + 1]! + 1,
              1.35,
            );
            return {
              centres: [
                input.positions[3 * v]!,
                input.positions[3 * v + 1]!,
                input.positions[3 * v + 2]!,
              ],
              alphas: [1],
              betas: [0, 0, 0],
              radius,
              bounds: [0, 0, 0, radius, radius, radius],
            };
          },
        );
      },
      initBake(context: IHumanSkinContactBakeContext): void {
        scale =
          context.positions.length > 0
            ? context.positions[context.positions.length - 1]!
            : 1;
      },
      sampleWave(
        requests: readonly IHumanSkinContactSampleRequest[],
      ): IHumanSkinContactSampleResult[] {
        return requests.map(
          (
            req: IHumanSkinContactSampleRequest,
          ): IHumanSkinContactSampleResult => {
            const mag: number = AutoMovieCoreMath.pow(
              req.angle + scale + 0.5,
              1.75,
            );
            return {
              vertices: new Int32Array([req.jobIndex]),
              shifts: new Float64Array([mag, -mag * 0.5, mag * 0.25]),
            };
          },
        );
      },
      clearBake(): void {
        scale = 0;
      },
    };
  }
}
