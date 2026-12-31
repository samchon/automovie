import {
  AutoMovieGeometryPhysics,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";
import type { humanSegmentGeometry } from "./humanSegmentGeometry";

// Integrate each convex band once at unit density, as MuJoCo integrates a mesh, before
// applying the measured mass of its carrier.
/**
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): the integration of a
 * mesh's mass
 */
export function humanSegmentProperties(
  geometry: Geometry,
): IAutoMovieResult<readonly ISolid[], Finding, null> {
  const errors: Finding[] = [];
  const solids: ISolid[] = [];
  for (const { carrier, shapes } of geometry) {
    try {
      const first: IAutoMoviePhysicalShape | undefined = shapes[0];
      if (shapes.length === 1 && first?.kind === "capsule") {
        const solid: AutoMovieGeometryPhysics.ICapsuleMass = AutoMovieGeometryPhysics.capsuleMass(
          first.radius,
          first.halfLength,
        );
        solids.push({
          carrier,
          shapes,
          properties: {
            mass: solid.volume,
            centerOfMass: first.transform.position,
            inertia: AutoMovieGeometryVector3.scale(solid.inertia, solid.volume),
            inertiaRotation: first.transform.rotation,
          },
        });
        continue;
      }
      const parts: Part[] = shapes.map((shape): Part => {
        if (shape.kind !== "hull" || !shape.hull)
          throw new Error(`Missing ring hull for ${shape.id}.`);
        const solid = AutoMovieGeometryPhysics.hullFacesMass(shape.hull);
        // Detects degenerate or overflowing hull solid volume.
        if (solid.volume <= 0 || solid.volume === Infinity)
          throw new Error("Invalid volume.");
        return {
          mass: solid.volume, centerOfMass: solid.centerOfMass,
          inertia: AutoMovieGeometryVector3.scale(solid.inertia, solid.volume), inertiaRotation: solid.inertiaRotation,
        };
      });
      const properties = AutoMovieGeometryPhysics.combineMassProperties(parts);
      // Detects degenerate or overflowing combined segment volume.
      if (properties.mass <= 0 || properties.mass === Infinity)
        throw new Error("Invalid compound volume.");
      solids.push({ carrier, shapes, properties });
    } catch (error) {
      errors.push(
        humanFinding(
          "human.segmentProperties",
          "unsupported",
          ["observations"],
          `registered solids for ${carrier.bone}`,
          error instanceof Error ? error.message : "Invalid inertia.",
        ),
      );
    }
  }
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: solids };
}
type Part = IAutoMovieCombinePhysicalMassProperties.IPart;
type Geometry = Extract<ReturnType<typeof humanSegmentGeometry>, { success: true }>["value"];

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

type CarrierGeometry = Geometry[number];

interface ISolid extends CarrierGeometry {
  readonly properties: Part;
}
