import { Worker } from "node:worker_threads";

/** Evaluate the production bundle in its own realm and transfer its JSON bytes. */
export async function runMotionWorker(bundle: string): Promise<Buffer> {
  const worker: Worker = new Worker(
    `const { parentPort: motionPort } = require("node:worker_threads");
globalThis.__automovieMotionProgress = event => {
  if (event.type === "action" && event.milliseconds === undefined)
    console.error("prepare:", event.performer, event.act);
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
      worker.once("message", (bytes: Uint8Array): void => {
        resolve(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength));
      });
    });
  } finally {
    await worker.terminate();
  }
}
