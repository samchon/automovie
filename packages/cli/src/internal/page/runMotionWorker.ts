import type { IAutoMoviePreparationHost } from "@automovie/interface";
import { Worker } from "node:worker_threads";

import { reportMotionFindings } from "../doctor/reportMotionFindings";

/** Evaluate the production bundle in its own realm and transfer its JSON bytes. */
export async function runMotionWorker(bundle: string, write: (line: string) => void): Promise<Buffer> {
  const worker: Worker = new Worker(
    `const { parentPort: motionPort } = require("node:worker_threads");
globalThis.__automovieMotionProgress = event => {
  if (event.type === "action" && event.milliseconds === undefined)
    console.error("prepare:", event.performer, event.act);
  else if (event.type === "findings")
    motionPort.postMessage(event);
};
${bundle}
Promise.resolve(module.exports.default).then(track => {
if (track === undefined)
  throw new Error("A motion module must default-export prepared tracks");
const motionBytes = new TextEncoder().encode(JSON.stringify(track,
  (_key, value) => {
    if (typeof value === "function" || typeof value === "symbol" ||
        value instanceof Map || value instanceof Set || ArrayBuffer.isView(value))
      throw new Error("A motion module must export plain track data");
    return value;
  }));
motionPort.postMessage(motionBytes, [motionBytes.buffer]);
});`,
    { eval: true, execArgv: [] },
  );
  try {
    return await new Promise<Buffer>((resolve, reject): void => {
      worker.once("error", reject);
      worker.once("exit", (code: number): void =>
        reject(new Error(`Motion worker exited before returning tracks (code ${code})`)));
      worker.on("message", (message: Uint8Array | IAutoMoviePreparationHost.IFindings): void => {
        try {
          if (ArrayBuffer.isView(message))
            resolve(Buffer.from(message.buffer, message.byteOffset, message.byteLength));
          else reportMotionFindings(message.errors, write);
        } catch (error) {
          reject(error);
        }
      });
    });
  } finally {
    await worker.terminate();
  }
}
