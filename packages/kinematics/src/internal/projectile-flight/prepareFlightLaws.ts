import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFlightReader as Flight,
  IAutoMovieCompilerLocated,
  IAutoMovieMotionProgramError,
  IAutoMovieResult,
  IAutoMovieMotionFlightImpact as Impact,
  IAutoMovieMotionFlightLaunch as Launch,
  IAutoMovieMotionFlightPlane as Plane,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import type { IProgramServices } from "../program/IProgramServices";
import { prepareArc } from "./prepareArc";

export function prepareFlightLaws(): IProgramServices["evaluate"] {
  interface IContact {
    readonly launch: Launch;
    readonly plane: Plane;
  }
  // A received impact keeps the identity of the producing invocation.
  const launches: WeakMap<Flight, Launch> = new WeakMap();
  const contacts: WeakMap<Impact, IContact> = new WeakMap();
  return (command, occurrence, input, slot) => {
    if (command.type !== "solve") return null;
    const { law } = command;
    function refuse(
      axis: string, reason: string, value: unknown,
    ): IAutoMovieResult.IFailure<null, IAutoMovieCompilerLocated<IAutoMovieMotionProgramError>> {
      return {
        success: false,
        value: null,
        errors: [
          {
            domain: "constraint",
            severity: "error",
            kind: "physics",
            occurrence,
            origin: command.source ?? occurrence.root,
            segments: [...occurrence.path, axis],
            path: [...occurrence.path, axis].join("."),
            sources: [],
            iterations: occurrence.iterations,
            axis,
            value,
            reason,
            expected: "a resolved sphere flight on its film interval",
            fix: "Check the launch, plane and impact parameters.",
          },
        ],
      };
    }
    switch (law.type) {
      case "flightLaunch": {
        const binding: ReturnType<typeof input> = input(law.launch);
        if (binding?.type !== "flightLaunch" || !("name" in
          binding))
          return null;
        const launch: Launch = binding.value;
        const arc: Flight | null = prepareArc(launch);
        if (
          !arc ||
          launch.radius <= 0 ||
          AutoMovieGeometryMath.overflowsBinary64(launch.radius)
        )
          return { type: law.type, occurrence, value: refuse("launch",
            "A positive radius and a representable trajectory over an ordered interval are required.", launch) };
        launches.set(arc, launch);
        return {
          type: law.type,
          occurrence,
          value: { success: true, value: arc },
        };
      }
      case "flightImpact": {
        const source: ReturnType<typeof slot> = slot(law.flight);
        if (source?.type !== "flightLaunch") return null;
        if (!source.value.success)
          return { type: law.type, occurrence, value: source.value };
        const launch: Launch | undefined = launches.get(source.value.value);
        const binding: ReturnType<typeof input> = input(law.plane);
        if (!launch || binding?.type !== "flightPlane") return null;
        const hit: Impact | null | string = Air.resolvePlaneImpact(
          launch,
          source.value.value,
          binding.value,
        );
        if (typeof hit === "string")
          return { type: law.type, occurrence, value: refuse("plane", hit, binding.value) };
        if (hit) contacts.set(hit, { launch, plane: binding.value });
        return {
          type: law.type,
          occurrence,
          value: { success: true, value: hit },
        };
      }
      case "flightContinuation": {
        const source: ReturnType<typeof slot> = slot(law.impact);
        if (source?.type !== "flightImpact") return null;
        if (!source.value.success)
          return { type: law.type, occurrence, value: source.value };
        const hit: Impact | null = source.value.value;
        if (!hit)
          return { type: law.type, occurrence, value: { success: true, value: null } };
        const contact: IContact | undefined = contacts.get(hit);
        const binding: ReturnType<typeof input> = input(law.bounce);
        if (!contact || binding?.type !== "flightBounce") return null;
        const { plane, launch } = contact;
        const response: ReturnType<typeof Air.resolveSphereImpactResponse> = Air.resolveSphereImpactResponse(
          hit,
          plane.velocity,
          launch.radius,
          binding.value,
          { x: 0, y: 0, z: 0 },
        );
        if (!response) return { type: law.type, occurrence, value: refuse("bounce",
          "A bounce needs approaching contact and admissible restitution, friction and inertia.", binding.value) };
        const { after } = response;
        const acceleration: number = V.dot(launch.gravity, hit.normal);
        const outgoing: number = V.dot(
          V.subtract(after.velocity, plane.velocity),
          hit.normal,
        );
        const start: number = hit.time;
        const end: number = acceleration < 0
          ? Math.min(launch.scope.end, start - 2 * outgoing / acceleration)
          : launch.scope.end;
        const arc: Flight | null = prepareArc({
          origin: after.position,
          velocity: after.velocity,
          gravity: launch.gravity,
          scope: { start, end },
        });
        if (
          !arc ||
          (start < launch.scope.end &&
          (end === start ||
          outgoing <= 0))
        )
          return { type: law.type, occurrence, value: refuse("bounce",
            "The outgoing arc has no resolved interval above the plane.", outgoing) };
        return {
          type: law.type,
          occurrence,
          value: {
            success: true,
            value: {
              ...arc,
              ...response,
              after: structuredClone(after),
            },
          },
        };
      }
      case "ackermannDrive":
      case "animalDraft":
      case "leggedFootfalls":
      case "leggedMove":
      case "leggedTiming":
      case "movement":
        return null;
    }
  };
}
