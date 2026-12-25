import type { StatementField } from "./StatementField";
import type { StatementFields } from "./StatementFields";

const frame: StatementField = { type: "frame" };
const set: StatementField = { type: "set" };
const body: StatementField = { type: "body" };
const coordinate: StatementField = { type: "coordinate" };
const statement: StatementField = { type: "statement" };

/** What the fields of every measure hold. */
export const MEASURE_FIELDS: Readonly<Record<string, StatementFields>> = {
  distance: { from: frame, to: frame, along: { type: "vector", holds: "direction", axes: "from", unit: true } },
  angle: {
    a: frame, axisA: { type: "vector", holds: "direction", axes: "a", unit: true },
    b: frame, axisB: { type: "vector", holds: "direction", axes: "b", unit: true },
    // The sense of the turn is mirrored with both axes, so the angle keeps its sign.
    about: { type: "vector", holds: "spin", axes: "a", unit: true },
  },
  coordinate: { coordinate },
  clearance: { a: set, b: set },
  comfort: { body, by: { type: "list", of: coordinate } },
  inside: { group: set, volume: set },
  cover: { of: frame, on: frame },
  support: { bodies: { type: "list", of: body } },
  slip: { relation: statement },
  travel: { frame, in: frame, since: { type: "moment" } },
  load: { relation: statement, part: { type: "value" } },
  effort: { coordinate },
  power: { body },
  volume: { of: { type: "part" }, plane: frame },
  rate: { of: { type: "measure" } },
};
