import assert from "node:assert/strict";
import { getEnvironmentData, setEnvironmentData } from "node:worker_threads";

import type { IHumanTracePoolFactory } from "@automovie/config";

import { prepareHumanSkinArchive } from "../../../executable/prepareHumanSkinArchive";
import { readHumanPieceGroups } from "../../../executable/readHumanPieceGroups";
import type { IHumanContactExecutor } from "../../self-contact/IHumanContactExecutor";
import type { IHumanContactFitInput } from "../../self-contact/IHumanContactFitInput";
import { workerTrace } from "./workerTrace";

/**
 * Exercise a real worker without constructing a figure. The field with one
 * centre must be rejected as underdetermined and the observer must see the
 * dispatch. Verify that a malformed piece response cannot pass admission.
 */
export async function checkTracePair(
  createPool: IHumanTracePoolFactory<
    ReturnType<typeof prepareHumanSkinArchive.createWorkerDispatch>,
    IHumanContactExecutor
  >,
  script: string,
): Promise<void> {
  const { workerCount, profile, open } = createPool(
    1, true, prepareHumanSkinArchive.createWorkerDispatch,
  );
  assert.equal(workerCount, 1);
  const previous = getEnvironmentData(workerTrace.TRACE_KEY);
  const lanes: SharedArrayBuffer = workerTrace.createWorkerTrace(workerCount);
  setEnvironmentData(workerTrace.TRACE_KEY, lanes);
  try {
    const pool = await open(script);
    try {
      const input: IHumanContactFitInput = {
        positions: [0, 0, 0],
        normals: [0, 1, 0],
        tasks: [{
          region: 0,
          vertices: Int32Array.of(0),
          segment: null,
          joined: [false, false],
          samples: 1,
        }],
      };
      assert.deepEqual(pool.runContact((session) => session.fitRegions(input)), [null]);
      assert.throws(() => readHumanPieceGroups([[null]]), /detached piece/);
    } finally {
      workerTrace.beginTeardown(lanes);
      await pool.close();
    }
  } finally {
    setEnvironmentData(workerTrace.TRACE_KEY, previous);
  }
  const { slices, missing } = workerTrace.readWorkerTrace(lanes);
  assert.equal(missing, 0);
  assert.equal(slices.filter((slice) => slice.operation === "fit").length, 1);
  assert.equal(profile?.truncated, false);
  console.log(JSON.stringify({ workerCount, slices, profile }));
}
