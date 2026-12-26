import assert from "node:assert/strict";

import type { ITrialReader } from "./ITrialReader";
import { within } from "./within";

/** Read each requested time once and check in the original body, coordinate and time order. */
export function checkCoordinateRanges(reader: ITrialReader, label: string = reader.staging.id): void {
  const seconds = [0, ...within(0, reader.end, 100), reader.end];
  const rows = reader.compiled.motion.bodies.flatMap(({ id, rig }) =>
    rig.coordinates.map(({ of, axis, least, most }) => ({
      id, name: `${of}.${axis}`, least, most, values: new Float64Array(seconds.length),
    })));
  for (const [index, second] of seconds.entries())
    for (const { id, name, values } of rows)
      values[index] = reader.value(id, name, second);
  for (const { id, name, least, most, values } of rows)
    for (const [index, value] of values.entries())
      assert.ok(value >= least - 1e-6 && value <= most + 1e-6,
        `${name} of ${label} at ${seconds[index]}: ${value} (${id}, ${least} to ${most})`);
}
