/**
 * Tell in which functions the time of one person's skin goes, from the parameters to the surface.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/profileHumanSkin.ts averageWoman`
 * from packages/human. A second word `body` leaves the join of the parts out and draws only them,
 * and `bind` goes on to the archive. After four minutes it tells what it has seen and ends.
 * The samples stay in memory. A function's whole time holds that of all it calls.
 */
import type { IAutoMovieHumanParameters } from "@automovie/interface";
import { resolve } from "node:path";
import { Worker } from "node:worker_threads";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { prepareArchive } from "../../../executable/prepareHumanSkinArchive";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { joinHumanTestSkin } from "./joinHumanTestSkin";

/** Seconds after which the samples are told, less than a capture may take. */
const LIMIT: number = 240;

function main([name, form]: readonly string[]): void {
  const params: IAutoMovieHumanParameters | undefined =
    name && name in HUMAN_TEST_PEOPLE ? HUMAN_TEST_PEOPLE[name as keyof typeof HUMAN_TEST_PEOPLE].params : HUMAN_CAST[name ?? ""]?.parameters;
  if (!params) throw new Error(`Name a person: ${[...Object.keys(HUMAN_TEST_PEOPLE), ...Object.keys(HUMAN_CAST)].join(", ")}.`);
  const watch: Worker = new Worker(resolve("src/internal/test/skin-rig/tellMainThread.ts"), { workerData: LIMIT });
  watch.once("online", (): void => {
    if (form === "bind") {
      const start: number = performance.now();
      const { archive } = prepareArchive({ revision: name, parameters: params, contact: true });
      console.log(`${name}: whole skin ${seconds(performance.now() - start)}, ${archive.byteLength} bytes`);
    } else {
      const { times: [parts, join], surface } = joinHumanTestSkin(params, form !== "body");
      console.log(`${name}: parts ${seconds(parts)}, join ${seconds(join)}, ${(surface?.positions.length ?? 0) / 3} vertices`);
    }
    watch.postMessage("done");
  });
}

function seconds(milliseconds: number): string {
  return `${(milliseconds / 1000).toFixed(2)} s`;
}

main(process.argv.slice(2));
