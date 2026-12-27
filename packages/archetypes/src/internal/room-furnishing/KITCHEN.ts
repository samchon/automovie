import type { AutoMovieArchetypeEnvironmentFurnishing } from "../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { createRangeArchetype } from "../cabinet-and-appliance/createRangeArchetype";
import { createRefrigeratorArchetype } from "../cabinet-and-appliance/createRefrigeratorArchetype";
import { createKitchenSinkArchetype } from "../plumbing-fixtures/createKitchenSinkArchetype";
import { createTableArchetype } from "../table-geometry/createTableArchetype";

/**
 * One run along the `-z` wall of a refrigerator, a counter, a range, a second
 * counter and, where the author fills its slot, a sink, each abutting the one
 * before, with the work aisle in front of all but the refrigerator.
 *
 * The range and the sink stand as high as the counters beside them, since a
 * freestanding cooker's height is set to suit the worktop (APPLIANCE_COOKERS).
 */
export const KITCHEN: AutoMovieArchetypeEnvironmentFurnishing.IRoomPlan<
  "refrigerator" | "counter" | "range" | "sink",
  "counterHeight" | "workAisle"
> = {
  models: {
    refrigerator: { create: createRefrigeratorArchetype },
    counter: {
      create: createTableArchetype,
      sizes: { kind: "counter", height: { measure: "counterHeight" } },
    },
    range: {
      create: createRangeArchetype,
      sizes: { height: { measure: "counterHeight" } },
    },
    sink: {
      create: createKitchenSinkArchetype,
      sizes: { rim: { measure: "counterHeight" } },
      optional: true,
    },
  },
  pieces: [
    {
      id: "refrigerator",
      model: "refrigerator",
      relation: { type: "wall", wall: "-z", along: { align: "start" }, gap: 0 },
    },
    {
      id: "counter-1",
      model: "counter",
      relation: { type: "next", piece: "refrigerator", gap: 0 },
      clear: [
        { name: "work aisle", side: "front", depth: { measure: "workAisle" } },
      ],
    },
    {
      id: "range",
      model: "range",
      relation: { type: "next", piece: "counter-1", gap: 0 },
      clear: [
        { name: "work aisle", side: "front", depth: { measure: "workAisle" } },
      ],
    },
    {
      id: "counter-2",
      model: "counter",
      relation: { type: "next", piece: "range", gap: 0 },
      clear: [
        { name: "work aisle", side: "front", depth: { measure: "workAisle" } },
      ],
    },
    {
      id: "sink",
      model: "sink",
      relation: { type: "next", piece: "counter-2", gap: 0 },
      clear: [
        { name: "work aisle", side: "front", depth: { measure: "workAisle" } },
      ],
    },
  ],
};
