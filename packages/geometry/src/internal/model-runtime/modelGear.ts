import type {
  IAutoMovieAffordance,
  IAutoMovieModelProducts,
  IAutoMovieModelVehicle,
  IAutoMovieVector3,
  IAutoMovieVehicle,
  IAutoMovieVehicleOar,
} from "@automovie/interface";

import { affordanceTravelRange } from "../affordance-admission/affordanceTravelRange";
import { familyFinding } from "../family/familyFinding";
import { modelLaw } from "../model-draw/modelLaw";
import { add, scale } from "../vectors/vector3";
import type { IModelContents } from "./IModelContents";
import { ModelIssues } from "./ModelIssues";

/**
 * Measure only a requested vehicle sheet, in the same rest coordinates as its contact
 * frames. A model that declares no running gear has none, which is no fault.
 */
export function modelGear(
  record: IModelContents["runningGear"],
): IAutoMovieModelProducts["runningGear"] {
  if (record.runningGear) return record.runningGear;
  const spec = record.vehicle;
  if (!spec) return null;
  const sites = new Map(record.affordances.map((site) => [site.id, site]));
  const issues: ModelIssues = new ModelIssues();
  if (spec.type !== "towed" && spec.type !== "hull") {
    const joints = new Set(record.joints.map(({ id }) => id));
    for (const [index, item] of spec.wheels.entries())
      for (const field of ["spin", "steer", "strut"] as const) {
        const id = item[field];
        if (id !== undefined && !joints.has(id))
          issues.errors.push(familyFinding("model.runningGear", "reference", ["runningGear", "wheels", index, field],
            id, `Unknown wheel joint ${id}.`, "Select an articulated link from this vehicle."));
      }
    if (issues.errors.length) throw issues;
  }
  switch (spec.type) {
    case "tracked":
      return spec;
    case "ackermann":
      return {
        ...spec,
        wheelbase: positive(read(spec.wheelbase)),
        track: positive(read(spec.track)),
        rear: read(spec.rear),
        ratio: positive(read(spec.ratio)),
        lock: positive(read(spec.lock)),
        wheels: spec.wheels.map(wheel),
      };
    case "differential":
      return {
        ...spec,
        rear: read(spec.rear),
        wheels: spec.wheels.map(wheel),
      };
    case "two-wheel": {
      const { caster, ...rest } = spec;
      const angle: number | undefined = caster === undefined
        ? undefined
        : read(caster);
      if (
        angle === undefined ? spec.fork !== undefined : angle < 0 || angle >= 90
      )
        return issues.fail("model.runningGear", "range", ["runningGear", "caster"],
          "A turning fork requires a rake from vertical in [0,90).");
      return {
        ...rest,
        ...(angle === undefined ? {} : { caster: angle }),
        wheelbase: positive(read(spec.wheelbase)),
        rear: read(spec.rear),
        wheels: spec.wheels.map(wheel),
      };
    }
    case "hull": {
      const { rowers, samples, ...rest } = spec;
      return { ...rest, samples: samples.map(({ x, y, z }) => ({ x: read(x), y: read(y), z: read(z) })),
        ...(rowers && { rowers: rowers.filter((row) => row.oars.every((oar) => sites.has(oar.sweep)))
          .map((row) => ({ ...row, oars: row.oars.map(oar) })) }) };
    }
    case "towed": {
      const { coupling, steered } = spec;
      const turn = sites.get(steered.turn);
      const rear = turn ? steered.rear : spec.wheels;
      const required: string[] = [
        coupling,
        ...rear,
        ...(turn ? steered.front : []),
      ];
      for (const id of required) if (!sites.has(id))
        issues.errors.push(familyFinding("model.runningGear", "reference", ["runningGear", id], id,
          "Missing tow connection or wheel.", "Name a rest frame in the selected model."));
      if (issues.errors.length) throw issues;
      const front = turn && axle(steered.front);
      const back = axle(rear);
      if (issues.errors.length) throw issues;
      const base: IAutoMovieVehicle.ITowed = {
        type: "towed",
        coupling: site(coupling).frame.translation,
        axle: back.center,
        wheels: back.wheels,
      };
      if (front && turn) {
        const pivot: IAutoMovieVector3 = turn.frame.translation;
        if (pivot.z <= back.center.z || pivot.y <= 0)
          throw new RangeError("Invalid steering pivot");
        const { minimum } = affordanceTravelRange(turn);
        const travel: number = positive(turn.travel);
        // The lock holds to either side, so the shorter one states it.
        base.front = { pivot, turn: steered.turn, lock: minimum ? Math.min(travel, -minimum) : travel, wheels: front.wheels,
          ...(sites.has(steered.pitch) ? { pitch: steered.pitch } : {}) };
      }
      return base;
    }
  }

  function positive(value?: number): number {
    if (value === undefined || value <= 0)
      throw new RangeError("Missing positive gear measurement");
    return value;
  }

  function site(id: string): IAutoMovieAffordance {
    const found = sites.get(id);
    if (!found)
      return issues.fail("model.runningGear", "reference", ["runningGear", id], "Unknown gear frame.", id);
    return found;
  }

  function read(
    value: IAutoMovieModelVehicle.IMeasure<string, string>,
  ): number {
    if (typeof value === "number") return value;
    if ("law" in value) return modelLaw(value.law, (name) => {
      if (!Object.hasOwn(record.dimensions, name))
        throw new RangeError(`Unknown gear measurement ${name}`);
      return { value: record.dimensions[name]!, unit: record.units[name]! };
    }).value;
    const coordinate = (id?: string): number => id === undefined
      ? 0
      : site(id).frame.translation[value.along];
    const length: number = coordinate(value.to) - coordinate(value.from);
    // Own coordinate difference can overflow binary64 on wide spans.
    if (Math.abs(length) === Infinity)
      throw new RangeError("Invalid separation of gear frames");
    return length;
  }

  function axle(
    ids: readonly [string, string],
  ): { center: IAutoMovieVector3; wheels: IAutoMovieVehicle.IWheel[] } {
    const left = site(ids[0]).frame.translation;
    const right = site(ids[1]).frame.translation;
    if (left.z !== right.z || left.y !== right.y || left.x === right.x)
      issues.errors.push(familyFinding("model.runningGear", "range", ["runningGear", ids[1]], ids[1],
        "Wheel centres do not share a transverse axle.", "Place them at equal height and distance along Z."));
    return {
      center: scale(add(left, right), 0.5),
      wheels: ids.map((spin) => ({
        spin,
        radius: positive(site(spin).frame.translation.y),
      })),
    };
  }

  function wheel(
    input: IAutoMovieModelVehicle.IWheel<string, string>,
  ): IAutoMovieVehicle.IWheel {
    return { ...input, radius: positive(read(input.radius)) };
  }

  function oar(
    input: IAutoMovieModelVehicle.IOar<string, string>,
  ): IAutoMovieVehicleOar {
    const { handle, tip, blade, ...links } = input;
    const grip = site(handle);
    const edge = site(tip);
    return {
      ...links,
      lock: site(input.sweep).frame.translation,
      handle: grip.frame.translation,
      grip: positive(grip.length),
      blade: {
        tip: edge.frame.translation,
        length: positive(read(blade)),
        depth: positive(edge.depth),
        thickness: positive(edge.width),
      },
    };
  }
}
